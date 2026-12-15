/**
 * Fast India routing for www (2026-12-15, owner: "hybrid setup … direct serve … jab kuch bhi issue aye to instant fall
 * back … website band nhi hogi … har ek edge case cover").
 *
 * The problem. www is a DNS-only CNAME to the Pages project (admissionhands-edge.pages.dev), which resolves to Cloudflare's
 * shared 104.21.x addresses. Jio routes those to Singapore and Airtel to Marseille (Globalping, 15 Dec), so most Indian
 * phones paid three long round trips before any byte: the site's mobile first byte was 855 ms (CrUX p75) while every other
 * vital was good. Other Cloudflare ranges (104.17, 104.18, 172.64, 162.159) are answered in Mumbai, Delhi, Chennai,
 * Bengaluru and Chandigarh on the same networks, and Cloudflare routes by the site's name, so those addresses serve our
 * Pages site with our own certificate. Cloudflare does not promise that last part: some of its addresses refuse a site
 * that is not theirs (cloudflare.com's and cdnjs's answer 403), and which ones may change.
 *
 * So there are two modes, and this watchdog moves between them:
 *   normal — www CNAME → pages.dev, exactly as before. Always works; always the place to fall back to.
 *   fast   — www CNAME → edge-in.admissionhands.com, whose A records are 2–3 of the CANDIDATES that pass every check,
 *            from different ranges. Switching edits www's one CNAME in place — a single record, so there is never a moment
 *            with no answer (a record-type change, CNAME ↔ A, would leave seconds with none, which resolvers remember for
 *            the zone's SOA minimum: 30 minutes, not changeable on the free plan).
 *
 * Rules (each run, twice a minute, from the server's cron — POST /api/cron/edge-route):
 *   - Only this watchdog ever turns fast mode on, and only when it can also turn it off: the switch is on, the
 *     Cloudflare token works, the Pages domain is "active", the certificate has ≥ 15 days, and ≥ 3 candidates have passed
 *     3 checks in a row. After an automatic fallback it waits 30 minutes before trying again (no flip-flopping).
 *   - A check fetches /favicon.ico through the address with our name and a verified certificate — Pages serves that file
 *     itself (no worker request, no origin), so it proves the address leads to *our* Pages site and costs nothing — and
 *     compares the bytes with the same file fetched the normal way.
 *   - An address that fails twice running leaves DNS; a spare that has passed 3 in a row takes its place. Fewer than 2
 *     healthy → normal. Pages domain not active, certificate under 10 days, switch off, or the token refused → normal.
 *   - When the normal route fails too (Cloudflare or Pages down everywhere), nothing changes: DNS cannot fix that.
 *   - Every 30 minutes Globalping probes on Jio and Airtel fetch the same file through each live address, so a problem
 *     seen only from other cities is caught too (the server sees one Cloudflare location, Mumbai).
 *   - edge-in's addresses change add-first, remove-second, so it is never empty; going fast first fills edge-in and
 *     points www there only on a later run.
 * TTL is 60 s, so a fallback reaches most visitors within a minute or two; several addresses in the answer mean one that
 * refuses connections is skipped by the browser at once.
 *
 * State lives in `integrations` (edge.route.*). The token is the owner's, pasted in Admin → Fast India routing; the
 * CLOUDFLARE_API_TOKEN environment variable wins where set (a dev machine). Server only.
 */
import https from "node:https";
import tls from "node:tls";
import { createHash } from "node:crypto";
import { lookup } from "node:dns/promises";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { getIntegration, getIntegrationFlag, setIntegration } from "@/lib/integrations";
import { logError } from "@/lib/logger";

export const HOST = "www.admissionhands.com";
const PAGES_HOST = "admissionhands-edge.pages.dev";
/** Holds the India addresses. www is a CNAME to this (fast) or to PAGES_HOST (normal), and never anything else. */
export const FAST_NAME = "edge-in.admissionhands.com";
const PROJECT = "admissionhands-edge";
const ZONE = "admissionhands.com";
const CHECK_PATH = "/favicon.ico";

/**
 * Cloudflare addresses that served our site and were answered in India for both Jio and Airtel (Globalping, 15 Dec 2026).
 * Order is preference. A new one may be added after the same test (scratchpad gp3.mjs: Host www, Jio + Airtel probes).
 * Never 104.16.123.96 or 104.17.24.14: they answer our name with 403.
 */
export const CANDIDATES = [
  "104.18.32.47",
  "172.64.155.209",
  "162.159.153.4",
  "104.17.134.117",
  "104.18.116.40",
  "172.64.144.17",
  "162.159.152.4",
  "104.18.43.239",
  "104.18.12.15",
  "162.159.137.232",
];

const ACTIVE_TARGET = 3;
const ACTIVE_MIN = 2;
const FAIL_REMOVE = 2;
const OK_ADD = 3;
const COOLDOWN_MS = 30 * 60_000;
const CERT_MIN_DAYS = 10;
const CERT_START_DAYS = 15;
const PROBE_EVERY_MS = 30 * 60_000;
const TTL = 60;
const LEASE = "lease.edge-route";
/** Local tests only (scripts/tmp/harness/edge_route_sim.ts): pretend these addresses fail; no city probes, no Telegram. Ignored in production. */
const TEST = process.env.EDGE_ROUTE_TEST === "1" && process.env.NODE_ENV !== "production";
const testFails = () => (TEST ? (process.env.EDGE_ROUTE_TEST_FAIL ?? "").split(",").filter(Boolean) : []);

type Health = { fails: number; oks: number; at: string; why: string; ms?: number; certDays?: number };
export type EdgeState = {
  mode: "normal" | "fast";
  active: string[];
  health: Record<string, Health>;
  ref: { ok: boolean; at: string; why: string; ms?: number };
  pages: { status: string; at: string };
  certDays: number | null;
  lastSwitch: string | null;
  fallbackAt: string | null;
  reason: string;
  probeAt: string | null;
  probe: Record<string, string>;
  log: { at: string; text: string }[];
};

const now = () => new Date().toISOString();
const empty = (): EdgeState => ({
  mode: "normal", active: [], health: {}, ref: { ok: false, at: "", why: "not checked yet" }, pages: { status: "unknown", at: "" },
  certDays: null, lastSwitch: null, fallbackAt: null, reason: "", probeAt: null, probe: {}, log: [],
});

export async function readState(): Promise<EdgeState> {
  const raw = await getIntegration("edge.route.state");
  if (!raw) return empty();
  try {
    return { ...empty(), ...(JSON.parse(raw) as EdgeState) };
  } catch {
    return empty();
  }
}
async function saveState(s: EdgeState) {
  s.log = s.log.slice(-40);
  await setIntegration("edge.route.state", JSON.stringify(s));
}
function note(s: EdgeState, text: string) {
  s.log.push({ at: now(), text });
}
const rangeOf = (ip: string) => ip.split(".").slice(0, 2).join(".");

/* ------------------------------------------------------------------ checks */

type Fetched = { status: number; sha: string; ms: number; certDays: number | null; colo: string };

/** GET CHECK_PATH from `ip` with our name, our SNI and full certificate verification. No connection reuse. */
function fetchVia(ip: string, timeoutMs = 8000): Promise<Fetched> {
  return new Promise((resolve, reject) => {
    const t0 = Date.now();
    const req = https.request(
      {
        host: ip,
        port: 443,
        path: CHECK_PATH,
        method: "GET",
        servername: HOST,
        agent: false,
        timeout: timeoutMs,
        rejectUnauthorized: true,
        checkServerIdentity: (_h, cert) => tls.checkServerIdentity(HOST, cert),
        headers: { host: HOST, "user-agent": "AdmissionHands edge-route check", accept: "*/*", "accept-encoding": "identity" },
      },
      (res) => {
        // Read the certificate now: once the body has ended the socket may already be closed.
        const cert = (res.socket as tls.TLSSocket).getPeerCertificate?.();
        const until = cert?.valid_to ? Date.parse(cert.valid_to) : NaN;
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (c: Buffer) => {
          size += c.length;
          if (size <= 512 * 1024) chunks.push(c);
        });
        res.on("end", () => {
          resolve({
            status: res.statusCode ?? 0,
            sha: createHash("sha256").update(Buffer.concat(chunks)).digest("hex"),
            ms: Date.now() - t0,
            certDays: Number.isFinite(until) ? Math.floor((until - Date.now()) / 86_400_000) : null,
            colo: String(res.headers["cf-ray"] ?? "").split("-")[1] ?? "",
          });
        });
        res.on("error", reject);
      },
    );
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", reject);
    req.end();
  });
}

/** The addresses the normal route uses right now (what pages.dev resolves to). */
async function normalAddresses(): Promise<string[]> {
  try {
    const r = await lookup(PAGES_HOST, { all: true, family: 4 });
    return [...new Set(r.map((x) => x.address))];
  } catch {
    return [];
  }
}

type Round = { ref: Fetched | null; refWhy: string; results: Record<string, { ok: boolean; why: string; f?: Fetched }> };

async function checkRound(): Promise<Round> {
  const refIps = await normalAddresses();
  let ref: Fetched | null = null;
  let refWhy = refIps.length ? "" : "pages.dev did not resolve";
  for (const ip of testFails().includes("ref") ? [] : refIps) {
    try {
      const f = await fetchVia(ip);
      if (f.status === 200) {
        ref = f;
        break;
      }
      refWhy = `HTTP ${f.status}`;
    } catch (e) {
      refWhy = (e as Error).message.slice(0, 80);
    }
  }
  const fetched = await Promise.all(
    CANDIDATES.map(async (ip) => {
      try {
        return [ip, await fetchVia(ip)] as const;
      } catch (e) {
        return [ip, (e as Error).message.slice(0, 80)] as const;
      }
    }),
  );
  // The bytes to expect: the normal route's; if it failed, what most candidates agree on.
  let expected = ref?.sha ?? "";
  if (!expected) {
    const votes = new Map<string, number>();
    for (const [, f] of fetched) if (typeof f !== "string" && f.status === 200) votes.set(f.sha, (votes.get(f.sha) ?? 0) + 1);
    const best = [...votes.entries()].sort((a, b) => b[1] - a[1])[0];
    if (best && best[1] >= 3) expected = best[0];
  }
  const results: Round["results"] = {};
  for (const [ip, f] of fetched) {
    if (testFails().includes(ip)) results[ip] = { ok: false, why: "test: made to fail" };
    else if (typeof f === "string") results[ip] = { ok: false, why: f };
    else if (f.status !== 200) results[ip] = { ok: false, why: `HTTP ${f.status}`, f };
    else if (!expected) results[ip] = { ok: false, why: "nothing to compare with", f };
    else if (f.sha !== expected) results[ip] = { ok: false, why: "different content", f };
    else results[ip] = { ok: true, why: "ok", f };
  }
  return { ref, refWhy, results };
}

/* ------------------------------------------------------------- cloudflare */

async function token(): Promise<string | null> {
  return getIntegration("cloudflare.dns.token");
}

async function cf<T = unknown>(method: string, path: string, body?: unknown): Promise<{ ok: boolean; result: T; errors: string }> {
  const t = await token();
  if (!t) return { ok: false, result: null as T, errors: "no token" };
  const r = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
    method,
    headers: { authorization: `Bearer ${t}`, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
  });
  const j = (await r.json().catch(() => ({}))) as { success?: boolean; result?: T; errors?: { code: number; message: string }[] };
  return { ok: j.success === true, result: j.result as T, errors: (j.errors ?? []).map((e) => `${e.code} ${e.message}`).join("; ") || `HTTP ${r.status}` };
}

let zoneId: string | null = null;
async function zone(): Promise<string | null> {
  if (zoneId) return zoneId;
  const z = await cf<{ id: string }[]>("GET", `/zones?name=${ZONE}`);
  zoneId = z.ok && z.result?.[0]?.id ? z.result[0].id : null;
  return zoneId;
}

type Rec = { id: string; type: string; content: string; proxied?: boolean; comment?: string | null };
async function recordsOf(name: string): Promise<Rec[] | null> {
  const z = await zone();
  if (!z) return null;
  const r = await cf<Rec[]>("GET", `/zones/${z}/dns_records?name=${name}&per_page=50`);
  return r.ok ? r.result.filter((x) => ["A", "AAAA", "CNAME"].includes(x.type)) : null;
}

async function accountId(): Promise<string | null> {
  const set = await getIntegration("cloudflare.account_id");
  if (set) return set;
  const a = await cf<{ id: string }[]>("GET", "/accounts");
  return a.ok && a.result?.length === 1 ? a.result[0].id : null;
}

async function pagesStatus(): Promise<string> {
  const a = await accountId();
  if (!a) return "unknown (no account)";
  const d = await cf<{ status: string; validation_data?: { status?: string } }>("GET", `/accounts/${a}/pages/projects/${PROJECT}/domains/${HOST}`);
  if (!d.ok) return `unknown (${d.errors.slice(0, 60)})`;
  const v = d.result.validation_data?.status;
  return d.result.status === "active" && (!v || v === "active") ? "active" : `${d.result.status}${v ? `/${v}` : ""}`;
}

const comment = (what: string) => `edge-route ${what} — lib/edgeRoute.ts (Admin → Fast India routing)`;

async function batch(body: Record<string, unknown>): Promise<string | null> {
  const z = await zone();
  if (!z) return "zone not visible to the token";
  const r = await cf("POST", `/zones/${z}/dns_records/batch`, body);
  return r.ok ? null : r.errors;
}

/**
 * The India addresses live under FAST_NAME, never under www. Adds go first and removals in a second call a few seconds
 * later, so the set is never empty anywhere on Cloudflare's network — an empty answer would be remembered by resolvers
 * for the zone's SOA minimum, 30 minutes (Cloudflare does not let the free plan lower it: error 1003, 15 Dec 2026).
 */
async function setFastSet(current: Rec[], ips: string[]): Promise<string | null> {
  const want = new Set(ips);
  const have = new Set(current.filter((r) => r.type === "A").map((r) => r.content));
  const posts = ips.filter((ip) => !have.has(ip)).map((ip) => ({ name: FAST_NAME, type: "A", content: ip, ttl: TTL, proxied: false, comment: comment("fast addresses") }));
  if (posts.length) {
    const err = await batch({ posts });
    if (err) return err;
    if (current.length) await new Promise((r) => setTimeout(r, TEST ? 0 : 5000));
  }
  const deletes = current.filter((r) => r.type !== "A" || !want.has(r.content)).map((r) => ({ id: r.id }));
  return deletes.length ? batch({ deletes }) : null;
}

/** Points www at `target` by editing its one CNAME in place: a single record changes, so there is never a gap. */
async function pointWww(www: Rec, target: string): Promise<string | null> {
  if (www.content.replace(/\.$/, "") === target) return null;
  const z = await zone();
  if (!z) return "zone not visible to the token";
  const r = await cf("PATCH", `/zones/${z}/dns_records/${www.id}`, {
    content: target,
    ttl: TTL,
    proxied: false,
    comment: comment(target === PAGES_HOST ? "normal route" : "fast route"),
  });
  return r.ok ? null : r.errors;
}

/* ---------------------------------------------------------------- probes */

/** Jio and Airtel probes (Globalping) fetch the check file through each live address and through the normal route. */
async function cityProbe(ips: string[]): Promise<Record<string, string>> {
  const targets = [...ips, ...(await normalAddresses()).slice(0, 1)];
  const out: Record<string, string> = {};
  await Promise.all(
    targets.map(async (ip) => {
      try {
        const start = await fetch("https://api.globalping.io/v1/measurements", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            type: "http", target: ip, locations: [{ asn: 55836, limit: 2 }, { asn: 24560, limit: 2 }],
            measurementOptions: { protocol: "HTTPS", request: { method: "GET", host: HOST, path: CHECK_PATH } },
          }),
          signal: AbortSignal.timeout(10_000),
        });
        const { id } = (await start.json()) as { id?: string };
        if (!id) return;
        for (let i = 0; i < 12; i++) {
          await new Promise((r) => setTimeout(r, 2000));
          const m = (await (await fetch(`https://api.globalping.io/v1/measurements/${id}`, { signal: AbortSignal.timeout(10_000) })).json()) as {
            status: string; results: { probe: { asn: number }; result: { statusCode?: number; rawHeaders?: string } }[];
          };
          if (m.status === "in-progress") continue;
          const parts = m.results.map((x) => {
            const colo = (x.result.rawHeaders ?? "").match(/cf-ray: \w+-(\w+)/i)?.[1] ?? "?";
            return `${x.probe.asn === 55836 ? "Jio" : "Airtel"} ${colo} ${x.result.statusCode ?? "fail"}`;
          });
          out[ip] = parts.join(", ");
          return;
        }
      } catch {
        /* a probe service outage is not our outage */
      }
    }),
  );
  return out;
}

/* ------------------------------------------------------------------ tick */

async function takeLease(): Promise<boolean> {
  const got = (await db.execute(sql`
    INSERT INTO integrations (key, value, is_secret, updated_at) VALUES (${LEASE}, 'held', false, now())
    ON CONFLICT (key) DO UPDATE SET value = 'held', updated_at = now()
      WHERE integrations.updated_at < now() - interval '50 seconds'
    RETURNING key`)) as unknown as unknown[];
  return got.length > 0;
}
async function dropLease() {
  await db.execute(sql`UPDATE integrations SET updated_at = now() - interval '1 hour' WHERE key = ${LEASE}`).catch(() => {});
}

async function tellOwnerSafe(text: string) {
  if (TEST) return;
  try {
    const { tellOwner } = await import("@/lib/telegramBot");
    await tellOwner(text);
  } catch {
    /* no linked chat: the admin screen and /api/health still show it */
  }
}

export type TickResult = { ok: boolean; mode: EdgeState["mode"]; active: string[]; detail: string };

/**
 * One decision. `force`: "normal" (owner pressed Fall back now) or "try" (owner pressed Try fast now: skips the
 * cooldown). Called twice a minute by the cron route, and once by the admin's buttons.
 */
export async function tick(force?: "normal" | "try"): Promise<TickResult> {
  if (!(await takeLease())) {
    const s = await readState();
    return { ok: true, mode: s.mode, active: s.active, detail: "another run holds the lease" };
  }
  const s = await readState();
  try {
    // The owner pressed Try fast now: the cooldown is over for good, not only for this run (going fast takes two runs).
    if (force === "try") s.fallbackAt = null;
    const enabled = await getIntegrationFlag("edge.route.enabled");
    const wwwRecs = await recordsOf(HOST);
    const fastRecs = await recordsOf(FAST_NAME);
    if (!wwwRecs || !fastRecs) {
      s.reason = (await token()) ? "Cloudflare API not reachable or token refused — DNS left as it is" : "no Cloudflare token — normal route";
      await saveState(s);
      return { ok: !(s.mode === "fast"), mode: s.mode, active: s.active, detail: s.reason };
    }
    // DNS is the truth: someone may have changed it by hand. Ours is exactly one DNS-only CNAME at www, pointing at
    // pages.dev (normal) or FAST_NAME (fast), and only candidate addresses at FAST_NAME.
    const www = wwwRecs.length === 1 && wwwRecs[0].type === "CNAME" && !wwwRecs[0].proxied ? wwwRecs[0] : null;
    const target = www ? www.content.replace(/\.$/, "") : "";
    const fastSetOurs = fastRecs.every((r) => r.type === "A" && !r.proxied && CANDIDATES.includes(r.content));
    if (!www || (target !== PAGES_HOST && target !== FAST_NAME) || !fastSetOurs) {
      // Neither of our shapes (a hand rollback to the origin, an edit in the dashboard): stand back entirely.
      const shown = [...wwwRecs.map((r) => `www ${r.type} ${r.content}${r.proxied ? " proxied" : ""}`), ...(fastSetOurs ? [] : fastRecs.map((r) => `edge-in ${r.type} ${r.content}`))];
      s.reason = `DNS was set by hand (${shown.join(", ") || "no www record"}) — the watchdog leaves it alone`;
      await saveState(s);
      return { ok: true, mode: s.mode, active: s.active, detail: s.reason };
    }
    const prepared = fastRecs.map((r) => r.content);
    s.mode = target === FAST_NAME ? "fast" : "normal";
    s.active = s.mode === "fast" ? prepared : [];

    const round = await checkRound();
    s.ref = { ok: Boolean(round.ref), at: now(), why: round.ref ? "ok" : round.refWhy, ms: round.ref?.ms };
    for (const ip of CANDIDATES) {
      const r = round.results[ip];
      const h = s.health[ip] ?? { fails: 0, oks: 0, at: "", why: "" };
      s.health[ip] = r.ok
        ? { fails: 0, oks: h.oks + 1, at: now(), why: "ok", ms: r.f?.ms, certDays: r.f?.certDays ?? undefined }
        : { fails: h.fails + 1, oks: 0, at: now(), why: r.why, ms: r.f?.ms, certDays: r.f?.certDays ?? undefined };
    }
    const certs = Object.values(round.results).map((r) => r.f?.certDays).filter((d): d is number => typeof d === "number");
    s.certDays = round.ref?.certDays ?? (certs.length ? Math.min(...certs) : null);
    s.pages = { status: await pagesStatus(), at: now() };

    // Jio + Airtel from other cities, every 30 minutes while fast.
    if (!TEST && s.mode === "fast" && (!s.probeAt || Date.now() - Date.parse(s.probeAt) > PROBE_EVERY_MS)) {
      s.probeAt = now();
      s.probe = await cityProbe(s.active);
      const refProbe = Object.entries(s.probe).find(([ip]) => !CANDIDATES.includes(ip))?.[1] ?? "";
      const refFine = !/fail|\b[45]\d\d\b/.test(refProbe);
      for (const ip of s.active) {
        const line = s.probe[ip];
        const bad = line ? (line.match(/fail|\b[45]\d\d\b/g) ?? []).length : 0;
        if (refFine && bad >= 2) {
          s.health[ip] = { ...(s.health[ip] ?? { oks: 0, at: "", why: "" }), fails: FAIL_REMOVE, oks: 0, at: now(), why: `city probes: ${line}` };
          note(s, `${ip} failed from Jio/Airtel probes (${line})`);
        }
      }
    }

    const healthy = (ip: string) => (s.health[ip]?.fails ?? 0) < FAIL_REMOVE;
    const ready = (ip: string) => (s.health[ip]?.oks ?? 0) >= OK_ADD;
    const pagesOk = s.pages.status === "active";
    const pick = (keep: string[]) => {
      const out = [...keep];
      for (const ip of CANDIDATES) {
        if (out.length >= ACTIVE_TARGET) break;
        if (out.includes(ip) || !ready(ip)) continue;
        if (out.some((o) => rangeOf(o) === rangeOf(ip))) continue; // spread over ranges first
        out.push(ip);
      }
      for (const ip of CANDIDATES) {
        if (out.length >= ACTIVE_TARGET) break;
        if (!out.includes(ip) && ready(ip)) out.push(ip);
      }
      return out;
    };

    const fallBack = async (why: string, automatic: boolean) => {
      const err = await pointWww(www, PAGES_HOST);
      if (err) {
        note(s, `could not fall back (${why}): ${err}`);
        s.reason = `FALLBACK FAILED: ${err}`;
        await logError(new Error(`edge-route fallback failed: ${err}`), { route: "edgeRoute.tick" });
        return;
      }
      s.mode = "normal";
      s.active = [];
      s.lastSwitch = now();
      s.reason = why;
      if (automatic) s.fallbackAt = now();
      note(s, `→ normal route: ${why}`);
      await tellOwnerSafe(`Website routing: back to the normal route — ${why}. The site stays up; Jio/Airtel visitors are slower until fast routing returns.`);
    };

    if (force === "normal") {
      await fallBack("owner pressed Fall back now", false);
    } else if (s.mode === "fast") {
      const healthyActive = s.active.filter(healthy);
      const allDown = s.active.every((ip) => !healthy(ip)) && !round.ref;
      if (!enabled) await fallBack("fast routing switched off", false);
      else if (!pagesOk) await fallBack(`Pages domain is "${s.pages.status}"`, true);
      else if (s.certDays !== null && s.certDays < CERT_MIN_DAYS) await fallBack(`certificate has ${s.certDays} days left — letting Pages renew it the usual way`, true);
      else if (s.active.length < ACTIVE_MIN) await fallBack(`only ${s.active.length} address${s.active.length === 1 ? "" : "es"} in ${FAST_NAME}`, true);
      else if (allDown) s.reason = "every route failing (Cloudflare or Pages) — DNS left as it is, it cannot fix this";
      else {
        const next = pick(healthyActive);
        if (next.length < ACTIVE_MIN) await fallBack(`only ${next.length} healthy fast address${next.length === 1 ? "" : "es"}`, true);
        else if (next.join() !== s.active.join()) {
          const err = await setFastSet(fastRecs, next);
          if (err) {
            note(s, `could not update addresses: ${err}`);
            if (healthyActive.length < ACTIVE_MIN) await fallBack(`address update failed and only ${healthyActive.length} healthy`, true);
          } else {
            const gone = s.active.filter((ip) => !next.includes(ip));
            note(s, `addresses ${s.active.join(", ")} → ${next.join(", ")}`);
            if (gone.length) await tellOwnerSafe(`Website routing: replaced ${gone.join(", ")} (${gone.map((g) => s.health[g]?.why).join("; ")}). Fast routing continues on ${next.join(", ")}.`);
            s.active = next;
            s.reason = "fast";
          }
        } else s.reason = "fast";
      }
    } else {
      // normal → fast only when every condition holds, and in two runs: first FAST_NAME gets the addresses, and only on a
      // later run (≥ 30 s on, once Cloudflare's network has them) does www point there — so nobody can be sent to an
      // empty name.
      const cooling = s.fallbackAt && Date.now() - Date.parse(s.fallbackAt) < COOLDOWN_MS;
      const next = pick([]);
      const why = !enabled ? "fast routing is switched off"
        : !pagesOk ? `Pages domain is "${s.pages.status}"`
        : s.certDays === null || s.certDays < CERT_START_DAYS ? `certificate days: ${s.certDays ?? "unknown"}`
        : cooling ? `waiting 30 min after the last fallback (${s.fallbackAt})`
        : next.length < ACTIVE_TARGET ? `${next.length} of ${ACTIVE_TARGET} addresses ready (need ${OK_ADD} passes in a row)`
        : "";
      if (why) s.reason = why;
      else if ([...prepared].sort().join() !== [...next].sort().join()) {
        const err = await setFastSet(fastRecs, next);
        s.reason = err ? `could not prepare ${FAST_NAME}: ${err}` : `preparing ${FAST_NAME} (${next.join(", ")}) — www moves on the next run`;
        note(s, s.reason);
      } else {
        const err = await pointWww(www, FAST_NAME);
        if (err) {
          s.reason = `could not switch to fast: ${err}`;
          note(s, s.reason);
        } else {
          s.mode = "fast";
          s.active = prepared;
          s.lastSwitch = now();
          s.fallbackAt = null;
          s.probeAt = null; // probe the new addresses on the next run
          s.reason = "fast";
          note(s, `→ fast route: ${prepared.join(", ")}`);
          await tellOwnerSafe(`Website routing: fast India route ON (${prepared.join(", ")}). Jio and Airtel visitors are now served from India.`);
        }
      }
    }
    await saveState(s);
    // A problem the owner should know about: fast routing wanted but not running for a reason other than "waiting".
    const problem = enabled && s.mode === "normal" && /FAILED|Pages domain|certificate|healthy|not reachable|refused/.test(s.reason);
    return { ok: !problem, mode: s.mode, active: s.active, detail: `${s.mode}${s.active.length ? ` ${s.active.join(",")}` : ""} — ${s.reason}` };
  } catch (error) {
    await logError(error, { route: "edgeRoute.tick" });
    await saveState(s).catch(() => {});
    return { ok: false, mode: s.mode, active: s.active, detail: `error: ${(error as Error).message.slice(0, 120)}` };
  } finally {
    await dropLease();
  }
}

/** For the admin's token field: is this token able to do the job (DNS edit on the zone, read the Pages domain)? */
export async function verifyToken(candidate: string): Promise<string | null> {
  const h = { authorization: `Bearer ${candidate}` };
  const get = async (p: string) => (await (await fetch(`https://api.cloudflare.com/client/v4${p}`, { headers: h, signal: AbortSignal.timeout(15_000) })).json()) as { success?: boolean; result?: { id: string }[] };
  const z = await get(`/zones?name=${ZONE}`);
  const id = z.success ? z.result?.[0]?.id : null;
  if (!id) return "This token cannot see the admissionhands.com zone.";
  const recs = (await get(`/zones/${id}/dns_records?name=${HOST}`)) as { success?: boolean; result?: Rec[] };
  if (!recs.success || !recs.result?.length) return "This token cannot read DNS records.";
  // Prove it can edit: write the record's own comment back unchanged (nothing about the record changes).
  const r0 = recs.result[0];
  const edit = (await (
    await fetch(`https://api.cloudflare.com/client/v4/zones/${id}/dns_records/${r0.id}`, {
      method: "PATCH",
      headers: { ...h, "content-type": "application/json" },
      body: JSON.stringify({ comment: r0.comment ?? "" }),
      signal: AbortSignal.timeout(15_000),
    })
  ).json()) as { success?: boolean };
  if (!edit.success) return "This token can read DNS but not edit it (needs Zone → DNS: Edit).";
  const acct = (await getIntegration("cloudflare.account_id")) ?? (await get("/accounts")).result?.[0]?.id;
  if (!acct) return "This token cannot see the Cloudflare account (needs Pages: Read).";
  const pages = await get(`/accounts/${acct}/pages/projects/${PROJECT}/domains`);
  if (!pages.success) return "This token cannot read the Pages project (needs Account → Cloudflare Pages: Read).";
  return null;
}

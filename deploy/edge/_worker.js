/**
 * Admission Hands in-country edge — a Cloudflare Pages project (advanced mode)
 * in front of the Oracle Mumbai origin. Same pattern as KÓSMAE's.
 *
 * Why: admissionhands.com is on Cloudflare's Free plan, whose addresses Indian
 * ISPs route abroad (Airtel → Marseille, measured colo=MRS, 0.70 s to first
 * byte for a page the app renders in 54 ms). *.pages.dev, and a DNS-only custom
 * domain on it, is answered in-country (DEL/BOM/MAA).
 *
 * What runs here: only HTML, RSC, /api and images. _next/static and the public
 * files are uploaded with the project and served by Pages without invoking this
 * worker (_routes.json) — they are free and unlimited, worker requests are not
 * (Workers Free: 100,000 a day).
 *
 * What is cached: nothing personal, ever. Images (/_next/image, uploads) that
 * say `public` with a max-age; and pages for ANONYMOUS visitors only — the
 * locked page every logged-out visitor gets anyway (see cacheKind). Never
 * cached: /api, /admin, /account, /login, documents, RSC, any non-GET,
 * anything sent with a session cookie, any crawler, any response that sets a
 * cookie.
 *
 * The visitor's address: through this hop the origin would see the worker's.
 * The worker sends it as x-ah-client-ip with x-ah-edge-key (EDGE_SHARED_SECRET);
 * src/lib/clientIp.ts believes it only with that key. Visitor-sent x-ah-*
 * headers are deleted first.
 *
 * Env (Pages project settings): ORIGIN_URL = https://origin.admissionhands.com,
 * EDGE_SHARED_SECRET (secret). Rollback: point www back at the proxied A record
 * 137.23.39.214 (scripts/edge/README in deploy/edge).
 */
const CANONICAL = "www.admissionhands.com";
const FRESH_MS = 60 * 1000;
const STALE_MS = 7 * 24 * 60 * 60 * 1000;

const NEVER_PREFIX = ["/api", "/admin", "/account", "/login", "/cdn-cgi"];
const SESSION_COOKIES = ["ah_user=", "ah_unlock=", "ah_admin_session="];
// Since 2026-10-12 a crawler is served exactly what a visitor is (no gated rows exist any more), so search crawlers take
// the same cached pages — Googlebot gets a page in ~0.16 s instead of ~0.7 s, which lets it crawl more of the site
// (2026-11-11). Only Search Console's live test is passed through, so "Test live URL" always sees the origin.
const CRAWLER_UA = /(google-inspectiontool)/i;

function isImage(p) {
  return p === "/_next/image" || p.startsWith("/assets/images/uploads/");
}

// Ad and campaign tags never change what a page says, so they are left out of the cache key (2026-12-15): with them in it,
// every click from an ad, a WhatsApp campaign or Google's own `srsltid` was a miss sent to Mumbai. The origin still gets
// the full address, and the browser keeps it, so analytics still read the campaign.
const TRACKING = /^(utm_[a-z_]+|gclid|gbraid|wbraid|gad_source|gad_campaignid|dclid|fbclid|msclkid|srsltid|_gl|igshid|ttclid|twclid|yclid|mc_cid|mc_eid|li_fat_id|epik|rdt_cid)$/i;
function keySearch(url) {
  if (!url.search) return "";
  const sp = new URLSearchParams(url.search);
  for (const k of [...sp.keys()]) if (TRACKING.test(k)) sp.delete(k);
  sp.sort();
  const s = sp.toString();
  return s ? `?${s}` : "";
}

// Where and how a page was answered, for the page's own timing beacon (/api/vitals): the Cloudflare location, the cache
// state and the visitor's network number (an ISP, never a person). Indian ISPs route Cloudflare's shared addresses abroad
// — Jio to Singapore, Airtel to Marseille (measured 2026-12-15) — and this is how real visits show which.
function timing(res, request, state) {
  const cf = request.cf || {};
  const desc = `${cf.colo || "?"} ${state} ${cf.asn || 0}`.replace(/[^A-Za-z0-9 _-]/g, "");
  res.headers.set("server-timing", `edge;desc="${desc}"`);
  return res;
}

/**
 * "image" | "html" | null. HTML is cached only for an anonymous document
 * request — the same rule the zone's "HTML for logged-out visitors" cache rule
 * applied to www before the edge (scripts/cf_html_cache.mjs): an anonymous
 * visitor always gets the same, locked page, so one copy serves all of them for
 * a minute. Signed in, unlocked or admin (any session cookie), a crawler (a
 * verified one is served the gated rows), an RSC request, /api and the private
 * paths all go to the origin every time.
 */
function cacheKind(request, url) {
  if (request.method !== "GET") return null;
  const p = url.pathname;
  if (NEVER_PREFIX.some((x) => p === x || p.startsWith(x + "/"))) return null;
  if (p.includes("/documents")) return null;
  const cookie = request.headers.get("cookie") || "";
  if (SESSION_COOKIES.some((c) => cookie.includes(c))) return null;
  if (CRAWLER_UA.test(request.headers.get("user-agent") || "")) return null;
  if (isImage(p)) return "image";
  const rsc = request.headers.get("rsc") === "1" || url.searchParams.has("_rsc") || request.headers.has("next-router-prefetch");
  if (rsc) return null;
  if (!(request.headers.get("accept") || "").includes("text/html")) return null;
  return "html";
}

/** A page is kept when it is a plain, cookie-free 200 of HTML. Its no-store is per-visitor intent the cookie test above already honours. */
function storableHtml(res) {
  return (
    res.status === 200 &&
    (res.headers.get("content-type") || "").includes("text/html") &&
    !res.headers.has("set-cookie")
  );
}

function storable(res) {
  const cc = (res.headers.get("cache-control") || "").toLowerCase();
  return (
    res.status === 200 &&
    cc.includes("public") &&
    /(s-maxage|max-age)=[1-9]/.test(cc) &&
    !cc.includes("private") &&
    !cc.includes("no-store") &&
    !res.headers.has("set-cookie")
  );
}

function originRequest(request, url, env) {
  const target = new URL(url.pathname + url.search, env.ORIGIN_URL);
  const h = new Headers(request.headers);
  for (const k of [...h.keys()]) if (k.startsWith("x-ah-")) h.delete(k); // never trust the visitor's own
  h.delete("host");
  h.set("x-ah-edge-key", env.EDGE_SHARED_SECRET);
  const ip = request.headers.get("cf-connecting-ip");
  if (ip) h.set("x-ah-client-ip", ip);
  const country = request.cf && request.cf.country;
  if (country) h.set("x-ah-country", String(country));
  const init = { method: request.method, headers: h, redirect: "manual" };
  if (request.method !== "GET" && request.method !== "HEAD") init.body = request.body;
  return new Request(target, init);
}

async function store(cache, key, res) {
  const h = new Headers(res.headers);
  h.set("x-edge-cc", res.headers.get("cache-control") || "");
  h.set("x-edge-stored", String(Date.now()));
  h.set("cache-control", `public, max-age=${STALE_MS / 1000}`);
  const body = await res.arrayBuffer(); // buffer: a streamed body that outlives the request can be cut off
  await cache.put(key, new Response(body, { status: res.status, headers: h }));
}

function toVisitor(res, state) {
  const h = new Headers(res.headers);
  h.set("cache-control", h.get("x-edge-cc") || "public, max-age=0");
  h.delete("x-edge-cc");
  h.delete("x-edge-stored");
  h.set("x-edge", state);
  return new Response(res.body, { status: res.status, headers: h });
}

const keep = (kind, res) => (kind === "html" ? storableHtml(res) : storable(res));
// Pages: fresh a minute, then served while the origin is asked again, for at
// most ten. Images: fresh a minute, kept a week (their names never change).
const STALE = { html: 10 * 60 * 1000, image: STALE_MS };
// A search crawler may take a page up to a day old while the origin is asked again behind it (2026-11-11): Search
// Console's crawl stats showed 797 ms a fetch and ~800 fetches a day, most re-fetching pages already indexed — a fast
// answer lets the same crawl reach more pages. A visitor keeps the ten-minute rule; the live test still passes through.
const SEARCH_BOT = /googlebot|bingbot|google-extended|applebot|duckduckbot|yandex(bot)?|petalbot/i;
const CRAWLER_STALE_MS = 24 * 60 * 60 * 1000;
// Pages that follow a live round or MCC's notices keep the visitors' ten-minute rule for crawlers too (2026-11-17:
// Googlebot was still being handed the Round 2 page from before MCC's hold notice — a day-old copy is wrong there).
const LIVE_PAGE = /^\/($|neet-pg-counselling(\/.*)?$|neet-pg-counselling-kaise-hoti-hai$|neet-counselling-updates$|neet-pg-choice-filling$|neet-pg-process$|neet-pg-round-3-strategy$|neet-pg-cut-off-reduction$|neet-pg-qualifying-marks$)/;
// Data pages (one college, branch, branch × state, PG state, stipend, fee, city, SS/MDS course, counselling-by-state)
// change only when an import runs, and most are opened a few times a day per edge, so the ten-minute window sent
// nearly every visit to Mumbai (MISS 0.15–0.42 s vs HIT 0.06 s; real-user mobile TTFB 1.25 s against Shiksha's
// 0.89 s, 2026-11-14 benchmark). A visitor may now get such a page up to six hours old while the origin is asked again
// behind the visit, so the next visitor gets it fresh. Pages that follow a live round or notices (home,
// /neet-pg-counselling, updates, choice filling, hubs) keep the ten-minute rule.
//
// 24 hours since 2026-12-10 (it was 6), and MBBS state pages with them: Google's real-user data still put the site's
// first byte at 0.87 s (p75) while every other vital was good, and a page whose words change is dropped from here within
// a minute of the watcher seeing it (changedAt below), so the longer window cannot hold back a real change. A search
// crawler has had the same 24 hours since 2026-11-11. Since 2026-12-15 the day covers every page but LIVE_PAGE (hubs
// too: the watcher reads them hourly and the edge drops a changed copy within a minute).
const DATA_STALE_MS = 24 * 60 * 60 * 1000;

// Pages whose words changed (src/lib/pageWatch.ts, 2026-11-18): a copy stored before its page changed is never served —
// not to a visitor, not to a search crawler — so an engine told about a change reads the change, not a day-old copy.
// The list (path → ms) comes from the origin at most every 30 s per isolate, kept in this location's cache for a new
// isolate. It fails open: with no list, the edge behaves exactly as before.
const CHANGES_EVERY = 30 * 1000; // lib/pageWatch.ts pings engines 45 s after a change, once every isolate has re-read this
let changes = { at: 0, c: {} };
let changesLoading = null;

async function loadChanges(env, cache, metaKey) {
  const res = await fetch(new Request(new URL("/api/edge/changes", env.ORIGIN_URL), {
    headers: { "x-ah-edge-key": env.EDGE_SHARED_SECRET, accept: "application/json" },
  }));
  if (!res.ok) throw new Error(String(res.status));
  const j = await res.json();
  const v = { at: Date.now(), c: j && j.c && typeof j.c === "object" ? j.c : {} };
  changes = v;
  // Kept a day, so a new isolate starts from a list (perhaps an older one) instead of none.
  await cache.put(metaKey, new Response(JSON.stringify(v), { headers: { "content-type": "application/json", "cache-control": "public, max-age=86400" } }));
}

/**
 * When the page last changed, from the origin's list. `wait` (search crawlers only): wait up to 800 ms for a list older
 * than 30 s, so an engine told about a change reads the change (edge test, 2026-11-18). A visitor never waits
 * (2026-12-15): this site has so few visits per location that the list was nearly always older than 30 s, so almost every
 * cached page waited on a round trip to Mumbai — from Singapore or Marseille, 100–300 ms added to a "HIT" (Jio and Airtel
 * probes, 2026-12-15). A visitor is answered from the list in hand while a fresh one loads behind the visit; at worst one
 * visit in the minute after a change sees the copy from before it, as the one-minute freshness window always allowed.
 */
async function changedAt(path, env, ctx, cache, host, wait) {
  const metaKey = new Request(`https://${host}/__meta/changes`, { method: "GET" });
  if (!changes.at) {
    const hit = await cache.match(metaKey).catch(() => null);
    if (hit) {
      try {
        const v = await hit.json();
        if (v && v.c && typeof v.at === "number") changes = v;
      } catch {}
    }
  }
  if (!changesLoading && Date.now() - changes.at > CHANGES_EVERY) {
    changesLoading = loadChanges(env, cache, metaKey)
      .catch(() => {
        changes = { at: Date.now() - CHANGES_EVERY + 15000, c: changes.c }; // try again in 15 s
      })
      .finally(() => {
        changesLoading = null;
      });
    ctx.waitUntil(changesLoading);
  }
  if (wait && changesLoading) await Promise.race([changesLoading, new Promise((r) => setTimeout(r, 800))]);
  return Number(changes.c[path] || 0);
}

async function revalidate(kind, cache, key, cached, request, url, env) {
  const req = originRequest(request, url, env);
  const etag = cached.headers.get("etag");
  if (etag) req.headers.set("if-none-match", etag);
  const res = await fetch(req);
  if (res.status === 304) return store(cache, key, cached.clone());
  if (keep(kind, res)) return store(cache, key, res);
  // The origin is restarting or failing (a deploy's switch answers 502 for some seconds): the copy we hold is the only
  // good answer there is, so it stays. Until 2026-12-10 this refresh deleted it, and the next visitor got the error.
  if (res.status >= 500) return;
  // Gone, moved or now personal: drop the copy so the next visitor gets the real answer.
  return cache.delete(key);
}

/** The project's own *.pages.dev address must never be indexed beside www. */
function finish(res, url) {
  if (url.hostname !== CANONICAL) res.headers.set("x-robots-tag", "noindex");
  return res;
}

function passThrough(res, url, request) {
  const out = new Response(res.body, res);
  out.headers.set("x-edge", "PASS");
  if ((out.headers.get("content-type") || "").includes("text/html")) timing(out, request, "PASS");
  return finish(out, url);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const kind = cacheKind(request, url);
    if (!kind) return passThrough(await fetch(originRequest(request, url, env)), url, request);

    const cache = caches.default;
    const bot = kind === "html" && SEARCH_BOT.test(request.headers.get("user-agent") || "");
    const html = (res, state) => finish(kind === "html" ? timing(res, request, state) : res, url);
    // One key space per kind, on the canonical host, so the pages.dev address
    // and www never share a copy.
    const key = new Request(`https://${url.hostname}/__${kind}${url.pathname}${keySearch(url)}`, { method: "GET" });
    let cached = await cache.match(key);
    if (cached && kind === "html") {
      const changed = await changedAt(url.pathname, env, ctx, cache, url.hostname, bot).catch(() => 0);
      if (changed && changed > Number(cached.headers.get("x-edge-stored") || 0)) cached = null; // stored before the page changed
    }
    if (cached) {
      const age = Date.now() - Number(cached.headers.get("x-edge-stored") || 0);
      if (age < FRESH_MS) return html(toVisitor(cached, "HIT"), "HIT");
      // Every page but the live ones may be a day old (2026-12-15; data pages since 2026-12-10, hubs ten minutes before):
      // a page whose words change is dropped here within a minute of the watcher seeing it (changedAt above), so the day
      // only spares the first visitor of the day at this location a trip to Mumbai.
      const limit = kind === "html" ? (LIVE_PAGE.test(url.pathname) ? STALE.html : bot ? CRAWLER_STALE_MS : DATA_STALE_MS) : STALE[kind];
      if (age < limit) {
        ctx.waitUntil(revalidate(kind, cache, key, cached.clone(), request, url, env).catch(() => {}));
        return html(toVisitor(cached, "STALE"), "STALE");
      }
    }
    // The origin failing (5xx, or no answer at all) is never shown while any copy of the page exists here — however
    // old, even one stored before the page last changed: Search Console recorded "Server error (5xx)" on pages crawled
    // during deploy restarts (16–23 Nov 2026). With no copy, a 503 with Retry-After tells a crawler to come back.
    let res = null;
    try {
      res = await fetch(originRequest(request, url, env));
    } catch {}
    if (!res || res.status >= 500) {
      const spare = await cache.match(key).catch(() => null);
      if (spare) return html(toVisitor(spare, "STALE-ERROR"), "STALE-ERROR");
      if (!res) {
        return finish(
          new Response("The site is restarting. Please try again in a moment.", {
            status: 503,
            headers: { "content-type": "text/plain; charset=utf-8", "retry-after": "30", "cache-control": "no-store", "x-edge": "DOWN" },
          }),
          url,
        );
      }
    }
    if (keep(kind, res)) ctx.waitUntil(store(cache, key, res.clone()));
    const out = new Response(res.body, res);
    out.headers.set("x-edge", "MISS");
    if (res.status >= 500 && !out.headers.has("retry-after")) out.headers.set("retry-after", "30");
    return html(out, "MISS");
  },
};

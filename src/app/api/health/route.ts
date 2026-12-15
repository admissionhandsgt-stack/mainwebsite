import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { readBeats } from "@/lib/heartbeat";

/**
 * GET /api/health — is everything that runs by itself still running? Read every 5 minutes by Google Cloud Monitoring
 * uptime checks (project admissionhands-seo-1008), which email the owner when it answers anything but 200 twice running.
 *
 * Header `x-health-key` = HEALTH_SECRET. Without it (or with HEALTH_SECRET unset) the route is a 404 before it touches
 * the database: the repository is public, so the list of what we run and when it last worked is not for anybody.
 *
 * A heartbeat that has never been written reads as "pending", not a failure, so a new job (or the weekly NMC sync after
 * a fresh database) does not page anybody. Every job here beats at least weekly; check `pending` is empty a week after
 * adding one.
 */
export const dynamic = "force-dynamic";

const MIN = 60_000;
/** Job → the longest gap that is still normal (its schedule plus slack). */
const MAX_AGE: Record<string, number> = {
  sheets: 10 * MIN, // every 2 minutes
  notices: 20 * MIN, // every 5 minutes
  followups: 75 * MIN, // hourly at :23
  alerts: 150 * MIN, // every 2 hours at :07
  digest: 26 * 60 * MIN, // daily 04:30 UTC
  backup: 26 * 60 * MIN, // daily 21:15 UTC, written by the host's backup.sh
  nmc: 8 * 24 * 60 * MIN, // Sundays 21:45 UTC (Monday 03:15 IST — night, 2026-11-18)
  "search-links": 8 * 24 * 60 * MIN, // Sundays 20:17 UTC (Monday 01:47 IST — night, 2026-11-18)
  outreach: 26 * 60 * MIN, // daily 05:35 UTC
  "outreach-inbox": 3 * 60 * MIN, // hourly at :47
  "outreach-discover": 8 * 24 * 60 * MIN, // Tuesdays 05:50 UTC
  hunt: 26 * 60 * MIN, // daily 06:05 UTC
  "page-watch": 40 * MIN, // every 10 min: re-reads due pages, records the moment a page's words change (lib/pageWatch.ts)
  indexnow: 3 * 60 * MIN, // hourly at minute 25: changed URLs to Bing (IndexNow), 100 at a time
  // Every minute: the fast-India-routing watchdog (lib/edgeRoute.ts). Stale means nothing would fall back if an address
  // stopped serving the site; a failed beat means fast routing is wanted but down for a reason worth a look.
  "edge-route": 6 * MIN,
  "serp-research": 3 * 60 * MIN, // hourly at :50: autocomplete + what the web answers for our searches (Tavily)
  "index-status": 26 * 60 * MIN, // 19:35 and 22:05 UTC (01:05 and 03:35 IST — both at night since 2026-11-18, so the gap is ~21.5 h): Google index status of the oldest-checked sitemap URLs
};
/** The MCC result worker checks every 2 minutes near a round, every 30 otherwise. Any log line means it is running. */
const WORKER_MAX_AGE = 45 * MIN;
/**
 * A check that read MCC's pages. One failed read of MCC's own site (an SSL error on mcc.nic.in, 10 Dec 2026 09:36 UTC)
 * used to page the owner for 15 minutes while the site and the worker were fine; two failed reads in a row still do.
 */
const MCC_READ_MAX_AGE = 75 * MIN;
/** Official WhatsApp sends accepted by Meta with no receipt after 30 minutes — the outage of 13–16 Oct 2026 looked like this. */
const STUCK_WA_LIMIT = 3;
/** The container's limit is 2,560 MB; the app has died near 2.5 GB twice. */
const RSS_LIMIT_MB = 1_800;

function authorised(request: Request): boolean {
  const expected = process.env.HEALTH_SECRET ?? "";
  const given = request.headers.get("x-health-key") ?? "";
  if (expected.length < 32 || given.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

type Check = { name: string; ok: boolean; note?: string };

export async function GET(request: Request) {
  if (!authorised(request)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const checks: Check[] = [];
  const now = Date.now();
  const mins = (ms: number) => `${Math.round(ms / MIN)} min ago`;

  try {
    const beats = await readBeats();
    for (const [job, max] of Object.entries(MAX_AGE)) {
      const b = beats.get(job);
      if (!b) {
        checks.push({ name: job, ok: true, note: "pending (no run recorded yet)" });
        continue;
      }
      const age = now - b.at.getTime();
      const fresh = age <= max;
      checks.push({
        name: job,
        ok: fresh && b.ok,
        note: `${b.ok ? "ok" : "failed"} ${mins(age)}${fresh ? "" : " (late)"}${b.detail ? ` — ${b.detail}` : ""}`,
      });
    }

    const [worker] = (await db.execute(sql`
      SELECT to_json(max(at))#>>'{}' AS at,
             to_json(max(at) FILTER (WHERE level = 'check'))#>>'{}' AS read_at
        FROM mcc_worker_log
       WHERE at > now() - interval '7 days'
    `)) as unknown as Array<{ at: string | null; read_at: string | null }>;
    const ageOf = (at: string | null | undefined) => (at ? now - new Date(at).getTime() : Infinity);
    const workerAge = ageOf(worker?.at);
    const readAge = ageOf(worker?.read_at);
    const workerOk = workerAge <= WORKER_MAX_AGE;
    const readOk = readAge <= MCC_READ_MAX_AGE;
    checks.push({
      name: "mcc-worker",
      ok: workerOk && readOk,
      note: !Number.isFinite(workerAge)
        ? "never"
        : `${mins(workerAge)}${readAge === workerAge ? "" : `; last read MCC ${Number.isFinite(readAge) ? mins(readAge) : "never"}`}${
            workerOk ? "" : " (worker late)"
          }${readOk ? "" : " (MCC unreadable)"}`,
    });

    const [wa] = (await db.execute(sql`
      SELECT count(*)::int AS n FROM wa_messages
       WHERE direction = 'out' AND status = 'accepted'
         AND created_at BETWEEN now() - interval '24 hours' AND now() - interval '30 minutes'
    `)) as unknown as Array<{ n: number }>;
    checks.push({ name: "whatsapp-receipts", ok: (wa?.n ?? 0) < STUCK_WA_LIMIT, note: `${wa?.n ?? 0} without a receipt` });
  } catch (error) {
    checks.push({ name: "database", ok: false, note: error instanceof Error ? error.message.slice(0, 120) : "query failed" });
  }

  const rss = Math.round(process.memoryUsage().rss / 1024 / 1024);
  checks.push({ name: "memory", ok: rss < RSS_LIMIT_MB, note: `${rss} MB` });

  const ok = checks.every((c) => c.ok);
  return NextResponse.json(
    { ok, checks },
    { status: ok ? 200 : 503, headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } },
  );
}

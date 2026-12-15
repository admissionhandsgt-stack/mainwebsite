import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { limitOr429 } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

/**
 * One page view's time to first byte (the beacon in app/layout.tsx), into `edge_vitals` (migration 0070): the timing
 * phases, the Cloudflare location, the edge's cache state and the network number the edge reported in its
 * Server-Timing header. Only the page path is stored — never its query string, an IP, a user agent or who it was.
 * Always 204: a beacon reads no answer.
 */
const NAV = new Set(["navigate", "reload", "back_forward", "prerender"]);
const STATE = new Set(["HIT", "STALE", "MISS", "PASS", "STALE-ERROR"]);
const ECT = new Set(["slow-2g", "2g", "3g", "4g"]);
const none = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
const ms = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 120_000 ? Math.round(v) : null);

export async function POST(request: Request) {
  if (limitOr429(request, "vitals", 30, 10 * 60_000)) return none();
  let b: Record<string, unknown>;
  try {
    b = JSON.parse((await request.text()).slice(0, 1500));
  } catch {
    return none();
  }
  const ttfb = ms(b.t);
  const nav = typeof b.v === "string" && NAV.has(b.v) ? b.v : null;
  if (ttfb === null || !nav) return none();
  const rawPath = typeof b.p === "string" ? b.p.split(/[?#]/)[0].slice(0, 200) : "";
  const path = /^\/[a-z0-9/_.-]*$/i.test(rawPath) && !/^\/(admin|api)(\/|$)/.test(rawPath) ? rawPath : "(other)";
  const colo = typeof b.co === "string" && /^[A-Z]{3}$/.test(b.co) ? b.co : null;
  const state = typeof b.s === "string" && STATE.has(b.s) ? b.s : null;
  const asn = typeof b.asn === "number" && Number.isInteger(b.asn) && b.asn > 0 && b.asn < 2 ** 31 ? b.asn : null;
  const ect = typeof b.e === "string" && ECT.has(b.e) ? b.e : null;
  try {
    await db.execute(sql`
      INSERT INTO edge_vitals (path, nav, ttfb, dns, conn, tls, redirect, req, colo, state, asn, ect, rtt)
      VALUES (${path}, ${nav}, ${ttfb}, ${ms(b.dns)}, ${ms(b.con)}, ${ms(b.tls)}, ${ms(b.red)}, ${ms(b.req)},
              ${colo}, ${state}, ${asn}, ${ect}, ${ms(b.rtt)})`);
    if (Math.random() < 0.01) await db.execute(sql`DELETE FROM edge_vitals WHERE at < now() - interval '60 days'`);
  } catch {
    // A lost measurement is not worth an error; the table is a sample.
  }
  return none();
}

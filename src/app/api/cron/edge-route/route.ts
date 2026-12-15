import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { tick } from "@/lib/edgeRoute";
import { beat } from "@/lib/heartbeat";

/**
 * Every minute (server crontab): the fast-India-routing watchdog (lib/edgeRoute.ts) runs twice, ~30 s apart, so an
 * address that stops serving our site leaves DNS within about a minute.
 *
 *   * * * * * curl -fsS -m 90 -X POST -H "x-cron-secret: $(cat /opt/admissionhands/.cron-secret)" http://127.0.0.1:8150/api/cron/edge-route
 */
export const dynamic = "force-dynamic";
export const maxDuration = 90;

function authorised(request: Request): boolean {
  const expected = process.env.CRON_SECRET ?? "";
  const given = request.headers.get("x-cron-secret") ?? "";
  if (expected.length < 32 || given.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

export async function POST(request: Request) {
  if (!authorised(request)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const first = await tick();
  await new Promise((r) => setTimeout(r, 28_000));
  const second = await tick();
  await beat("edge-route", first.ok && second.ok, second.detail);
  return NextResponse.json({ first, second });
}

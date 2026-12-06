/**
 * The moment the page watcher last saw a page's words change (lib/pageWatch.ts, page_fingerprints.changed_at), read
 * straight from the database on each render — one indexed row — so the "Updated … IST" line and the JSON-LD dateModified
 * can never lag behind it. The sitemap-derived date (lib/pageDates.ts) is a cached build, and after a restart Next hands
 * out an expired build once while it rebuilds: an edge test on 2026-11-18 caught a page changed at 1:38 pm still saying
 * 11:37 am. The later of the two is the page's date.
 */
import { cache } from "react";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";

/** The later of two lastmods (a date, or an IST date and time). A bare day gives way to a time on that same day. */
export function laterOf(a: string | null | undefined, b: string | null | undefined): string | null {
  if (!b) return a ?? null;
  if (!a) return b;
  const da = a.slice(0, 10);
  const dbv = b.slice(0, 10);
  if (dbv !== da) return dbv > da ? b : a;
  if (a.length <= 10) return b;
  return Date.parse(b) >= Date.parse(a) ? b : a;
}

/**
 * The exact moment, in IST as a W3C datetime ("2026-11-17T19:44:12+05:30"), for pages that follow live events — MCC's
 * schedule and holds, notices, round results (2026-11-18). A value with no time of day stays a date: midnight is not a time
 * it changed. Sorts correctly beside plain dates (a later time of the same day sorts after the bare day). A raw database
 * timestamp ("2026-10-24T13:10:26.020477+00:00") is never handed to a page or the JSON-LD as it is (2026-12-06).
 */
export const istStamp = (v: string | Date | null | undefined): string => {
  if (!v) return "";
  const s = v instanceof Date ? v.toISOString() : String(v);
  if (!/\d{2}:\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return s.slice(0, 10);
  return `${new Date(d.getTime() + 330 * 60_000).toISOString().slice(0, 19)}+05:30`;
};

/**
 * A page's JSON-LD dateModified: the later of its own data date and the watcher's last recorded change, so it always says
 * what the sitemap's lastmod and the "Updated … IST" line say (ReviewedBy gives the same @id the watcher's time; two
 * different dateModified values on one page had disagreed on the round and city pages until 2026-12-06).
 */
export async function pageModified(path: string, own?: string | Date | null): Promise<string | undefined> {
  return laterOf(istStamp(own) || null, await changedAtFor(path)) ?? undefined;
}

/** This page's last watched change as an IST date and time ("2026-11-18T13:38:02+05:30"), or null. Never throws. */
export const changedAtFor = cache(async (path: string | null | undefined): Promise<string | null> => {
  if (!path) return null;
  try {
    const r = (await db.execute(sql`
      SELECT to_char(changed_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD"T"HH24:MI:SS') || '+05:30' AS at
        FROM page_fingerprints WHERE path = ${path} AND changed_at IS NOT NULL`)) as unknown as { at: string }[];
    return r[0]?.at ?? null;
  } catch {
    return null;
  }
});

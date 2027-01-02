import { sql } from "drizzle-orm";
import { db } from "@/db/client";

/**
 * A line on the cut-off page's list of updates ("date | what it says | link", page.pg_cut_reduction.latest_lines), written
 * when the site itself applies MCC's Round 3 dates or vacancy lists (2027-01-02) — until then a person typed each one. One
 * line per link: a line a person wrote for the same notice stands. The page drops lines older than six weeks.
 *
 * Server only.
 */
const KEY = "page.pg_cut_reduction.latest_lines";

export async function addLatestLine(on: string, words: string, url: string): Promise<void> {
  const line = `${on} | ${words.replace(/[|\r\n{}]+/g, " ").replace(/\s+/g, " ").trim()} | ${url}`;
  await db.execute(sql`
    UPDATE site_settings SET value = ${line} || E'\n' || COALESCE(value, ''), updated_at = now()
     WHERE key = ${KEY} AND position(${url} IN COALESCE(value, '')) = 0`);
}

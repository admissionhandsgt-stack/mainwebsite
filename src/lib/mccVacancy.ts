import { revalidateTag, unstable_cache } from "next/cache";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { logError } from "@/lib/logger";
import { getIntegration } from "@/lib/integrations";
import { tellOwner } from "@/lib/telegramBot";
import { addLatestLine } from "@/lib/cutUpdates";
import type { VacancyCount, VacancyData } from "@/components/reduction/RoundVacancy";
import shipped from "@/data/mccVacancy2026Round3.json";

/**
 * MCC's Round 3 vacancy lists on the cut-off page, by themselves (2027-01-02; owner: "aise updates check hoke automatic
 * post hone chahiye"). Until then a person ran scripts/mcc/vacancy_summary.py and released the file, so MCC's lists of
 * 2 Jan waited for a release. The mcc-worker counts each list the day MCC posts it, only if its rows add up to the total
 * MCC prints; `onVacancyList` checks the counts again and refreshes the pages.
 *
 * MCC posts a clear and a virtual list together and the page prints both, so a new clear list shows once the virtual list
 * of the same day (or the day either side) is in; until then the pair before it stays. The JSON file is the fallback.
 *
 * Server only.
 */

const ROUND = "Round 3";
const DAY_MS = 86_400_000;
const rowsOf = <T,>(r: unknown) => r as T[];
type ListRow = { url: string; kind: string; year: number; on: string; summary: VacancyCount | string };

const count = (v: VacancyCount | string): VacancyCount => (typeof v === "string" ? (JSON.parse(v) as VacancyCount) : v);

async function newestPair(): Promise<VacancyData | null> {
  const lists = rowsOf<ListRow>(
    await db.execute(sql`
      SELECT url, kind, year, posted_on::text AS "on", summary FROM mcc_vacancy_lists
       WHERE status = 'live' AND round = ${ROUND} ORDER BY posted_on DESC, detected_at DESC LIMIT 20`),
  );
  for (const c of lists.filter((l) => l.kind === "clear")) {
    const v = lists.find((l) => l.kind === "virtual" && l.year === c.year && Math.abs(Date.parse(l.on) - Date.parse(c.on)) <= DAY_MS);
    if (!v) continue;
    const virtual = count(v.summary);
    return {
      year: Number(c.year),
      round: ROUND,
      on: c.on,
      clear_url: c.url,
      clear: count(c.summary),
      virtual_url: v.url,
      virtual: { total: virtual.total, colleges: virtual.colleges, quotas: virtual.quotas, categories: virtual.categories, branches: Object.fromEntries(virtual.branches.map((b) => [b.code, b.seats])) },
    };
  }
  return null;
}

async function current(): Promise<VacancyData> {
  const file = shipped as unknown as VacancyData;
  try {
    const own = await newestPair();
    return own && (own.year > file.year || (own.year === file.year && own.on > file.on)) ? own : file;
  } catch (error) {
    logError(error, { route: "mccVacancy.read" });
    return file;
  }
}

export const getRoundVacancy = unstable_cache(current, ["mcc-round-vacancy-v1"], { revalidate: 3600, tags: ["mcc"] });

const sum = (d: Record<string, number>) => Object.values(d).reduce((a, b) => a + Number(b), 0);

/** The worker has counted a list (or could not): checked here once more, then shown. */
export async function onVacancyList(url: string): Promise<{ ok: boolean; shown: boolean; message: string }> {
  const [r] = rowsOf<{ status: string; round: string; kind: string; title: string; error: string | null; printed_total: number | null; summary: VacancyCount | string | null }>(
    await db.execute(sql`SELECT status, round, kind, title, error, printed_total, summary FROM mcc_vacancy_lists WHERE url = ${url}`),
  );
  if (!r) return { ok: false, shown: false, message: "no such list recorded" };
  const tell = async (text: string) => {
    if (await getIntegration("telegram.bot.chat_id").catch(() => null)) await tellOwner(text).catch(() => undefined);
  };
  if (r.status === "parse_failed") {
    await tell(`⚠️ MCC's ${r.round} ${r.kind} vacancy list could not be counted: ${r.error ?? "unread"}. The site keeps the list before it.\n${url}`);
    return { ok: false, shown: false, message: r.error ?? "unread" };
  }
  if (r.status === "live") return { ok: true, shown: false, message: "already live" };
  const c = r.status === "staged" && r.summary ? count(r.summary) : null;
  const total = Number(r.printed_total);
  const adds = !!c && total > 0 && c.branches.length > 20 && [c.total, sum(c.quotas), sum(c.states), sum(c.categories), c.branches.reduce((a, b) => a + b.seats, 0)].every((x) => x === total);
  if (!adds) {
    const why = "the counts do not add up to MCC's printed total";
    await db.execute(sql`UPDATE mcc_vacancy_lists SET status = 'parse_failed', error = ${why}, updated_at = now() WHERE url = ${url}`);
    await tell(`⚠️ MCC's ${r.round} ${r.kind} vacancy list was not loaded: ${why}.\n${url}`);
    return { ok: false, shown: false, message: why };
  }
  const before = await current();
  await db.execute(sql`UPDATE mcc_vacancy_lists SET status = 'live', error = NULL, updated_at = now() WHERE url = ${url}`);
  const now = await current();
  if (now.clear_url === before.clear_url && now.virtual_url === before.virtual_url)
    return { ok: true, shown: false, message: r.round === ROUND ? "counted; the page shows a pair at least as new" : `counted; the site shows ${ROUND}'s lists only` };

  const n = (v: number) => v.toLocaleString("en-IN");
  const words = `MCC's new ${now.round} vacancy lists: ${n(now.clear.total)} clear vacancies and ${n(now.virtual?.total ?? 0)} virtual vacancies.`;
  await addLatestLine(now.on, words, now.clear_url);
  for (const tag of ["mcc", "content"]) revalidateTag(tag);
  const { notifyChange, schedulePaths } = await import("@/lib/notifyChange");
  await notifyChange(["/neet-pg-cut-off-reduction", ...(await schedulePaths())], `MCC ${now.round} vacancy lists of ${now.on}`).catch(() => undefined);
  await tell(`🆕 ${words} The cut-off page's vacant seats now show them (before: ${n(before.clear.total)} clear, ${n(before.virtual?.total ?? 0)} virtual).\n${now.clear_url}`);
  return { ok: true, shown: true, message: words };
}

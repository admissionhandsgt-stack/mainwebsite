import { pageCopy } from "@/lib/pageCopy";
import { NEET_PG_QUALIFYING, type QualifyingNotice } from "@/lib/neetPgQualifying";

/**
 * NBEMS's qualifying cut offs, with this year's lowered table as the team typed it in the admin (Admin → Content →
 * Text & numbers → "NEET PG: lowered qualifying marks", owner 2026-12-02: the reduction is the season's business, and a
 * deploy must not stand between NBEMS's notice and the page). Server only.
 *
 * The typed table counts only when it is whole and plausible: three integer scores between −180 and the paper's
 * maximum, none above the result's own score for that row (a "lowered" mark above the original is a typo), a date, and a
 * link on an official address. Anything less and the code's list is returned unchanged. A lowered row already in the
 * code (lib/neetPgQualifying.ts) wins, unless the typed one is newer: NBEMS lowered NEET PG 2024's cut off twice, so a
 * second notice must also reach the page the hour it is typed.
 */
const OFFICIAL = /^https:\/\/([a-z0-9-]+\.)*(natboard\.edu\.in|nbe\.edu\.in|gov\.in|nic\.in)(\/|$)/i;

export interface TypedLowered {
  notice: QualifyingNotice;
  /** YYYY-MM-DD */
  on: string;
  title: string;
}

export async function getTypedLowered(): Promise<TypedLowered | null> {
  const result = NEET_PG_QUALIFYING.filter((x) => /result/i.test(x.label)).sort((a, b) => b.year - a.year)[0];
  if (!result) return null;
  const inCode = NEET_PG_QUALIFYING.find((x) => x.year === result.year && /lower/i.test(x.label));
  const c = await pageCopy("page.pg_qualifying_lowered").catch(() => null);
  if (!c) return null;
  const num = (v: string) => (/^[-−–]?\d{1,3}$/.test(v.trim()) ? Number(v.trim().replace(/[−–]/, "-")) : null);
  const scores = [num(c.gen), num(c.pwd), num(c.res)];
  const pcts = [c.gen_pct, c.pwd_pct, c.res_pct].map((p) => p.trim().slice(0, 12));
  const on = c.date.trim();
  const source = c.source.trim();
  const valid =
    scores.every((s, i) => s != null && s >= -180 && s <= result.outOf && s <= (result.rows[i]?.score ?? -Infinity)) &&
    pcts.every((p) => /\d/.test(p)) &&
    /^\d{4}-\d{2}-\d{2}$/.test(on) &&
    !Number.isNaN(Date.parse(`${on}T00:00:00Z`)) &&
    OFFICIAL.test(source);
  if (!valid) return null;
  if (inCode && !(inCode.on && on > inCode.on)) return null;
  const suffix = (p: string) => (/^\d+$/.test(p) ? `${p}${/1[123]$/.test(p) ? "th" : ({ "1": "st", "2": "nd", "3": "rd" } as Record<string, string>)[p.slice(-1)] ?? "th"}` : p);
  const date = new Date(`${on}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return {
    on,
    title: c.title.trim().slice(0, 200) || `Revised qualifying cut off of NEET-PG ${result.year}`,
    notice: {
      year: result.year,
      label: `NEET PG ${result.year} — lowered`,
      outOf: result.outOf,
      date,
      source,
      rows: result.rows.map((r, i) => ({ category: r.category, percentile: suffix(pcts[i]), score: scores[i]! })),
    },
  };
}

/** Every notice, newest first: this year's lowered table ahead of the year's result. One lowered table a year, the newest. */
export async function getQualifyingNotices(): Promise<QualifyingNotice[]> {
  const typed = await getTypedLowered();
  if (!typed) return NEET_PG_QUALIFYING;
  return [typed.notice, ...NEET_PG_QUALIFYING.filter((x) => !(x.year === typed.notice.year && /lower/i.test(x.label)))];
}

/** "NEET PG 2026": the qualifying marks in force (lowered if NBEMS lowered them) and the ones declared with the result. */
export async function getMarksInForce(year?: number): Promise<{ now: QualifyingNotice; result: QualifyingNotice; lowered: QualifyingNotice | null }> {
  const all = await getQualifyingNotices();
  const y = year && all.some((x) => x.year === year) ? year : Math.max(...all.map((x) => x.year));
  const result = all.find((x) => x.year === y && /result/i.test(x.label)) ?? all[0];
  const lowered = all.find((x) => x.year === y && /lower/i.test(x.label)) ?? null;
  return { now: lowered ?? result, result, lowered };
}

/**
 * The page's words once NBEMS has published lowered marks: every field with a `<field>_low` twin takes that twin's text.
 * The plain fields stay as they are for the next year's wait, so nothing has to be rewritten back.
 */
export function withLoweredCopy<T extends object>(copy: T, lowered: boolean): T {
  if (!lowered) return copy;
  const out = { ...copy } as Record<string, string>;
  for (const [k, v] of Object.entries(copy as Record<string, string>)) if (k.endsWith("_low") && v) out[k.slice(0, -4)] = v;
  return out as T;
}

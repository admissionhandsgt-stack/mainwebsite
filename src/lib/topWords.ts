/**
 * The figures of a "top colleges" page as words: the tokens its copy and FAQ take (lib/pageCopyDefaults.ts `page.top_*`).
 * Every name carries what put it there — "(NIRF #8)" or "(42 seats)". A missing figure stays undefined, so faqLines drops
 * the question. Server only.
 */
import { getCounsellingYear } from "@/lib/mccResults";
import type { NirfRow, TopPage, TopPlace, TopRow, TopStep, TopType } from "@/lib/topColleges";
import { lakh } from "@/components/top/TopTable";

const inr = (v: number) => v.toLocaleString("en-IN");
export const andList = (xs: string[]) => (xs.length < 2 ? xs[0] ?? "" : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** A heading ends in ":" before its accent words; its page's name does not. */
export const bare = (title: string) => title.replace(/\s*:\s*$/, "");

/** "2026-27": the counselling session the page is about. */
export async function topSession(): Promise<string> {
  const y = await getCounsellingYear().catch(() => 0);
  const year = y || new Date().getFullYear();
  return `${year}-${String((year + 1) % 100).padStart(2, "0")}`;
}

const mark = (c: { nirf: number | null }, seats: number | null) => (c.nirf ? ` (NIRF #${c.nirf})` : seats ? ` (${inr(seats)} seats)` : "");
export const say = (list: TopRow[], k: number, branch: boolean) => (list.length ? andList(list.slice(0, k).map((r) => r.short + mark(r, branch ? r.branchSeats : r.mdms || null))) : undefined);
export const sayPlace = (top: TopPlace["top"], k: number) => {
  const all = [...top.government, ...top.private, ...top.deemed].sort((a, b) => (a.nirf ?? 999) - (b.nirf ?? 999) || b.seats - a.seats);
  return all.length ? andList(all.slice(0, k).map((r) => r.short + mark(r, r.seats))) : undefined;
};
export const sayNirf = (rows: Pick<NirfRow, "short" | "rank">[], k: number) => (rows.length ? andList(rows.slice(0, k).map((r) => `${r.short} (NIRF #${r.rank})`)) : undefined);

const stepAt = (s: TopStep | undefined, withState: boolean) =>
  s && andList([...s.colleges.map((c) => (withState && !c.short.includes(c.state) ? `${c.short} (${c.state})` : c.short)), ...(s.more ? [`${s.more} more`] : [])]);

const NAME: Record<TopType, [string, string]> = { government: ["government", "government"], private: ["private", "private"], deemed: ["deemed", "deemed"] };

export function topTokens(p: TopPage, o: { nirf: { year: number; rows: NirfRow[] }; branch?: boolean; national: boolean }) {
  const b = !!o.branch;
  const of = (t: TopType) => p.groups.find((g) => g.type === t)?.rows ?? [];
  const l = p.leaders;
  const seats = l.seats[0];
  return {
    nirf_year: o.nirf.year,
    nirf_count: o.nirf.rows.length,
    nirf_top: say(p.ranked, 3, b),
    colleges: inr(p.colleges),
    govt: p.counts.government ? inr(p.counts.government) : undefined,
    private: p.counts.private ? inr(p.counts.private) : undefined,
    deemed: p.counts.deemed ? inr(p.counts.deemed) : undefined,
    split: andList((["government", "private", "deemed"] as TopType[]).filter((t) => p.counts[t]).map((t) => `${inr(p.counts[t])} ${NAME[t][0]}`)),
    seats: b ? inr(p.branchSeats) : undefined,
    mbbs_seats: p.mbbsSeats ? inr(p.mbbsSeats) : undefined,
    mdms_seats: p.mdmsSeats ? inr(p.mdmsSeats) : undefined,
    govt_top: say(of("government"), 3, b),
    private_top: say(of("private"), 3, b),
    deemed_top: say(of("deemed"), 3, b),
    largest: seats ? inr(seats.value) : undefined,
    largest_at: stepAt(seats, false),
    low_merit: l.lowMeritFee[0] && lakh(l.lowMeritFee[0].value),
    low_merit_at: stepAt(l.lowMeritFee[0], o.national),
    low_paid: l.lowPaidFee[0] && lakh(l.lowPaidFee[0].value),
    low_paid_at: stepAt(l.lowPaidFee[0], o.national),
    stipend: l.stipend[0] && `₹${inr(l.stipend[0].value)}${l.stipend[0].official ? "" : "*"}`,
    stipend_at: stepAt(l.stipend[0], false),
    oldest: l.oldest[0]?.value,
    oldest_at: stepAt(l.oldest[0], false),
  };
}

/**
 * MBBS fees by kind of seat, from the official 2026-27 rows (2026-12-30).
 *
 * Until these rows the only MBBS fees held were a listing's, which names no quota — so no page could say what a management
 * or an NRI seat costs. Now each row names its seat. Everything here is one figure per college per kind of seat, a year's
 * fee only (a whole-course, per-semester or period-not-stated figure is never read as a year's), and a dollar fee counts at
 * the rate the fee tables use. A college's own figures are on its page (MbbsFees); this file is for the figures over many.
 */
import { unstable_cache } from "next/cache";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { exactFeeFor } from "@/lib/chance";
import { logError } from "@/lib/logger";

/** state = the state-quota, merit or only seat; management = management, institutional or a deemed university's paid seat. */
export type MbbsSeat = "state" | "management" | "nri";
export type MbbsOwner = "government" | "private" | "deemed";

export interface MbbsFeeSpread {
  colleges: number;
  p10Fee: number | null;
  medianFee: number | null;
  p90Fee: number | null;
}
export interface MbbsFeeGroup {
  label: string;
  colleges: number;
  lo: number;
  hi: number;
  median: number;
}
export interface MbbsFees {
  /** "2026-27" */
  session: string;
  by: Record<MbbsOwner, Partial<Record<MbbsSeat, MbbsFeeSpread>>>;
  all: Partial<Record<MbbsSeat, MbbsFeeSpread>>;
  /** State by state, most colleges first; the deemed universities, whose seats MCC allots, are one group of their own. */
  groups: Record<MbbsSeat, MbbsFeeGroup[]>;
  /** The NRI fee as each college's notice gives it, by slug: "₹25,00,000 /yr", "US$ 1,10,000 for the whole course". */
  nriOf: Record<string, string>;
  /** A year's fee per kind of seat, by slug: the college's lowest official figure for it. */
  of: Record<string, Partial<Record<MbbsSeat, number>>>;
}

const at = (sorted: number[], q: number) => {
  if (!sorted.length) return null;
  const x = (sorted.length - 1) * q;
  const lo = sorted[Math.floor(x)];
  return lo + (sorted[Math.ceil(x)] - lo) * (x - Math.floor(x));
};
const spread = (xs: number[]): MbbsFeeSpread => {
  const s = [...xs].sort((a, b) => a - b);
  return { colleges: s.length, p10Fee: at(s, 0.1), medianFee: at(s, 0.5), p90Fee: at(s, 0.9) };
};

const SEATS: MbbsSeat[] = ["state", "management", "nri"];
const OWNERS: MbbsOwner[] = ["government", "private", "deemed"];

async function load(): Promise<MbbsFees | null> {
  try {
    const rows = (await db.execute(sql`
      WITH deemed AS (
        SELECT DISTINCT so.institute_id FROM seat_options so JOIN counsellings cn ON cn.id = so.counselling_id WHERE cn.name = 'Deemed UG'),
      gov AS (
        SELECT m.institute_id, bool_or(nc.management_type = 'Government') AS gov
          FROM nmc_institutes m JOIN nmc_courses nc ON nc.college_code = m.college_code AND nc.course_type = 'M.B.B.S.' GROUP BY 1)
      SELECT i.slug, COALESCE(st.name, 'Other') AS state, f.year,
             CASE WHEN d.institute_id IS NOT NULL OR i.ownership = 'deemed' THEN 'deemed'
                  WHEN g.gov OR (g.gov IS NULL AND i.ownership = 'government') THEN 'government' ELSE 'private' END AS own,
             CASE WHEN q.label ILIKE 'NRI%' THEN 'nri'
                  -- A government college's institutional seats are ESIC's, kept for wards of insured persons at ₹24,000.
                  WHEN q.label ILIKE 'Institutional%' AND (g.gov OR (g.gov IS NULL AND i.ownership = 'government')) THEN 'state'
                  WHEN q.label ~* '^(Management|Institutional|Deemed)' THEN 'management' ELSE 'state' END AS seat,
             f.fee_inr, f.fee_usd, f.fee_currency, f.fee_periodicity AS period
        FROM fees f
        JOIN institutes i ON i.id = f.institute_id
        JOIN courses c ON c.id = f.course_id AND c.name = 'MBBS'
        JOIN quotas q ON q.id = f.quota_id
        LEFT JOIN states st ON st.id = i.state_id
        LEFT JOIN deemed d ON d.institute_id = i.id
        LEFT JOIN gov g ON g.institute_id = i.id
       WHERE f.level = 'ug' AND f.fee_source IS NOT NULL AND f.fee_inr > 0
       ORDER BY f.fee_inr
    `)) as unknown as {
      slug: string; state: string; year: number; own: MbbsOwner; seat: MbbsSeat;
      fee_inr: number; fee_usd: number | null; fee_currency: string | null; period: string | null;
    }[];
    if (!rows.length) return null;

    // A college's lowest figure for the kind of seat: its other rows of that kind are a bond, an income slab or a second notice.
    const one = new Map<string, { state: string; own: MbbsOwner; seat: MbbsSeat; fee: number }>();
    const nriOf: Record<string, string> = {};
    let year = 0;
    for (const r of rows) {
      year = Math.max(year, Number(r.year) || 0);
      if (r.seat === "nri" && !nriOf[r.slug]) {
        const t = exactFeeFor(Number(r.fee_inr), r.period, r.fee_usd == null ? null : Number(r.fee_usd), r.fee_currency);
        if (t) nriOf[r.slug] = t;
      }
      if (r.period !== "per year" && r.period !== "first year") continue;
      const k = `${r.slug}|${r.seat}`;
      if (!one.has(k)) one.set(k, { state: r.state, own: r.own, seat: r.seat, fee: Number(r.fee_inr) });
    }
    const list = [...one.values()];
    const of: MbbsFees["of"] = {};
    for (const [k, x] of one) (of[k.slice(0, k.lastIndexOf("|"))] ??= {})[x.seat] = x.fee;
    const by = Object.fromEntries(OWNERS.map((o) => [o, {}])) as MbbsFees["by"];
    const all: MbbsFees["all"] = {};
    const groups = { state: [], management: [], nri: [] } as MbbsFees["groups"];
    for (const seat of SEATS) {
      const mine = list.filter((x) => x.seat === seat);
      if (mine.length) all[seat] = spread(mine.map((x) => x.fee));
      for (const o of OWNERS) {
        const xs = mine.filter((x) => x.own === o).map((x) => x.fee);
        if (xs.length) by[o][seat] = spread(xs);
      }
      const g = new Map<string, number[]>();
      for (const x of mine) {
        const label = x.own === "deemed" ? "Deemed universities" : x.state;
        g.set(label, [...(g.get(label) ?? []), x.fee]);
      }
      groups[seat] = [...g.entries()]
        .map(([label, xs]) => ({ label, colleges: xs.length, lo: Math.min(...xs), hi: Math.max(...xs), median: spread(xs).medianFee! }))
        .sort((a, b) => b.colleges - a.colleges || a.label.localeCompare(b.label));
    }
    return { session: `${year}-${String((year + 1) % 100).padStart(2, "0")}`, by, all, groups, nriOf, of };
  } catch (error) {
    logError(error, { route: "mbbsFees" });
    return null;
  }
}

export const getMbbsFees = unstable_cache(load, ["mbbs-fees-v2"], { revalidate: 86400, tags: ["seat-data", "nmc"] });

/**
 * Who got a seat after the last NEET PG cut off reduction (2026-12-02, owner: "cut off reduction … sabse hot selling item
 * hai … non eligible whi becomes eligible in last … badhiya sa content"). Every figure is counted from MCC's own result
 * PDFs (`mcc_allotments`) and the states' results (`closing_ranks`, AIR since migration 0045), against NBEMS's own score
 * → rank list (`score_ranks`) and the cut offs in lib/neetPgQualifying.ts. No college is named with a rank: counts by
 * branch, seat type, category and state, and a branch's last rank only over 3+ colleges (the chance-view rule).
 *
 * "Eligible only after the reduction": a candidate whose AIR is beyond the last rank that held the lowest original cut off
 * of any category (2025: 235/800 for SC/ST/OBC → AIR 1,38,678) could not have taken part before the notice, whatever the
 * category. General/EWS candidates between their own cut off and that one (276 → 235) were newly eligible too and are
 * counted apart (`genBand`), so the main count is a floor, never an overstatement.
 */
import { unstable_cache } from "next/cache";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { NEET_PG_QUALIFYING } from "@/lib/neetPgQualifying";
import { branchSlug } from "@/lib/branchSlug";
import { branchKind, type BranchKind } from "@/lib/branchKinds";

export type AfterBranch = { name: string; slug: string; kind: BranchKind; seats: number; colleges: number; deepest: number | null };
export type AfterReduction = {
  year: number;
  /** The lowest original cut off of any category, and the last AIR that held it. */
  floorScore: number;
  floorRank: number;
  outOf: number;
  /** The widest rank admitted in the rounds before the notice (2025: rounds 1–2). */
  beforeMax: number | null;
  rounds: { round: string; seats: number; colleges: number }[];
  seats: number;
  colleges: number;
  /** General/EWS (and their PwBD) candidates between their own cut off and the floor. */
  genBand: number;
  clinical: number;
  government: number;
  deemed: number;
  families: { label: string; seats: number }[];
  categories: { label: string; seats: number }[];
  states: { state: string; seats: number }[];
  branches: AfterBranch[];
  /** State counsellings' rounds after round 2: seat options whose last admitted AIR was beyond the floor. */
  stateLater: { state: string; options: number; colleges: number }[];
  stateLaterTotal: number;
};

const rows = <T,>(r: unknown) => r as unknown as T[];
const KIND_ORDER: Record<BranchKind, number> = { clinical: 0, para: 1, pre: 2 };

function family(quota: string): string {
  if (/^all india/i.test(quota)) return "All India Quota (government colleges)";
  if (/self-?financed|paid/i.test(quota)) return "Deemed universities' paid seats";
  if (/non-?resident|nri/i.test(quota)) return "NRI seats";
  if (/dnb/i.test(quota)) return "DNB seats";
  if (/minority/i.test(quota)) return "Minority quotas (deemed)";
  if (/armed forces|afms/i.test(quota)) return "Armed Forces Medical Services";
  if (/university|ip university|bhu|amu|jamia/i.test(quota)) return "Central universities' quotas";
  return "Other";
}

function category(c: string): string {
  if (/pwd|yes$/i.test(c)) return "PwBD (any category)";
  if (/^ews/i.test(c)) return "EWS";
  if (/^obc/i.test(c)) return "OBC";
  if (/^sc/i.test(c)) return "SC";
  if (/^st/i.test(c)) return "ST";
  return "General";
}

async function load(year: number): Promise<AfterReduction | null> {
  const result = NEET_PG_QUALIFYING.find((x) => x.year === year && /result/i.test(x.label));
  const lowered = NEET_PG_QUALIFYING.find((x) => x.year === year && /lower/i.test(x.label));
  if (!result || !lowered) return null;
  const scores = result.rows.map((r) => r.score);
  const genScore = result.rows[0].score;
  const pwdScore = result.rows[1]?.score ?? genScore;
  const floorScore = Math.min(...scores);
  const ranks = rows<{ score: number; rank_max: number }>(
    await db.execute(sql`SELECT score, rank_max FROM score_ranks WHERE exam = 'pg' AND year = ${year} AND score IN (${genScore}, ${pwdScore}, ${floorScore})`),
  );
  const at = (s: number) => ranks.find((r) => Number(r.score) === s)?.rank_max ?? null;
  const floorRank = at(floorScore);
  if (!floorRank) return null;
  const genRank = at(genScore) ?? floorRank;
  const pwdRank = at(pwdScore) ?? floorRank;
  const AFTER = sql`a.year = ${year} AND a.round !~* '^round [12]$' AND a.status NOT ILIKE 'retained%'`;

  const [list, before, gen, laterRaw] = await Promise.all([
    db.execute(sql`
      SELECT a.round, a.quota, a.candidate_category, a.state, a.institute_id, a.course_id, a.rank, c.name AS course, i.ownership::text AS ownership
        FROM mcc_allotments a
        LEFT JOIN courses c ON c.id = a.course_id
        LEFT JOIN institutes i ON i.id = a.institute_id
       WHERE ${AFTER} AND a.rank > ${floorRank}`),
    db.execute(sql`SELECT max(rank) AS m FROM mcc_allotments WHERE year = ${year} AND round ~* '^round [12]$'`),
    db.execute(sql`
      SELECT count(*)::int AS n FROM mcc_allotments a
       WHERE ${AFTER} AND a.rank <= ${floorRank}
         AND ((a.candidate_category ~* '^(general|ews)$' AND a.rank > ${genRank})
           OR (a.candidate_category ~* '^(gnyes|general pwd|ews pwd)$' AND a.rank > ${pwdRank}))`),
    db.execute(sql`
      SELECT s.name AS state, count(*)::int AS options, count(DISTINCT cr.institute_id)::int AS colleges
        FROM closing_ranks cr
        JOIN institutes i ON i.id = cr.institute_id
        JOIN states s ON s.id = i.state_id
       WHERE cr.level = 'pg' AND cr.year = ${year} AND cr.rank_basis = 'State/Counselling rank'
         AND cr.closing_rank > ${floorRank} AND cr.round_label !~ '^R[0-2](\\.|$)'
       GROUP BY 1 ORDER BY 2 DESC`),
  ]);
  const seats = rows<{ round: string; quota: string; candidate_category: string; state: string | null; institute_id: number | null; course_id: number | null; rank: number; course: string | null; ownership: string | null }>(list);
  if (!seats.length) return null;

  const count = <K,>(key: (s: (typeof seats)[number]) => K) => {
    const m = new Map<K, number>();
    for (const s of seats) m.set(key(s), (m.get(key(s)) ?? 0) + 1);
    return m;
  };
  const sorted = (m: Map<string, number>) => [...m].map(([label, n]) => ({ label, seats: n })).sort((a, b) => b.seats - a.seats);

  const byRound = new Map<string, { seats: number; colleges: Set<number> }>();
  for (const s of seats) {
    const x = byRound.get(s.round) ?? { seats: 0, colleges: new Set<number>() };
    x.seats++;
    if (s.institute_id) x.colleges.add(s.institute_id);
    byRound.set(s.round, x);
  }

  const byCourse = new Map<string, { seats: number; colleges: Set<number>; deepest: number }>();
  for (const s of seats) {
    if (!s.course) continue;
    const x = byCourse.get(s.course) ?? { seats: 0, colleges: new Set<number>(), deepest: 0 };
    x.seats++;
    if (s.institute_id) x.colleges.add(s.institute_id);
    x.deepest = Math.max(x.deepest, s.rank);
    byCourse.set(s.course, x);
  }
  const branches: AfterBranch[] = [...byCourse]
    .map(([name, x]) => ({ name, slug: branchSlug(name), kind: branchKind(name), seats: x.seats, colleges: x.colleges.size, deepest: x.colleges.size >= 3 ? x.deepest : null }))
    // Clinical first (what a newly eligible candidate asks about), then para- and pre-clinical; most seats first in each.
    .sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || b.seats - a.seats);

  const states = [...count((s) => (s.state ?? "").trim())].filter(([k]) => k).map(([state, n]) => ({ state, seats: n })).sort((a, b) => b.seats - a.seats);
  const later = lateRows(laterRaw);
  const own = count((s) => s.ownership ?? "");

  return {
    year,
    floorScore,
    floorRank,
    outOf: result.outOf,
    beforeMax: Number(rows<{ m: number | null }>(before)[0]?.m) || null,
    rounds: [...byRound].map(([round, x]) => ({ round, seats: x.seats, colleges: x.colleges.size })),
    seats: seats.length,
    colleges: new Set(seats.map((s) => s.institute_id).filter(Boolean)).size,
    genBand: rows<{ n: number }>(gen)[0]?.n ?? 0,
    clinical: branches.filter((b) => b.kind === "clinical").reduce((n, b) => n + b.seats, 0),
    government: own.get("government") ?? 0,
    deemed: own.get("deemed") ?? 0,
    families: sorted(count((s) => family(s.quota))).filter((f) => f.label !== "Other" || f.seats > 0),
    categories: sorted(count((s) => category(s.candidate_category ?? ""))),
    states,
    branches,
    stateLater: later,
    stateLaterTotal: later.reduce((n, x) => n + x.options, 0),
  };
}

/** The states' later-round rows, counts as numbers. */
const lateRows = (r: unknown) =>
  rows<{ state: string; options: number | string; colleges: number | string }>(r).map((x) => ({ state: x.state, options: Number(x.options), colleges: Number(x.colleges) }));

/** The last year NBEMS lowered the cut off for, as typed in lib/neetPgQualifying.ts. Cached a day; tags follow the data. */
export const getAfterReduction = unstable_cache(
  async (year: number) => load(year).catch(() => null),
  ["cut-reduction-after-v2"],
  { revalidate: 86400, tags: ["mcc", "seat-data"] },
);

/**
 * `/md-ms-india/states/[slug]` — "PG seats in Karnataka", "NEET PG cutoff Tamil
 * Nadu", "UP NEET PG". One page per state from the counselling data.
 *
 * What a state page states, and what it deliberately does not:
 *  - Per quota, for the general category, a closing-rank range and a fee range
 *    in **separate columns** — each a min/max over different colleges, so they
 *    are never joined into one sentence (the 2026-09-25 rule in CLAUDE.md).
 *  - No seat rows: which college closed where stays on the college's own page,
 *    behind the gate.
 *  - A year's figures come from `closing_ranks` for that year (see
 *    cutoffHubQueries.ts for why not `seat_options`).
 */
import { unstable_cache } from "next/cache";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { branchSlug } from "@/lib/branchSlug";
import { groupRank, isMeritQuota } from "@/lib/chance";
import { getThinDnbSlugs } from "@/lib/thinPages";

const rows = <T,>(r: unknown) => r as unknown as T[];

/**
 * The open / general-merit category, as each counselling writes it. Most say
 * GEN; Karnataka says GM, J&K OM, Tamil Nadu "OC Open", Kerala SM, Gujarat
 * GQ-OP / UQ-OP / IQ-OP, Goa "Group 1 - GEN". Management and NRI seats are
 * unreserved by nature and some boards code the quota as the category (MNG,
 * NRI, MQ-MQ, NQ-NRI). Read off the data on 2026-10-08 — a state that reports
 * nothing here is one whose open code is missing from this list, not one with
 * no seats.
 */
export const OPEN_CATEGORY_CODES = [
  "GEN", "UR", "OPEN", "GM", "OM", "OC Open", "SM", "GQ-OP", "UQ-OP", "IQ-OP", "Group 1 - GEN",
  "North East Open Quota", "CMC-General Merit", "OPN", "MNG", "NRI", "MQ-MQ", "NQ-NRI",
];
const openCodes = sql.join(OPEN_CATEGORY_CODES.map((c) => sql`${c}`), sql`, `);
const num = (v: unknown) => (v == null ? null : Number(v));

export interface PgState {
  name: string;
  slug: string;
  /** Every listing: MD/MS colleges and DNB hospitals together (a hospital with both is two). */
  colleges: number;
  /** Listings with MD/MS (or a college's own diploma) seats — the medical colleges. */
  mdms: number;
  /** Listings with National Board seats only — DNB hospitals. */
  dnb: number;
}

/** A course a DNB-only hospital can have (lib/collegeName.ts isDnbOnly, in SQL). */
const NB_COURSE = sql`'^(DNB|DrNB|FNB|Diploma|PG Diploma)'`;

export const getPgStates = unstable_cache(
  async (): Promise<PgState[]> =>
    rows<Record<string, unknown>>(
      await db.execute(sql`
        WITH k AS (
          SELECT i.id, i.state_id, bool_or(co.name !~* ${NB_COURSE}) AS mdms
            FROM institutes i
            JOIN seat_options so ON so.institute_id = i.id
            JOIN courses co ON co.id = so.course_id
           WHERE i.level = 'pg' AND i.is_active = true
           GROUP BY i.id, i.state_id)
        SELECT st.name, st.slug, COUNT(*)::int AS colleges,
               COUNT(*) FILTER (WHERE k.mdms)::int AS mdms,
               COUNT(*) FILTER (WHERE NOT k.mdms)::int AS dnb
          FROM k JOIN states st ON st.id = k.state_id
         GROUP BY st.name, st.slug
         ORDER BY mdms DESC, colleges DESC, st.name
      `),
    ).map((x) => ({
      name: String(x.name),
      slug: String(x.slug),
      colleges: Number(x.colleges),
      mdms: Number(x.mdms),
      dnb: Number(x.dnb),
    })),
  ["pg-states-v2"],
  { revalidate: 86400, tags: ["seat-data"] },
);

export interface QuotaRange {
  quota: string;
  counselling: string;
  colleges: number;
  bestR1: number | null;
  widest: number | null;
  /** True while the figure is the state's own merit number, not an AIR (migration 0045 turns these into AIRs). */
  stateRank: boolean;
  feeFrom: number | null;
  feeTo: number | null;
}

export interface PgStatePage {
  name: string;
  slug: string;
  year: number | null;
  colleges: { name: string; slug: string; ownership: string; dnb: boolean }[];
  /**
   * Colleges and hospitals MCC lists in its seat matrix for the running year that have no earlier results in our data
   * (first PG seats this year), thin single-course DNB entries left out. Listed apart, so the counts above stay our
   * results' own (2026-12-10: three such college pages were linked from no page at all).
   */
  newColleges: { name: string; slug: string; ownership: string; dnb: boolean; year: number }[];
  /** Ownership of the MD/MS colleges (DNB hospitals are counted in `dnbCount`, not here). */
  ownership: Record<string, number>;
  mdmsCount: number;
  dnbCount: number;
  /** Every PG course offered in the state; `branches` holds the 24 most offered. */
  branchCount: number;
  counsellings: { name: string; colleges: number }[];
  quotas: QuotaRange[];
  branches: { name: string; slug: string; colleges: number; seats: number }[];
  /**
   * "neet pg cut off branch wise <state>": the state's main merit quota (its own counselling, not MCC, management,
   * NRI or in-service), general category, `year`: per branch the last rank admitted across every round — only where
   * three or more colleges admitted (`groupRank`), never one college's cut. AIR (migration 0045).
   */
  branchCut: { quota: string; rows: { name: string; slug: string; colleges: number; last: number }[] } | null;
}

export const getPgStatePage = unstable_cache(
  async (slug: string): Promise<PgStatePage | null> => {
    const st = rows<Record<string, unknown>>(await db.execute(sql`SELECT id, name, slug FROM states WHERE slug = ${slug} LIMIT 1`))[0];
    if (!st) return null;
    const stateId = Number(st.id);

    const [colleges, fresh, thin, year] = await Promise.all([
      db.execute(sql`
        SELECT i.name, i.slug, i.ownership::text AS ownership,
               NOT bool_or(co.name !~* ${NB_COURSE}) AS dnb
          FROM institutes i
          JOIN seat_options so ON so.institute_id = i.id
          JOIN courses co ON co.id = so.course_id
         WHERE i.level = 'pg' AND i.is_active = true AND i.state_id = ${stateId}
         GROUP BY i.id, i.name, i.slug, i.ownership
         ORDER BY CASE i.ownership WHEN 'government' THEN 0 WHEN 'deemed' THEN 1 WHEN 'private' THEN 2 ELSE 3 END, i.name
      `),
      db.execute(sql`
        SELECT i.name, i.slug, i.ownership::text AS ownership, bool_and(m.seat_matrix = 'DNB') AS dnb, MAX(m.year)::int AS year
          FROM institutes i
          JOIN mcc_seat_matrix m ON m.institute_id = i.id
         WHERE i.level = 'pg' AND i.is_active = true AND i.state_id = ${stateId} AND i.slug IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM seat_options so WHERE so.institute_id = i.id)
         GROUP BY i.id, i.name, i.slug, i.ownership
         ORDER BY bool_and(m.seat_matrix = 'DNB'), i.name
      `),
      getThinDnbSlugs().catch((): string[] => []),
      db.execute(sql`
        SELECT MAX(cr.year)::int AS y FROM closing_ranks cr JOIN institutes i ON i.id = cr.institute_id
         WHERE cr.level = 'pg' AND i.state_id = ${stateId} AND cr.round_label = 'R3'
      `),
    ]);
    const list = rows<Record<string, unknown>>(colleges).map((x) => ({
      name: String(x.name),
      slug: String(x.slug),
      ownership: String(x.ownership),
      dnb: Boolean(x.dnb),
    }));
    if (!list.length) return null;
    const thinSet = new Set(thin);
    const newColleges = rows<Record<string, unknown>>(fresh)
      .filter((x) => !thinSet.has(String(x.slug)))
      .map((x) => ({ name: String(x.name), slug: String(x.slug), ownership: String(x.ownership), dnb: Boolean(x.dnb), year: Number(x.year) }));
    const y = num(rows<Record<string, unknown>>(year)[0]?.y);

    const [counsellings, quotas, branches] = await Promise.all([
      db.execute(sql`
        SELECT c.name, COUNT(DISTINCT so.institute_id)::int AS colleges
          FROM seat_options so
          JOIN institutes i ON i.id = so.institute_id
          JOIN counsellings c ON c.id = so.counselling_id
         WHERE so.level = 'pg' AND i.state_id = ${stateId}
         GROUP BY c.name ORDER BY colleges DESC
      `),
      y == null
        ? Promise.resolve([])
        : db.execute(sql`
            -- By quota alone: Karnataka's private seats are filed under both KEA
            -- and "Open States", the same rows twice.
            SELECT q.label AS quota, MIN(c.name) AS counselling,
                   COUNT(DISTINCT cr.institute_id)::int AS colleges,
                   MIN(cr.closing_rank) FILTER (WHERE cr.round_label = 'R1')::int AS best_r1,
                   MAX(cr.closing_rank)::int AS widest,
                   MIN(NULLIF(cr.fee_inr, 0)) AS fee_from,
                   MAX(NULLIF(cr.fee_inr, 0)) AS fee_to,
                   bool_or(cr.rank_basis = 'State/Counselling rank' AND cr.closing_rank = cr.counselling_rank) AS state_rank
              FROM closing_ranks cr
              JOIN institutes i ON i.id = cr.institute_id
              JOIN counsellings c ON c.id = cr.counselling_id
              JOIN categories cat ON cat.id = cr.category_id
              LEFT JOIN quotas q ON q.id = cr.quota_id
             WHERE cr.level = 'pg' AND i.state_id = ${stateId} AND cr.year = ${y}
               AND cat.code IN (${openCodes}) AND cr.closing_rank > 0
             GROUP BY q.label
             ORDER BY COUNT(DISTINCT cr.institute_id) DESC
             LIMIT 12
          `),
      db.execute(sql`
        SELECT co.name, COUNT(DISTINCT so.institute_id)::int AS colleges, COUNT(*)::int AS seats,
               COUNT(*) OVER ()::int AS total
          FROM seat_options so
          JOIN institutes i ON i.id = so.institute_id
          JOIN courses co ON co.id = so.course_id
         WHERE so.level = 'pg' AND i.state_id = ${stateId}
         GROUP BY co.name ORDER BY colleges DESC, co.name LIMIT 24
      `),
    ]);

    const ownership: Record<string, number> = {};
    for (const c of list) if (!c.dnb) ownership[c.ownership] = (ownership[c.ownership] ?? 0) + 1;
    const branchRows = rows<Record<string, unknown>>(branches);

    // The state's own main merit quota: the one most colleges fill, from its own counselling.
    const quotaRows = rows<Record<string, unknown>>(quotas);
    const isMain = (q: Record<string, unknown>) =>
      q.quota != null &&
      !/^(all india|open states|dnb sponsored)/i.test(String(q.counselling)) &&
      isMeritQuota(String(q.quota)) &&
      !/in-?serv|service|sponsor|\bAIQ\b|all india/i.test(String(q.quota)) &&
      Number(q.colleges) >= 3;
    // An MD/MS quota before a DNB or diploma one: Bihar lists more DNB hospitals than medical colleges, and its "main
    // merit quota" read "Bihar DNB Seats" (2026-11-24).
    const main = quotaRows.find((q) => isMain(q) && !/\bDNB\b|diploma/i.test(String(q.quota))) ?? quotaRows.find(isMain);
    let branchCut: PgStatePage["branchCut"] = null;
    if (main && y != null) {
      const cut = rows<Record<string, unknown>>(
        await db.execute(sql`
          SELECT co.name, COUNT(DISTINCT cr.institute_id)::int AS colleges, MAX(cr.closing_rank)::int AS last
            FROM closing_ranks cr
            JOIN institutes i ON i.id = cr.institute_id
            JOIN courses co ON co.id = cr.course_id
            JOIN categories cat ON cat.id = cr.category_id
            JOIN quotas q ON q.id = cr.quota_id
           WHERE cr.level = 'pg' AND i.state_id = ${stateId} AND cr.year = ${y}
             AND q.label = ${String(main.quota)} AND cat.code IN (${openCodes}) AND cr.closing_rank > 0
           GROUP BY co.name
          HAVING COUNT(DISTINCT cr.institute_id) >= 3
           ORDER BY MAX(cr.closing_rank)
        `),
      );
      const rowsCut = cut
        .map((x) => ({ name: String(x.name), slug: branchSlug(String(x.name)), colleges: Number(x.colleges), last: groupRank(num(x.last), Number(x.colleges)) }))
        .filter((x): x is { name: string; slug: string; colleges: number; last: number } => x.last != null);
      if (rowsCut.length) branchCut = { quota: String(main.quota), rows: rowsCut };
    }

    return {
      name: String(st.name),
      slug: String(st.slug),
      year: y,
      colleges: list,
      newColleges,
      ownership,
      mdmsCount: list.filter((c) => !c.dnb).length,
      dnbCount: list.filter((c) => c.dnb).length,
      branchCount: Number(branchRows[0]?.total ?? branchRows.length),
      counsellings: rows<Record<string, unknown>>(counsellings).map((x) => ({ name: String(x.name), colleges: Number(x.colleges) })),
      quotas: rows<Record<string, unknown>>(quotas).map((x) => ({
        quota: String(x.quota ?? "—"),
        counselling: String(x.counselling),
        colleges: Number(x.colleges),
        bestR1: groupRank(num(x.best_r1), Number(x.colleges)),
        widest: groupRank(num(x.widest), Number(x.colleges)),
        stateRank: Boolean(x.state_rank),
        feeFrom: x.fee_from == null ? null : Math.round(Number(x.fee_from)),
        feeTo: x.fee_to == null ? null : Math.round(Number(x.fee_to)),
      })),
      branches: rows<Record<string, unknown>>(branches).map((x) => ({
        name: String(x.name),
        slug: branchSlug(String(x.name)),
        colleges: Number(x.colleges),
        seats: Number(x.seats),
      })),
      branchCut,
    };
  },
  ["pg-state-page-v8"],
  { revalidate: 86400, tags: ["seat-data"] },
);

/**
 * One monthly PG stipend per MD/MS college, by the best source we hold — the one place every median, table and list on the
 * site reads (2026-12-30, owner: "median fees and stipend info … needs to be more accurate").
 *
 * Until then five queries each took the counselling listing's figure and, where a college had several, its highest. On the
 * 185 colleges whose own document we also hold, the listing was more than 5% off at 34 (S Nijalingappa ₹10,000 against the
 * college's own ₹56,250), and one of the five counted the National Board's DNB rate as an MD/MS stipend.
 *
 * The order, the same as a college page's own box (lib/collegeSnippet.ts preferOfficialStipend):
 *  1. official — the college's own document (lib/officialStipend.ts), its year-1 figure. A college whose document prints
 *     one figure with no year, or says it pays none, has no first-year figure here at all;
 *  2. state — a state government college without a document of its own takes the state's order, never where that order is
 *     basic pay only (UP, Haryana, Rajasthan: DA comes on top) or a formula, never a central institution, and never where
 *     the listing shows the institute on another scale altogether (a cancer institute on central pay);
 *  3. reported — two or more independent reports agree (lib/collegeResearch.ts);
 *  4. listed — the counselling listing: the figure most of the college's MD/MS seats carry, not the highest.
 * DNB / NBEMS rows never count: that is the National Board's rate. Server only.
 */
import { unstable_cache } from "next/cache";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { getOfficialStipend } from "@/lib/officialStipend";
import { getReportedStipends } from "@/lib/collegeResearch";
import { isCentralInstitution } from "@/lib/officialBond";

export type StipendSource = "official" | "state" | "reported" | "listed";
export type Years = [number | null, number | null, number | null];

export interface ResolvedStipend {
  id: number;
  slug: string;
  name: string;
  state: string | null;
  ownership: string;
  y1: number;
  y2: number | null;
  y3: number | null;
  source: StipendSource;
}

/** Where a college's figure comes from, under its name in a table. */
export const SOURCE_WORDS: Record<StipendSource, string> = {
  official: "from the college's own document",
  state: "the state's rate for government colleges",
  reported: "as reported by more than one source",
  listed: "as listed for the counselling",
};

/** How far the listing may sit from the state's order for the college to be on the state's scale. */
const SAME_SCALE = 0.25;

const num = (v: unknown) => (v == null || !(Number(v) > 0) ? null : Math.round(Number(v)));

interface Base {
  id: number;
  slug: string;
  name: string;
  state: string | null;
  ownership: string;
  listed: Years;
}

/** Which figure a college shows, from what is held on it. Pure, so the order can be tested. */
export function resolveStipend(
  c: Pick<Base, "name" | "ownership" | "listed">,
  held: {
    /** The college's own row: null when none is held or its document is not read. */
    own: { y: Years; none: boolean; undated: boolean } | null;
    /** The state's order for government colleges, when it prints the whole monthly pay. */
    state: Years | null;
    reported: Years | null;
  },
): { y: Years; source: StipendSource } | null {
  if (held.own) {
    if (held.own.y[0]) return { y: held.own.y, source: "official" };
    if (held.own.none || held.own.undated) return null;
  }
  const listed = c.listed[0];
  if (held.state?.[0] && c.ownership === "government" && !isCentralInstitution(c.name)) {
    if (!listed || Math.abs(listed - held.state[0]) <= SAME_SCALE * held.state[0]) return { y: held.state, source: "state" };
  }
  if (held.reported?.[0]) return { y: held.reported, source: "reported" };
  return listed ? { y: c.listed, source: "listed" } : null;
}

export const getCollegeStipends = unstable_cache(
  async (): Promise<ResolvedStipend[]> => {
    const [base, off, rep] = await Promise.all([
      db.execute(sql`
        WITH r AS (
          SELECT f.institute_id, f.stipend_y1_inr AS y1, f.stipend_y2_inr AS y2, f.stipend_y3_inr AS y3, f.stipend_periodicity AS p
            FROM fees f JOIN courses c ON c.id = f.course_id
           WHERE f.level = 'pg' AND c.name !~* '^(dnb|drnb|fnb)' AND c.name NOT ILIKE '%-NBE' AND c.name NOT ILIKE 'Diploma (NBE)%'),
        monthly AS (SELECT * FROM r WHERE y1 > 0 AND p = 'per_month'),
        top AS (SELECT institute_id, mode() WITHIN GROUP (ORDER BY y1) AS y1 FROM monthly GROUP BY 1),
        listed AS (
          SELECT t.institute_id, t.y1, mode() WITHIN GROUP (ORDER BY NULLIF(m.y2, 0)) AS y2, mode() WITHIN GROUP (ORDER BY NULLIF(m.y3, 0)) AS y3
            FROM top t JOIN monthly m ON m.institute_id = t.institute_id AND m.y1 = t.y1 GROUP BY 1, 2)
        SELECT i.id, i.slug, i.name, st.name AS state, i.ownership::text AS ownership, l.y1, l.y2, l.y3
          FROM institutes i
          LEFT JOIN states st ON st.id = i.state_id
          LEFT JOIN listed l ON l.institute_id = i.id
         WHERE i.level = 'pg' AND i.is_active AND i.slug IS NOT NULL
           AND EXISTS (SELECT 1 FROM r WHERE r.institute_id = i.id)`),
      getOfficialStipend().catch(() => null),
      getReportedStipends().catch(() => null),
    ]);
    const own = new Map((off?.colleges ?? []).filter((c) => c.instituteId != null).map((c) => [c.instituteId!, c]));
    const orders = new Map((off?.states ?? []).filter((s) => s.govt.kind === "figures" || s.govt.kind === "disclosure").map((s) => [s.state, s.govt.y]));
    const out: ResolvedStipend[] = [];
    for (const r of base as unknown as Record<string, unknown>[]) {
      const c: Base = {
        id: Number(r.id),
        slug: String(r.slug),
        name: String(r.name),
        state: (r.state as string) ?? null,
        ownership: String(r.ownership),
        listed: [num(r.y1), num(r.y2), num(r.y3)],
      };
      const o = own.get(c.id);
      const got = resolveStipend(c, {
        own: o && o.status !== "not_verified" ? { y: o.y, none: o.status === "states_no_stipend", undated: o.oneFigure != null } : null,
        state: c.state ? orders.get(c.state) ?? null : null,
        reported: rep?.byId[String(c.id)]?.y ?? null,
      });
      if (got?.y[0]) out.push({ id: c.id, slug: c.slug, name: c.name, state: c.state, ownership: c.ownership, y1: got.y[0], y2: got.y[1], y3: got.y[2], source: got.source });
    }
    return out.sort((a, b) => b.y1 - a.y1 || a.name.localeCompare(b.name));
  },
  ["college-stipends-v2"],
  { revalidate: 86400, tags: ["seat-data", "official-stipend", "college-research"] },
);

/** How many of a set of colleges read from an official document: the college's own, or its state's order. */
export const officialCount = (list: { source: StipendSource }[]) => list.filter((c) => c.source === "official" || c.source === "state").length;

/**
 * The words that go with a figure drawn from several colleges: what is official in it and what is not. A page never calls
 * the whole figure official while part of it is the listing's.
 */
export function stipendBasis(colleges: number, official: number): string {
  const n = (v: number) => v.toLocaleString("en-IN");
  if (!official) return "as listed for the counselling, not an official notice";
  if (official >= colleges) return "from each college's own document or its state's order";
  return `${n(official)} of ${n(colleges)} colleges from their own document or their state's order, the rest as listed for the counselling`;
}

export const medianOf = (xs: (number | null | undefined)[]): number | null => {
  const s = xs.filter((v): v is number => v != null).sort((a, b) => a - b);
  if (!s.length) return null;
  const m = (s.length - 1) / 2;
  return Math.round((s[Math.floor(m)] + s[Math.ceil(m)]) / 2);
};

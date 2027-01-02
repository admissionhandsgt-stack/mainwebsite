import { cache } from "react";
import { unstable_cache } from "next/cache";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { logError } from "@/lib/logger";
import { collegeName } from "@/lib/collegeName";
import { getMbbsStates } from "@/lib/content";
import { GENERAL_CODES, MIN_GROUP, isMeritQuota, rankBand } from "@/lib/chance";
import { stateKey } from "@/lib/stateNotices";

/**
 * NEET cut off for MBBS and BDS, state by state (2027-01-02): "up neet cut off 2026 for mbbs government college", "neet cut
 * off 2026 for mbbs in maharashtra", "state wise neet cut off 2026", "which state has lowest cut off for mbbs" — typed for
 * every state, and answered by no page of ours. The figures are the state's own counselling results in All India Ranks.
 *
 * The rules of lib/chance.ts hold here: a rank is printed only for a group — one seat type, one quota, one category — over
 * three or more colleges, and a college's own cut off is a band. The middle college's rank is a band too, over five or more.
 * Only a counselling whose ranks are All India Ranks and that reached round 3 is read: a state's own merit number beside an
 * AIR would be two different things in one column. Server only.
 */

export const ugCutPath = (slug?: string | null) => (slug ? `/neet-ug-cutoff/${slug}` : "/neet-ug-cutoff");
/** The day these pages first went out: their date until a later import carries one of its own. */
export const CUT_PAGES_SINCE = "2027-01-02";
const MID_MIN = 5;

export type CutOwner = "government" | "private";

export interface CutCategory {
  code: string;
  label: string;
  /** One of the state's main lists; the others (women, defence, sports, disability…) are folded under them. */
  main: boolean;
  colleges: number;
  /** Last rank admitted in round 1, and in any round read. */
  r1: number | null;
  last: number;
  /** Half the colleges had closed by here, as a band. */
  middle: string | null;
}
export interface CutBlock {
  key: string;
  owner: CutOwner;
  quota: string;
  kind: "merit" | "paid" | "nri";
  colleges: number;
  categories: CutCategory[];
}
export interface CutCollege {
  slug: string;
  name: string;
  place: string | null;
  owner: CutOwner;
  state: Partial<Record<BandCol, string>>;
  aiq: string | null;
}
export const BAND_COLS = ["General", "EWS", "OBC", "SC", "ST"] as const;
export type BandCol = (typeof BAND_COLS)[number];

export interface UgStateCut {
  slug: string;
  name: string;
  /** Null where the state's own results are not held as All India Ranks: then only the All India Quota is known. */
  year: number | null;
  rounds: number[];
  mbbs: CutBlock[];
  bds: CutBlock[];
  aiqYear: number | null;
  aiq: CutCategory[];
  aiqColleges: number;
  colleges: CutCollege[];
  updated: string | null;
}

type Seat = {
  state: string; counselling: string; year: number; course: string; quota: string; owner: string; cat: string;
  slug: string; name: string; r1: number | null; w: number; rounds: string; day: string;
};
const rowsOf = <T,>(r: unknown) => r as unknown as T[];

/* ------------------------------------------------------------ categories, as a candidate knows them */

const KA: Record<string, string> = { "1G": "Category 1", "2AG": "2A", "2BG": "2B", "3AG": "3A", "3BG": "3B", S1G: "SC (S1)", S2G: "SC (S2)", S3G: "SC (S3)", S4G: "SC (S4)", STG: "ST" };
const LABEL: Record<string, string> = {
  EWS: "EWS", OBC: "OBC", SC: "SC", ST: "ST", SEBC: "SEBC", BC: "BC", EBC: "EBC", MBC: "MBC", RCG: "RCG (reserved category girls)", BCA: "BC-A", BCB: "BC-B",
  SCD: "SC-D", "ST STA": "ST (STA)", VJ: "VJ (DT-A)", "NT-1": "NT-1 (NT-B)", "NT-2": "NT-2 (NT-C)", "NT-3": "NT-3 (NT-D)",
  "EWS-GEN": "EWS", "BCA-GEN": "BC-A", "BCB-GEN": "BC-B", "BCC-GEN": "BC-C", "BCD-GEN": "BC-D", "BCE-GEN": "BC-E", "SC1-GEN": "SC-1", "SC2-GEN": "SC-2", "SC3-GEN": "SC-3", "ST-GEN": "ST",
  Minority: "Minority quota",
  ...KA,
};
const ORDER = ["General", "EWS", "EWS-GEN", "OBC", "SEBC", "BC", "EBC", "MBC", "RCG", "BCA", "BCB", "1G", "2AG", "2BG", "3AG", "3BG", "BCA-GEN", "BCB-GEN", "BCC-GEN", "BCD-GEN", "BCE-GEN", "VJ", "NT-1", "NT-2", "NT-3", "SC", "SCD", "S1G", "S2G", "S3G", "S4G", "SC1-GEN", "SC2-GEN", "SC3-GEN", "ST", "STG", "ST STA", "ST-GEN", "Minority"];
/** Punjab writes the quota into the code: GQ-SC (government quota), MQ-BC (management quota). */
const bare = (code: string) => code.replace(/^(GQ|MQ)-/, "");
function category(code: string): { label: string; main: boolean; order: number } {
  const b = bare(code);
  if (GENERAL_CODES.has(code) || b === "GEN") return { label: "General", main: true, order: 0 };
  const label = LABEL[b];
  return label ? { label, main: true, order: ORDER.indexOf(b) < 0 ? 90 : ORDER.indexOf(b) } : { label: code, main: false, order: 100 };
}
const COL: Record<string, BandCol> = { EWS: "EWS", "EWS-GEN": "EWS", OBC: "OBC", SC: "SC", ST: "ST", "ST-GEN": "ST", STG: "ST" };

const kindOf = (quota: string): CutBlock["kind"] =>
  /NRI/i.test(quota) ? "nri" : /manag|mgmt|others \(q\)|private seats|priv seats/i.test(quota) ? "paid" : "merit";

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : Math.round((s[s.length / 2 - 1] + s[s.length / 2]) / 2);
};

function cut(code: string, seats: Seat[]): CutCategory | null {
  // One college once: two courses of a code never share a group, two lists of one college can.
  const byCollege = new Map<string, { w: number; r1: number | null }>();
  for (const s of seats) {
    const was = byCollege.get(s.slug);
    byCollege.set(s.slug, { w: Math.max(was?.w ?? 0, s.w), r1: Math.max(was?.r1 ?? 0, s.r1 ?? 0) || null });
  }
  if (byCollege.size < MIN_GROUP) return null;
  const all = [...byCollege.values()];
  const firsts = all.flatMap((x) => (x.r1 ? [x.r1] : []));
  const { label, main } = category(code);
  return {
    code,
    label,
    main,
    colleges: byCollege.size,
    r1: firsts.length >= MIN_GROUP ? Math.max(...firsts) : null,
    last: Math.max(...all.map((x) => x.w)),
    middle: byCollege.size >= MID_MIN ? rankBand(median(all.map((x) => x.w))) : null,
  };
}

const group = <T,>(list: T[], key: (x: T) => string) => {
  const m = new Map<string, T[]>();
  for (const x of list) m.set(key(x), [...(m.get(key(x)) ?? []), x]);
  return m;
};

function blocksOf(seats: Seat[]): CutBlock[] {
  const out: CutBlock[] = [];
  for (const [key, list] of group(seats, (s) => `${ownerOf(s)}|${s.quota}`)) {
    const [owner, quota] = key.split("|") as [CutOwner, string];
    const categories = [...group(list, (s) => s.cat)].flatMap(([code, xs]) => cut(code, xs) ?? []);
    if (!categories.length) continue;
    categories.sort((a, b) => category(a.code).order - category(b.code).order || b.colleges - a.colleges || a.code.localeCompare(b.code));
    out.push({ key: `${owner}-${quota}`, owner, quota, kind: kindOf(quota), colleges: new Set(list.map((s) => s.slug)).size, categories });
  }
  const rank = { merit: 0, paid: 1, nri: 2 };
  return out.sort((a, b) => rank[a.kind] - rank[b.kind] || a.owner.localeCompare(b.owner) || b.colleges - a.colleges);
}

/** The register of types covers medical colleges only, so a government dental college is known by its name. */
const GOVT_DENTAL = /\bgovt?\b|government|faculty of dental sciences, lucknow|college of dentistry, indore|regional dental college, guwahati|^mahatma gandhi post graduate/i;
/** A college the register's type is missing for is private when the state allots its seats (each was checked on 2027-01-02). */
const ownerOf = (s: Pick<Seat, "owner">): CutOwner => (s.owner === "government" ? "government" : "private");

/* ------------------------------------------------------------ the read */

const loadAll = cache(
  unstable_cache(
    async (): Promise<UgStateCut[]> => {
      const [raw, states] = await Promise.all([
        db.execute(sql`
          SELECT st.name AS state, k.name AS counselling, cr.year::int AS year, co.name AS course, q.label AS quota, i.ownership::text AS owner,
                 cat.code AS cat, i.slug, i.name,
                 MAX(cr.ai_rank) FILTER (WHERE cr.round_label = 'R1')::int AS r1, MAX(cr.ai_rank)::int AS w,
                 string_agg(DISTINCT cr.round_label, ',') AS rounds,
                 to_char(MAX(cr.extracted_at) AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS day
            FROM closing_ranks cr
            JOIN counsellings k ON k.id = cr.counselling_id
            JOIN institutes i ON i.id = cr.institute_id AND i.is_active
            JOIN states st ON st.id = i.state_id
            JOIN courses co ON co.id = cr.course_id AND co.name IN ('MBBS', 'BDS')
            JOIN quotas q ON q.id = cr.quota_id
            JOIN categories cat ON cat.id = cr.category_id
           WHERE cr.level = 'ug' AND cr.rank_basis = 'All India Rank' AND cr.ai_rank > 0 AND NOT COALESCE(cr.low_confidence, false)
             AND cr.round_label NOT LIKE 'R0%'
             AND cr.year >= (SELECT MAX(year) - 1 FROM closing_ranks WHERE level = 'ug')
             AND (k.name = st.name || ' UG' OR (k.name = 'All India Quota UG' AND q.label = 'All India Quota'))
           GROUP BY 1, 2, 3, 4, 5, 6, 7, 8, 9`),
        getMbbsStates(),
      ]);
      // Bihar lists its NRI seats as a category of the merit list: they are NRI seats.
      const seats = rowsOf<Seat>(raw).map((s) => ({ ...s, quota: s.cat === "NRI" ? "NRI" : s.quota, owner: s.course === "BDS" && GOVT_DENTAL.test(s.name) ? "government" : s.owner, year: Number(s.year), r1: s.r1 == null ? null : Number(s.r1), w: Number(s.w) }));
      const roundsIn = (list: Seat[]) => [...new Set(list.flatMap((s) => s.rounds.split(",")))].flatMap((r) => (/^R\d+$/.test(r) ? [Number(r.slice(1))] : [])).sort((a, b) => a - b);
      /** The newest year whose counselling reached round 3. */
      const pick = (list: Seat[]) => {
        const years = [...new Set(list.map((s) => s.year))].sort((a, b) => b - a);
        return years.find((y) => Math.max(0, ...roundsIn(list.filter((s) => s.year === y))) >= 3) ?? null;
      };
      const aiqAll = seats.filter((s) => s.counselling === "All India Quota UG");
      const aiqYear = pick(aiqAll);
      const slugOf = new Map(states.map((s) => [stateKey(s.name), s.slug]));
      const out: UgStateCut[] = [];
      for (const [name, mine] of group(seats, (s) => s.state)) {
        const slug = slugOf.get(stateKey(name));
        if (!slug) continue;
        const ownAll = mine.filter((s) => s.counselling !== "All India Quota UG");
        const year = pick(ownAll.filter((s) => s.course === "MBBS"));
        const own = ownAll.filter((s) => s.year === year);
        const aiqSeats = mine.filter((s) => s.counselling === "All India Quota UG" && s.year === aiqYear && s.course === "MBBS");
        const aiqGov = aiqSeats.filter((s) => s.owner === "government");
        const aiq = [...group(aiqGov, (s) => s.cat)].flatMap(([code, xs]) => cut(code, xs) ?? []).sort((a, b) => category(a.code).order - category(b.code).order || a.code.localeCompare(b.code));
        const ownMbbs = own.filter((s) => s.course === "MBBS");
        out.push({
          slug,
          name,
          year: ownMbbs.length ? year : null,
          rounds: roundsIn(ownMbbs),
          mbbs: blocksOf(ownMbbs),
          bds: blocksOf(own.filter((s) => s.course === "BDS")).filter((b) => b.kind !== "nri"),
          aiqYear: aiq.length ? aiqYear : null,
          aiq,
          aiqColleges: new Set(aiqGov.map((s) => s.slug)).size,
          colleges: collegesOf(ownMbbs, aiqSeats),
          updated: [...own, ...aiqSeats].map((s) => s.day).sort().pop() ?? null,
        });
      }
      return out.sort((a, b) => a.name.localeCompare(b.name));
    },
    ["ug-state-cuts-v4"],
    { revalidate: 86400, tags: ["seat-data"] },
  ),
);

/** Each college's bands on the state's merit seats and in the All India Quota, by name — never in order of the cut. */
function collegesOf(own: Seat[], aiq: Seat[]): CutCollege[] {
  const out: CutCollege[] = [];
  const bySlug = group([...own, ...aiq], (s) => s.slug);
  for (const [slug, list] of bySlug) {
    const merit = list.filter((s) => s.counselling !== "All India Quota UG" && kindOf(s.quota) === "merit" && isMeritQuota(s.quota) && !/school/i.test(s.quota));
    // The government-quota list where a college has two merit quotas, as its own page puts it first.
    const quota = merit.find((s) => /gov/i.test(s.quota))?.quota ?? merit[0]?.quota;
    const bands: CutCollege["state"] = {};
    for (const s of merit.filter((x) => x.quota === quota)) {
      const col = category(s.cat).label === "General" ? "General" : COL[bare(s.cat)];
      const band = col && !bands[col] ? rankBand(s.w) : null;
      if (col && band) bands[col] = band;
    }
    const open = list.find((s) => s.counselling === "All India Quota UG" && s.cat === "UR");
    if (!Object.keys(bands).length && !open) continue;
    const nm = collegeName(list[0].name);
    const name = /[a-z]{2}/.test(nm.short) ? nm.short : nm.short.toLowerCase().replace(/\b[a-z]/g, (x) => x.toUpperCase());
    out.push({ slug, name, place: nm.place && !name.toLowerCase().includes(nm.place.toLowerCase()) ? nm.place : null, owner: ownerOf(list[0]), state: bands, aiq: open ? rankBand(open.w) : null });
  }
  return out.sort((a, b) => a.owner.localeCompare(b.owner) || a.name.localeCompare(b.name));
}

export async function getUgStateCuts(): Promise<UgStateCut[]> {
  try {
    return await loadAll();
  } catch (error) {
    logError(error, { route: "ugStateCuts" });
    return [];
  }
}

/** The general list's row, and a main category's, of a state's government colleges on its own quota. */
export const govBlock = (s: UgStateCut) => s.mbbs.find((b) => b.owner === "government" && b.kind === "merit") ?? null;
export const pvtBlock = (s: UgStateCut) => s.mbbs.find((b) => b.owner === "private" && b.kind === "merit") ?? null;
export const catOf = (list: CutCategory[] | undefined, label: string) => list?.find((c) => c.label === label) ?? null;

/** States with a page of their own: the state's own All India Ranks, in three or more government colleges. */
export const hasCutPage = (s: UgStateCut) => !!s.year && !!catOf(govBlock(s)?.categories, "General");
export async function getUgCutState(slug: string): Promise<{ state: UgStateCut; others: UgStateCut[] } | null> {
  // Not getUgStateCuts(): a failed read must be an error for the page, never a 404 on an address search engines hold.
  const all = (await loadAll()).filter(hasCutPage);
  const state = all.find((s) => s.slug === slug);
  return state ? { state, others: all.filter((s) => s.slug !== slug) } : null;
}

/** "rounds 1 to 5", "rounds 2, 4 and 5"; past five, stray rounds are numbered differently by each source. */
export function roundsText(r: number[]): string {
  if (!r.length) return "the rounds published";
  if (r.length === 1) return `round ${r[0]}`;
  if (r.length > 5) return "all rounds published";
  const run = r.every((x, i) => i === 0 || x === r[i - 1] + 1);
  return run ? `rounds ${r[0]} to ${r[r.length - 1]}` : `rounds ${r.slice(0, -1).join(", ")} and ${r[r.length - 1]}`;
}

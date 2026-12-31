/**
 * "Best / top medical colleges" — `/top-medical-colleges` and the pages under it (2026-12-31, owner: "best radiology
 * college in UP, Maharashtra … categorise college slike private, government, deemed etc for all the branches").
 *
 * Autocomplete (Google and Bing, scripts/tmp/suggest_top_1231.mjs, 336 seeds) has "best / top medical colleges in
 * <state>" for 23 states, each with a private, a government, an MBBS and a PG form, and "best college for MD radiology /
 * dermatology / MS ortho in India" with the same forms; Search Console had almost none of it, because no page answered it.
 *
 * **What decides the order — never our opinion, and never a rank a college closed at** (ordering colleges by their cut
 * publishes the order, the rule of 2026-10-12):
 *   1. the college's rank in NIRF's Medical list, the Ministry of Education's own (lib/nirf.ts, top 50);
 *   2. then NMC's approved seats — in the branch on a branch page, MD/MS seats on the others. NMC grants seats against
 *      faculty, beds and patient load, so more seats means a larger department; it is not a mark for teaching, and every
 *      page says so;
 *   3. ties: all MD/MS seats, MBBS seats, then the older college.
 *
 * The colleges are NMC's register (nmc_courses), every one of them, so a count here is NMC's own; 867 of the 902 have a
 * page of ours to link (700 of the 703 with MD/MS), the rest — new colleges mostly — are named without a link.
 * AIIMS, PGIMER, JIPMER and NIMHANS are outside that register and admit MD/MS through INI-CET, so the branch pages say so
 * and list none of them; a state's AIIMS is a line of its own on the state page. DNB hospitals are never counted as
 * colleges: they have one page, ordered by MCC's DNB seats.
 *
 * Fees: tuition from the college's or the state's own notice is exact; a figure from the counselling listing is an
 * approximate bracket with * (as on the fee tables). MBBS fees are the official 2026-27 rows only. Server only.
 */
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { getBranches } from "@/lib/branchQueries";
import { getBranchStateCombos, SEARCH_NAME, type BranchStateCombo } from "@/lib/branchStateQueries";
import { specialtyKey } from "@/lib/branchSeatsByState";
import { stateKey } from "@/lib/nmcSync";
import { collegeName } from "@/lib/collegeName";
import { cityOf } from "@/lib/cityKey";
import { getNirf, nirfList } from "@/lib/nirf";
import { getCollegeStipends, type ResolvedStipend, type StipendSource } from "@/lib/collegeStipend";
import { getMbbsFees, type MbbsSeat } from "@/lib/mbbsFees";
import { BEST, FAMILY_SQL, KEEP } from "@/lib/pgFeeMatrix";
import { logError } from "@/lib/logger";

const rows = <T,>(r: unknown) => r as unknown as T[];
const num = (v: unknown) => (v == null ? null : Number(v));
const DAY = 86_400;

export type TopType = "government" | "private" | "deemed";
export const TOP_TYPES: TopType[] = ["government", "private", "deemed"];
/** A state gets a page with five or more NMC colleges; a branch with a hundred or more colleges teaching it. */
export const TOP_MIN_STATE = 5;
export const TOP_MIN_BRANCH = 100;

export interface TopCollege {
  code: string;
  /** Told apart: "Government Medical College, Nagpur" where forty colleges share the short name. */
  short: string;
  city: string | null;
  state: string;
  type: TopType;
  /** The year NMC gives for the college's first course. */
  since: number | null;
  mbbs: number | null;
  mdms: number;
  /** DM and MCh seats: super-speciality training in the same hospital. */
  ss: number;
  /** NMC's MD/MS seats by specialty key (lib/branchSeatsByState.ts). */
  seats: Record<string, number>;
  pgId: number | null;
  pg: string | null;
  ug: string | null;
  nirf: number | null;
}

export interface TopFee {
  inr: number;
  official: boolean;
}
export interface TopRow extends TopCollege {
  /** The page's own branch, on a branch page. */
  branchSeats: number | null;
  branchSince: number | null;
  stipend: { y1: number; source: StipendSource } | null;
  /** PG tuition for the branch on a branch page: the state / merit quota and the management or deemed paid seat. */
  pgFee: { merit?: TopFee; paid?: TopFee };
  mbbsFee: Partial<Record<MbbsSeat, number>>;
}

/** A college whose shortened name says nothing, or is not what it is called. By PG slug, or UG slug where it has none. */
const NAMED: Record<string, string> = {
  "institute-of-medical-sciences-bhu-varanasi": "Institute of Medical Sciences, BHU",
  "jawaharlal-nehru-medical-college-aligarh": "Jawaharlal Nehru Medical College, AMU",
  "jawaharlal-nehru-medical-college-belgaum": "Jawaharlal Nehru Medical College, KLE",
  "jawaharlal-nehru-medical-college-sawangi-meghe-wardha": "Jawaharlal Nehru Medical College, Sawangi",
  "king-george-medical-university-lucknow": "King George's Medical University",
  "institute-of-postgraduate-medical-education-research-kolkata": "IPGMER & SSKM Hospital",
  "government-medical-college-kolkata": "Medical College, Kolkata",
  "medical-college-thiruvananthapuram": "Government Medical College, Thiruvananthapuram",
  "faculty-of-medicine-and-health-sciences-gurgaon-prev-sggst-medical-college-r-centre-gurgaon": "SGT Faculty of Medicine and Health Sciences",
  "national-institute-of-medical-science-research-jaipur": "National Institute of Medical Sciences (NIMS), Jaipur",
  "nizams-institute-of-medical-sciences-hyderabad": "Nizam's Institute of Medical Sciences",
  "chettinad-hospital-research-institute-kanchipuram": "Chettinad Hospital & Research Institute",
  "employees-state-insurance-coporation-medical-college-sanath-nagar": "ESIC Medical College, Sanath Nagar",
  "employees-state-insurance-corporation-medical-college-faridabad": "ESIC Medical College, Faridabad",
  "tata-memorial-centre-mumbai": "Tata Memorial Centre",
  "esi-pgimsr-esi-hospital-basaidarapur-new-delhi": "ESI-PGIMSR, Basaidarapur",
  "ranchi-institute-of-nuero-psychiatry-and-allied-sciences-ranchi-jharkhand-834006": "Ranchi Institute of Neuro-Psychiatry and Allied Sciences",
  "government-medical-college-handwara-jammu-and-kashmir-ug": "Government Medical College, Handwara",
  "goverment-medical-college-gadchiroli-ug": "Government Medical College, Gadchiroli",
  "rimt-gobindgarh-ug": "RIMT Medical College",
};

/** NMC's own typing, where a college has no page of ours: "ESIC MEDICAL COLLEGE", "Goverment medical College", "Medical; College". */
const tidyShort = (s: string) =>
  s
    .replace(/[;]/g, "")
    .replace(/\bGoverment\b/g, "Government")
    .replace(/\bMEDICAL COLLEGE\b/g, "Medical College")
    .replace(/\bmedical\b/g, "Medical")
    .replace(/\bcollege\b/g, "College")
    .replace(/\binstitute\b/g, "Institute")
    .replace(/^Aspl's Csmss\b/, "ASPL's CSMSS")
    .replace(/\s{2,}/g, " ")
    .trim();

/** A place as the registers spell it → the name people use; "" where the register's word is no place. */
const PLACE: Record<string, string> = {
  "north. dhubri": "Dhubri", muzzafarpur: "Muzaffarpur", gayaji: "Gaya", vijaywada: "Vijayawada", rajamahendravaram: "Rajahmundry",
  "baridih jameshedpur": "Jamshedpur", "dighi dumka": "Dumka", tumkur: "Tumakuru", bijapur: "Vijayapura", tiruvalla: "Thiruvalla", alleppey: "Alappuzha",
  "m.p": "", mp: "", kashmir: "", "buldhana.": "Buldhana", ahmednagar: "Ahilyanagar", "kudal sindhudurg": "Sindhudurg", puducherry: "Pondicherry",
  karuali: "Karauli", tiruvallur: "Thiruvallur", mehboobnagar: "Mahabubnagar", bhatinda: "Bathinda", "purba burdwan": "Burdwan", "purba midanpore": "Purba Medinipur",
  srinivasnagar: "Mangaluru", "surendra nagar": "Surendranagar", "dharpur patan": "Patan",
};
const placeOf = (s: string | null | undefined) => (s ? (PLACE[s.trim().toLowerCase()] ?? s.trim()) || null : null);

/** What NMC's register says of every college, with our page for it. Read once a day, and parsed once a request. */
export const getTopBase = cache(unstable_cache(
  async (): Promise<TopCollege[]> => {
    const [nmc, map, states] = await Promise.all([
      db.execute(sql`
        SELECT college_code AS code, MIN(college_name) AS name, MIN(state_name) AS state, MIN(management_type) AS mgmt,
               MIN(inception_year) FILTER (WHERE inception_year > 1800) AS since,
               SUM(approved_seat) FILTER (WHERE course_type = 'M.B.B.S.')::int AS mbbs,
               COALESCE(SUM(approved_seat) FILTER (WHERE course_type IN ('DM', 'M.Ch.')), 0)::int AS ss,
               json_agg(json_build_array(course_name, approved_seat)) FILTER (WHERE course_type IN ('MD', 'MS') AND approved_seat > 0) AS courses
          FROM nmc_courses GROUP BY college_code`),
      db.execute(sql`
        SELECT ni.college_code AS code, i.id, i.level::text AS level, i.slug, i.name, i.city, i.ownership::text AS ownership, st.name AS state,
               (SELECT COUNT(*) FROM seat_options so JOIN courses co ON co.id = so.course_id
                 WHERE so.institute_id = i.id AND (i.level = 'ug' OR co.name ~ '^(MD|MS) '))::int AS weight,
               EXISTS (SELECT 1 FROM seat_options so JOIN counsellings cn ON cn.id = so.counselling_id
                        WHERE so.institute_id = i.id AND cn.name = 'Deemed UG') AS deemed_ug
          FROM nmc_institutes ni JOIN institutes i ON i.id = ni.institute_id LEFT JOIN states st ON st.id = i.state_id
         WHERE i.is_active AND i.slug IS NOT NULL`),
      db.execute(sql`SELECT name FROM states ORDER BY id`),
    ]);
    type M = { code: string; id: number; level: string; slug: string; name: string; city: string | null; ownership: string; state: string | null; weight: number; deemed_ug: boolean };
    const best = new Map<string, M>();
    const deemed = new Set<string>();
    // NIRF's rank through any of the college's pages: a twin entry may be the one the list was mapped to.
    const nirfOf = new Map<string, number>();
    for (const m of rows<M>(map)) {
      const r = getNirf(m.slug, m.level === "pg" ? "pg" : "ug")?.rank;
      if (r) nirfOf.set(m.code, Math.min(r, nirfOf.get(m.code) ?? 999));
      if (m.ownership === "deemed" || m.deemed_ug) deemed.add(m.code);
      const k = `${m.code}|${m.level}`;
      const had = best.get(k);
      if (!had || Number(m.weight) > Number(had.weight)) best.set(k, m);
    }
    // One spelling a state: ours, "Puducherry" over the old "Pondicherry".
    const ours = new Map<string, string>();
    for (const s of rows<{ name: string }>(states)) if (!ours.has(stateKey(s.name))) ours.set(stateKey(s.name), s.name);
    const stateName = (s: string) => (/^(pondicherry|puducherry)$/i.test(s.trim()) ? "Puducherry" : ours.get(stateKey(s)) ?? s.trim());

    const full = new Map<string, string>();
    const all = rows<Record<string, unknown>>(nmc).flatMap((r): TopCollege[] => {
      const code = String(r.code);
      const pg = best.get(`${code}|pg`) ?? null;
      const ug = best.get(`${code}|ug`) ?? null;
      const mine = pg ?? ug;
      const name = mine?.name ?? String(r.name);
      const seats: Record<string, number> = {};
      let mdms = 0;
      for (const [name, n] of (typeof r.courses === "string" ? JSON.parse(r.courses) : r.courses ?? []) as [string, number][]) {
        mdms += Number(n);
        // NMC writes alternates in one name ("Radio-diagnosis /Radiology"): every part is a key of the same seats.
        const parts = String(name).replace(/^M\.\s?[DS]\.?\s*-?\s*/i, "").split("/").map((p) => specialtyKey(p.trim())).filter(Boolean) as string[];
        for (const p of new Set(parts)) seats[p] = (seats[p] ?? 0) + Number(n);
      }
      if (!mdms && !r.mbbs) return []; // a DM / MCh-only institute, or a public-health bureau
      full.set(code, name);
      const nm = collegeName(name);
      const state = stateName(mine?.state ?? String(r.state ?? ""));
      const since = num(r.since);
      return [{
        code,
        short: (pg && NAMED[pg.slug]) || (ug && NAMED[ug.slug]) || tidyShort(nm.short),
        // Without the state's own name in it: "…, Udhampur, Jammu and Kashmir" is not in Jammu.
        city: placeOf(cityOf(name.replace(new RegExp(`,?\\s*${state}\\s*$`, "i"), ""), mine?.city, state)?.name ?? nm.place),
        state,
        type: deemed.has(code) ? "deemed" : /govern/i.test(String(r.mgmt ?? "")) ? "government" : "private",
        // NMC restarts the year when a college is re-registered (Sharda, 142 MD/MS seats, "2024"): no college has a
        // department that size in its first years, so that year is not printed.
        since: since && since >= 2019 && mdms > 40 ? null : since,
        mbbs: num(r.mbbs),
        mdms,
        ss: Number(r.ss),
        seats,
        pgId: pg ? Number(pg.id) : null,
        pg: pg?.slug ?? null,
        ug: ug?.slug ?? null,
        nirf: nirfOf.get(code) ?? null,
      }];
    });
    const key = (c: TopCollege) => c.short.toLowerCase().replace(/[^a-z]/g, "");
    const shared = new Map<string, number>();
    for (const c of all) shared.set(key(c), (shared.get(key(c)) ?? 0) + 1);
    const named = all.map((c) => {
      const place = c.city ?? c.state;
      return shared.get(key(c))! > 1 && !c.short.toLowerCase().includes(place.toLowerCase()) ? { ...c, short: `${c.short}, ${place}` } : c;
    });
    // Two of one name in one city (GMERS Sola and Gandhinagar, MGM Kamothe and Nerul): the parts of the full name tell them apart.
    const twice = new Map<string, number>();
    for (const c of named) twice.set(key(c), (twice.get(key(c)) ?? 0) + 1);
    return named.map((c) => {
      if (twice.get(key(c))! < 2) return c;
      const [first, ...rest] = (full.get(c.code) ?? "").split(",").map((x) => x.trim()).filter(Boolean);
      const local = rest.filter((x) => x.toLowerCase() !== c.state.toLowerCase());
      return first && local.length ? { ...c, short: tidyShort([first, ...local].join(", ")) } : c;
    });
  },
  ["top-colleges-base-v6"],
  { revalidate: DAY, tags: ["nmc", "seat-data"] },
));

export interface TopBranch {
  course: string;
  /** What people type: "MD Radiology". */
  name: string;
  slug: string;
  key: string;
  colleges: number;
  seats: number;
}
export interface TopState {
  state: string;
  slug: string;
  colleges: number;
}

const slugify = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** The rest of the site still files Puducherry under its old name. */
export const siteStateSlug = (slug: string) => (slug === "puducherry" ? "pondicherry" : slug);

/** Every page of the family: the states and the branches. */
export async function getTopIndex(): Promise<{ states: TopState[]; branches: TopBranch[] }> {
  const [base, all] = await Promise.all([getTopBase(), getBranches()]);
  const st = new Map<string, number>();
  for (const c of base) st.set(c.state, (st.get(c.state) ?? 0) + 1);
  const branches = all
    .filter((b) => /^(MD|MS) /.test(b.name))
    .flatMap((b): TopBranch[] => {
      const key = specialtyKey(b.name);
      if (!key) return [];
      const mine = base.filter((c) => c.seats[key]);
      if (mine.length < TOP_MIN_BRANCH) return [];
      return [{ course: b.name, name: SEARCH_NAME[b.name] ?? b.name, slug: b.slug, key, colleges: mine.length, seats: mine.reduce((s, c) => s + c.seats[key], 0) }];
    })
    .sort((a, b) => b.seats - a.seats);
  return {
    states: [...st]
      .filter(([, n]) => n >= TOP_MIN_STATE)
      .map(([state, colleges]) => ({ state, slug: slugify(state), colleges }))
      .sort((a, b) => b.colleges - a.colleges || a.state.localeCompare(b.state)),
    branches,
  };
}

/** NIRF first, then the seats NMC approves, then the older college. */
const order = (key?: string) => (a: TopCollege, b: TopCollege) =>
  (a.nirf ?? 999) - (b.nirf ?? 999) ||
  (key ? (b.seats[key] ?? 0) - (a.seats[key] ?? 0) : 0) ||
  b.mdms - a.mdms ||
  (b.mbbs ?? 0) - (a.mbbs ?? 0) ||
  (a.since ?? 9999) - (b.since ?? 9999) ||
  a.short.localeCompare(b.short);

/** The branch's tuition and first year at every college, by our PG institute id / NMC code. */
const loadBranch = (courses: string[], key: string) =>
  unstable_cache(
    async () => {
      const list = sql.join(courses.map((c) => sql`${c}`), sql`, `);
      const [fees, since] = await Promise.all([
        db.execute(sql`
          SELECT b.institute_id AS id, ${FAMILY_SQL} AS family, b.official, MIN(b.fee_inr)::bigint AS inr
            FROM ${BEST} b
            JOIN institutes i ON i.id = b.institute_id AND i.level = 'pg'
            JOIN courses c ON c.id = b.course_id
            LEFT JOIN quotas q ON q.id = b.quota_id
           WHERE ${KEEP} AND b.fee_inr > 0 AND c.name IN (${list})
           GROUP BY 1, 2, 3`),
        db.execute(sql`SELECT college_code AS code, course_name AS name, inception_year AS y FROM nmc_courses WHERE course_type IN ('MD', 'MS') AND inception_year > 1900`),
      ]);
      const by: Record<string, { merit?: TopFee; paid?: TopFee }> = {};
      // An official figure beats the listing's; the state quota beats the All India one (the same college charges both).
      const weight = (r: { family: string; official: boolean }) => (r.official ? 0 : 2) + (r.family === "aiq" ? 1 : 0);
      for (const r of rows<{ id: number; family: string; official: boolean; inr: string }>(fees).sort((a, b) => weight(a) - weight(b))) {
        const seat = r.family === "management" ? "paid" : r.family === "state" || r.family === "aiq" ? "merit" : null;
        if (!seat) continue;
        const e = (by[String(r.id)] ??= {});
        if (!e[seat]) e[seat] = { inr: Number(r.inr), official: r.official };
      }
      const first: Record<string, number> = {};
      for (const r of rows<{ code: string; name: string; y: number }>(since))
        if (String(r.name).replace(/^M\.\s?[DS]\.?\s*-?\s*/i, "").split("/").some((p) => specialtyKey(p.trim()) === key)) first[r.code] = Math.min(first[r.code] ?? 9999, Number(r.y));
      return { by, first };
    },
    ["top-branch-v1", key],
    { revalidate: DAY, tags: ["nmc", "seat-data"] },
  )();

async function dress(list: TopCollege[], branch?: { key: string; courses: string[] }): Promise<TopRow[]> {
  const [stipends, mbbs, b] = await Promise.all([
    getCollegeStipends().catch((): ResolvedStipend[] => []),
    getMbbsFees().catch(() => null),
    branch ? loadBranch(branch.courses, branch.key).catch((e) => (logError(e, { route: "topColleges" }), null)) : null,
  ]);
  const stip = new Map(stipends.map((s) => [s.id, { y1: s.y1, source: s.source }] as const));
  return list.map((c) => ({
    ...c,
    branchSeats: branch ? c.seats[branch.key] ?? null : null,
    // A re-registered college restarts every branch's year with its own (see `since`).
    branchSince: c.since == null ? null : b?.first[c.code] ?? null,
    stipend: c.pgId ? stip.get(c.pgId) ?? null : null,
    pgFee: (c.pgId && b?.by[String(c.pgId)]) || {},
    mbbsFee: (c.ug && mbbs?.of[c.ug]) || {},
  }));
}

/** One step of a "best by" list: the figure, and every college that shares it (a state fixes one fee for many). */
export interface TopStep {
  value: number;
  official: boolean;
  colleges: { short: string; href: string | null; state: string }[];
  more: number;
}
export interface TopLeaders {
  /** Private and deemed: the paid seat, lowest first; official 2026-27 figures only. */
  lowPaidFee: TopStep[];
  /** Private: the seat the state's own counselling allots, lowest first; official 2026-27 figures only. */
  lowMeritFee: TopStep[];
  /** Highest first. */
  stipend: TopStep[];
  seats: TopStep[];
  /** DM and MCh seats: where a resident can go on in the same hospital. */
  ss: TopStep[];
  oldest: TopStep[];
  /** How many private and deemed colleges have the official figure the two fee lists are read from. */
  paidOf: number;
  meritOf: number;
}
export interface TopGroup {
  type: TopType;
  colleges: number;
  rows: TopRow[];
}
export interface TopPlace {
  state: string;
  slug: string;
  colleges: number;
  seats: number;
  /** The branch × state page, where one exists. */
  href: string | null;
  top: Record<TopType, { short: string; href: string | null; seats: number; nirf: number | null; city: string | null }[]>;
}
export interface TopPage {
  kind: "state" | "branch" | "type";
  colleges: number;
  counts: Record<TopType, number>;
  /** Of them, the colleges with MBBS seats, and with MD/MS seats. */
  mbbs: number;
  mdms: number;
  mbbsSeats: number;
  mdmsSeats: number;
  branchSeats: number;
  groups: TopGroup[];
  leaders: TopLeaders;
  /** Colleges on NIRF's list, best first. */
  ranked: TopRow[];
  /** Branch and type pages: state by state. */
  places: TopPlace[];
  /** State pages: the leading colleges of each branch in the state. */
  branches: { branch: TopBranch; href: string; colleges: number; seats: number; top: TopPlace["top"] }[];
  /** State pages: AIIMS and JIPMER, which stand outside NMC's register. */
  ini: { short: string; slug: string; nirf: number | null }[];
}

const paid = (r: TopRow, branch: boolean) => (branch ? (r.pgFee.paid?.official ? r.pgFee.paid.inr : null) : r.mbbsFee.management ?? null);
const merit = (r: TopRow, branch: boolean) => (branch ? (r.pgFee.merit?.official ? r.pgFee.merit.inr : null) : r.mbbsFee.state ?? null);

export const hrefOf = (c: Pick<TopCollege, "pg" | "ug">, prefer: "pg" | "ug" = "pg") => {
  const pg = c.pg && `/md-ms-india/colleges/${c.pg}`;
  const ug = c.ug && `/mbbs-india/colleges/${c.ug}`;
  return (prefer === "pg" ? pg ?? ug : ug ?? pg) || null;
};

function steps(list: TopRow[], v: (r: TopRow) => number | null, dir: 1 | -1, n: number, prefer: "pg" | "ug", official: (r: TopRow) => boolean = () => true): TopStep[] {
  const by = new Map<number, TopRow[]>();
  for (const r of list) {
    const x = v(r);
    if (x != null && x > 0) by.set(x, [...(by.get(x) ?? []), r]);
  }
  return [...by]
    .sort((a, b) => dir * (a[0] - b[0]))
    .slice(0, n)
    .map(([value, rs]) => {
      const s = rs.sort(order());
      return { value, official: s.every(official), colleges: s.slice(0, 3).map((r) => ({ short: r.short, href: hrefOf(r, prefer), state: r.state })), more: Math.max(0, s.length - 3) };
    });
}

function leadersOf(list: TopRow[], branch: boolean, feeSteps = 3): TopLeaders {
  const own = list.filter((r) => r.type !== "government");
  const priv = list.filter((r) => r.type === "private");
  const fee = branch ? "pg" : "ug";
  return {
    lowPaidFee: steps(own, (r) => paid(r, branch), 1, feeSteps, fee),
    lowMeritFee: steps(priv, (r) => merit(r, branch), 1, feeSteps, fee),
    stipend: steps(list, (r) => r.stipend?.y1 ?? null, -1, 3, "pg", (r) => r.stipend?.source === "official" || r.stipend?.source === "state"),
    seats: steps(list, (r) => (branch ? r.branchSeats : r.mdms), -1, 4, "pg"),
    ss: steps(list, (r) => r.ss || null, -1, 4, "pg"),
    oldest: steps(list, (r) => (branch ? r.branchSince : r.since), 1, 4, branch ? "pg" : "ug"),
    paidOf: own.filter((r) => paid(r, branch) != null).length,
    meritOf: priv.filter((r) => merit(r, branch) != null).length,
  };
}

const topOf = (list: TopCollege[], key: string | undefined, n: number): TopPlace["top"] => {
  const s = [...list].sort(order(key));
  return Object.fromEntries(
    TOP_TYPES.map((t) => [t, s.filter((c) => c.type === t).slice(0, n).map((c) => ({ short: c.short, href: hrefOf(c, key ? "pg" : "ug"), seats: key ? c.seats[key] ?? 0 : c.mdms, nirf: c.nirf, city: c.city }))]),
  ) as TopPlace["top"];
};

/** How many colleges of a type a table names; the rest are counted and linked. */
export const TOP_SHOWN = 15;
const NATIONAL_TYPE_SHOWN = 50;

async function shape(kind: TopPage["kind"], list: TopCollege[], branch?: TopBranch, shown = TOP_SHOWN): Promise<TopPage> {
  const all = (await dress(list, branch ? { key: branch.key, courses: [branch.course] } : undefined)).sort(order(branch?.key));
  const of = (t: TopType) => all.filter((c) => c.type === t);
  return {
    kind,
    colleges: all.length,
    counts: Object.fromEntries(TOP_TYPES.map((t) => [t, of(t).length])) as TopPage["counts"],
    mbbs: all.filter((c) => c.mbbs).length,
    mdms: all.filter((c) => c.mdms).length,
    mbbsSeats: all.reduce((s, c) => s + (c.mbbs ?? 0), 0),
    mdmsSeats: all.reduce((s, c) => s + c.mdms, 0),
    branchSeats: all.reduce((s, c) => s + (c.branchSeats ?? 0), 0),
    groups: TOP_TYPES.map((type) => ({ type, colleges: of(type).length, rows: of(type).slice(0, shown) })).filter((g) => g.rows.length),
    leaders: leadersOf(all, !!branch, kind === "type" ? 10 : 3),
    ranked: all.filter((c) => c.nirf != null),
    places: [],
    branches: [],
    ini: [],
  };
}

export async function getTopBranch(slug: string): Promise<{ branch: TopBranch; page: TopPage } | null> {
  const { branches, states } = await getTopIndex();
  const branch = branches.find((b) => b.slug === slug);
  if (!branch) return null;
  const base = (await getTopBase()).filter((c) => c.seats[branch.key]);
  const [page, combos] = await Promise.all([shape("branch", base, branch), getBranchStateCombos().catch((): BranchStateCombo[] => [])]);
  const has = new Set(combos.filter((c) => c.courseSlug === slug).map((c) => c.stateSlug));
  const by = new Map<string, TopCollege[]>();
  for (const c of base) by.set(c.state, [...(by.get(c.state) ?? []), c]);
  page.places = [...by]
    .map(([state, list]) => {
      const s = slugify(state);
      return {
        state,
        slug: s,
        colleges: list.length,
        seats: list.reduce((n, c) => n + c.seats[branch.key], 0),
        href: has.has(siteStateSlug(s)) ? `/md-ms-india/branches/${slug}/${siteStateSlug(s)}` : states.some((x) => x.slug === s) ? `/top-medical-colleges/${s}` : null,
        top: topOf(list, branch.key, 4),
      };
    })
    .sort((a, b) => b.colleges - a.colleges || a.state.localeCompare(b.state));
  return { branch, page };
}

/** AIIMS and JIPMER with an MBBS page of ours, by state. */
const getIni = unstable_cache(
  async () =>
    rows<{ slug: string; name: string; state: string }>(
      await db.execute(sql`
        SELECT i.slug, i.name, st.name AS state FROM institutes i JOIN states st ON st.id = i.state_id
         WHERE i.level = 'ug' AND i.is_active AND i.slug IS NOT NULL
           AND i.name ~* '^(all india institute of medical sciences|aiims|jipmer)'
           AND EXISTS (SELECT 1 FROM seat_options so WHERE so.institute_id = i.id)
         ORDER BY i.name`),
    ).map((r) => ({
      slug: r.slug,
      state: r.state,
      nirf: getNirf(r.slug, "ug")?.rank ?? null,
      short: r.name.replace(/^all india institute of medical sciences,?\s*/i, "AIIMS ").replace(/^JIPMER,?\s*/i, "JIPMER ").replace(/,.*$/, "").replace(/\b([A-Z])([A-Z]{3,})\b/g, (m, a: string, b: string) => (/^(AIIMS|JIPMER)$/.test(m) ? m : a + b.toLowerCase())).trim(),
    })),
  ["top-ini-v1"],
  { revalidate: DAY, tags: ["seat-data"] },
);

export async function getTopState(slug: string): Promise<{ state: TopState; page: TopPage } | null> {
  const { states, branches } = await getTopIndex();
  const state = states.find((s) => s.slug === slug);
  if (!state) return null;
  const base = (await getTopBase()).filter((c) => c.state === state.state);
  const [page, combos, ini] = await Promise.all([shape("state", base), getBranchStateCombos().catch((): BranchStateCombo[] => []), getIni().catch((): Awaited<ReturnType<typeof getIni>> => [])]);
  page.ini = ini.filter((i) => stateKey(i.state) === stateKey(state.state));
  const has = new Set(combos.filter((c) => c.stateSlug === siteStateSlug(slug)).map((c) => c.courseSlug));
  page.branches = branches
    .map((branch) => {
      const list = base.filter((c) => c.seats[branch.key]);
      return {
        branch,
        href: has.has(branch.slug) ? `/md-ms-india/branches/${branch.slug}/${siteStateSlug(slug)}` : `/top-medical-colleges/${branch.slug}#${slug}`,
        colleges: list.length,
        seats: list.reduce((n, c) => n + c.seats[branch.key], 0),
        top: topOf(list, branch.key, 3),
      };
    })
    .filter((b) => b.colleges >= 3);
  return { state, page };
}

export async function getTopType(type: TopType): Promise<TopPage> {
  const [{ states }, base] = await Promise.all([getTopIndex(), getTopBase()]);
  const list = base.filter((c) => c.type === type);
  const page = await shape("type", list, undefined, NATIONAL_TYPE_SHOWN);
  const by = new Map<string, TopCollege[]>();
  for (const c of list) by.set(c.state, [...(by.get(c.state) ?? []), c]);
  page.places = [...by]
    .map(([state, l]) => {
      const s = slugify(state);
      return { state, slug: s, colleges: l.length, seats: l.reduce((n, c) => n + c.mdms, 0), href: states.some((x) => x.slug === s) ? `/top-medical-colleges/${s}` : null, top: topOf(l, undefined, 5) };
    })
    .sort((a, b) => b.colleges - a.colleges || a.state.localeCompare(b.state));
  return page;
}

/** NIRF's own list, each row with what NMC's register says of it and our page. */
export interface NirfRow {
  rank: number;
  name: string;
  /** As the rest of the page writes it. */
  short: string;
  /** Not on NMC's college register (AIIMS, PGIMER, JIPMER, NIMHANS, research institutes). */
  outside: boolean;
  score: number;
  type: TopType | null;
  state: string | null;
  mbbs: number | null;
  mdms: number | null;
  href: string | null;
}
/** On NIRF's list and outside NMC's register, or without a page of ours. */
const OUTSIDE: Record<number, { type: TopType; state: string }> = {
  1: { type: "government", state: "Delhi" },
  2: { type: "government", state: "Chandigarh" },
  4: { type: "government", state: "Puducherry" },
  7: { type: "government", state: "Karnataka" },
  13: { type: "government", state: "Uttarakhand" },
  14: { type: "government", state: "Odisha" },
  17: { type: "government", state: "Kerala" },
  19: { type: "government", state: "Rajasthan" },
  25: { type: "government", state: "Madhya Pradesh" },
  27: { type: "government", state: "Bihar" },
  28: { type: "government", state: "Delhi" },
  31: { type: "government", state: "Chhattisgarh" },
  44: { type: "government", state: "Gujarat" },
};
const OUTSIDE_SHORT: Record<number, string> = { 1: "AIIMS Delhi", 2: "PGIMER Chandigarh", 4: "JIPMER Puducherry", 7: "NIMHANS Bengaluru", 13: "AIIMS Rishikesh", 14: "AIIMS Bhubaneswar", 17: "Sree Chitra Tirunal Institute, Thiruvananthapuram", 19: "AIIMS Jodhpur", 25: "AIIMS Bhopal", 27: "AIIMS Patna", 31: "AIIMS Raipur" };
export async function getNirfRows(): Promise<{ year: number; source: string; rows: NirfRow[] }> {
  const [base, l] = [await getTopBase(), nirfList()];
  const by = new Map<number, TopCollege>();
  for (const c of base) if (c.nirf && (by.get(c.nirf)?.mdms ?? -1) < c.mdms) by.set(c.nirf, c);
  return {
    year: l.year,
    source: l.source,
    rows: l.rows.map((r) => {
      const c = by.get(r.rank) ?? null;
      const out = OUTSIDE[r.rank];
      const name = r.name.replace(/`/g, "'").replace(/Siksha 'O' Anusandhan/, "Siksha 'O' Anusandhan (IMS & SUM Hospital)");
      return {
        rank: r.rank,
        name,
        short: c?.short ?? OUTSIDE_SHORT[r.rank] ?? name,
        outside: !c,
        score: r.score,
        type: c?.type ?? out?.type ?? null,
        state: c?.state ?? out?.state ?? null,
        mbbs: c?.mbbs ?? null,
        mdms: c?.mdms || null,
        href: r.ug[0] ? `/mbbs-india/colleges/${r.ug[0]}` : r.pg[0] ? `/md-ms-india/colleges/${r.pg[0]}` : null,
      };
    }),
  };
}

export interface TopLargest {
  /** With its city: "BJ Medical College" is one in Ahmedabad and one in Pune. */
  short: string;
  href: string | null;
  seats: number;
  /** Other colleges of the type with exactly as many seats: the one named is the first in the page's order. */
  tied: number;
}
/** The college of each type with the most seats in a branch — a different answer branch by branch, where NIRF's order repeats itself. */
const largestOf = (list: TopCollege[], key: string): Record<TopType, TopLargest | null> =>
  Object.fromEntries(
    TOP_TYPES.map((t) => {
      const of = list.filter((c) => c.type === t && c.seats[key]);
      const most = Math.max(0, ...of.map((c) => c.seats[key]));
      const first = of.filter((c) => c.seats[key] === most).sort(order(key));
      return [t, first[0] ? { short: [first[0].short, first[0].city].filter((x, i) => x && (i === 0 || !first[0].short.includes(x))).join(", "), href: hrefOf(first[0]), seats: most, tied: first.length - 1 } : null];
    }),
  ) as Record<TopType, TopLargest | null>;

/** The hub: every type's leading ten, the largest department of each type in every branch, and the first two of each type in every state. */
export async function getTopHub() {
  const [{ states, branches }, base] = await Promise.all([getTopIndex(), getTopBase()]);
  const page = await shape("type", base, undefined, 10);
  return {
    page,
    branches: branches.map((branch) => ({ branch, largest: largestOf(base, branch.key) })),
    states: states.map((state) => {
      const list = base.filter((c) => c.state === state.state);
      return { state, seats: list.reduce((n, c) => n + (c.mbbs ?? 0), 0), top: topOf(list, undefined, 2) };
    }),
  };
}

export interface TopDnb {
  slug: string;
  short: string;
  state: string;
  city: string | null;
  seats: number;
  branches: number;
}
/** DNB hospitals by the DNB seats in MCC's matrix for the running counselling. A government hospital is one too. */
export const getTopDnb = unstable_cache(
  async (): Promise<{ year: number; hospitals: number; seats: number; list: TopDnb[] }> => {
    const r = rows<{ year: number; slug: string; name: string; city: string | null; state: string | null; seats: number; branches: number }>(
      await db.execute(sql`
        SELECT m.year, i.slug, i.name, i.city, st.name AS state, SUM(m.total_seats)::int AS seats, COUNT(DISTINCT m.course_id)::int AS branches
          FROM mcc_seat_matrix m JOIN institutes i ON i.id = m.institute_id AND i.is_active AND i.slug IS NOT NULL
          LEFT JOIN states st ON st.id = i.state_id
         WHERE m.seat_matrix = 'DNB' AND m.year = (SELECT MAX(year) FROM mcc_seat_matrix)
         GROUP BY m.year, i.slug, i.name, i.city, st.name
         ORDER BY seats DESC, branches DESC, i.name`),
    );
    const t = rows<{ h: number; s: number }>(
      await db.execute(sql`
        SELECT COUNT(DISTINCT COALESCE(institute_id::text, mcc_college_name))::int AS h, SUM(total_seats)::int AS s
          FROM mcc_seat_matrix WHERE seat_matrix = 'DNB' AND year = (SELECT MAX(year) FROM mcc_seat_matrix)`),
    )[0];
    return {
      year: Number(r[0]?.year ?? 0),
      hospitals: Number(t?.h ?? 0),
      seats: Number(t?.s ?? 0),
      list: r.map((x) => {
        const nm = collegeName(x.name);
        return { slug: x.slug, short: nm.short.replace(/`/g, "'"), state: x.state ?? "", city: cityOf(x.name, x.city, x.state)?.name ?? nm.place, seats: Number(x.seats), branches: Number(x.branches) };
      }),
    };
  },
  ["top-dnb-v2"],
  { revalidate: DAY, tags: ["mcc", "seat-data"] },
);

export const TOP_KIND_SLUGS = ["government", "private", "deemed-universities", "dnb-hospitals"] as const;
export const typeSlug = (t: TopType) => (t === "deemed" ? "deemed-universities" : t);
export const topPath = (slug?: string) => `/top-medical-colleges${slug ? `/${slug}` : ""}`;

/** The day the pages went up: before it, no change to the register was a change to them. */
const SINCE = "2026-12-31";
/** When the lists last changed: NMC's newest update to its register. */
export const getTopUpdated = unstable_cache(
  async (): Promise<string> => {
    const d = rows<{ d: string | null }>(await db.execute(sql`SELECT MAX(nmc_updated)::text AS d FROM nmc_courses`))[0]?.d?.slice(0, 10) ?? "";
    return d > SINCE ? d : SINCE;
  },
  ["top-updated-v1"],
  { revalidate: DAY, tags: ["nmc"] },
);

/** Every address of the family, for the sitemap. */
export async function getTopPaths(): Promise<string[]> {
  const { states, branches } = await getTopIndex();
  return [topPath(), ...TOP_KIND_SLUGS.map((s) => topPath(s)), ...branches.map((b) => topPath(b.slug)), ...states.map((s) => topPath(s.slug))];
}

/** The state's, the branch's or a type's page here, with the first college of each type, for a link from another page. */
export async function getTopCue(slug?: string): Promise<{ kind: "hub" | "type" | "branch" | "state"; name: string; path: string; first: { type: TopType; short: string; mark: string }[] } | null> {
  const [{ states, branches }, base] = await Promise.all([getTopIndex(), getTopBase()]);
  const mine = slug === "pondicherry" ? "puducherry" : slug;
  const branch = branches.find((b) => b.slug === mine);
  const state = states.find((s) => s.slug === mine);
  if (!mine || (TOP_KIND_SLUGS as readonly string[]).includes(mine)) return { kind: mine ? "type" : "hub", name: mine ?? "", path: topPath(mine), first: [] };
  if (!branch && !state) return null;
  const top = topOf(branch ? base.filter((c) => c.seats[branch.key]) : base.filter((c) => c.state === state!.state), branch?.key, 1);
  return {
    kind: branch ? "branch" : "state",
    name: branch?.name ?? state!.state,
    path: topPath(mine),
    first: TOP_TYPES.flatMap((type) => top[type].map((c) => ({ type, short: c.short, mark: c.nirf ? `NIRF #${c.nirf}` : `${c.seats} seats` }))).filter((c) => c.mark !== "0 seats"),
  };
}

/** One branch in one state: every college of each type on NMC's register, in the pages' order (the branch × state page). */
export async function getTopBranchState(course: string, state: string): Promise<{ groups: TopGroup[]; ranked: TopRow[]; all: TopRow[] } | null> {
  const key = specialtyKey(course);
  if (!key) return null;
  const st = /^(pondicherry|puducherry)$/i.test(state) ? "Puducherry" : state;
  const list = (await getTopBase()).filter((c) => c.seats[key] && stateKey(c.state) === stateKey(st));
  if (!list.length) return null;
  const all = (await dress(list, { key, courses: [course] })).sort(order(key));
  return { groups: TOP_TYPES.map((type) => ({ type, rows: all.filter((c) => c.type === type) })).filter((g) => g.rows.length).map((g) => ({ ...g, colleges: g.rows.length })), ranked: all.filter((c) => c.nirf != null), all };
}

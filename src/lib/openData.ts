/**
 * Open data — the summary tables journalists, teachers and coaching institutes
 * can download (CSV), embed (an iframe widget with a source link) and cite.
 * Published at /data, /data/<id>.csv and /embed/<id>.
 *
 * Why: links from other sites are earned by being the thing worth citing.
 * Every dataset here is a summary the public pages already show — category,
 * branch, state or course ranges — never seat rows, so nothing here goes round
 * the gate (CLAUDE.md, "Googlebot reads it, a visitor signs in").
 */
import { getPgAiqBranches, getPgAiqCuts, getStipends, getUgAiqCuts, type YearCuts } from "@/lib/cutoffHubQueries";
import { stipendBasis } from "@/lib/collegeStipend";
import { getPrivatePgFees, getDeemedPg } from "@/lib/pgFeeQueries";
import { getSsCourses } from "@/lib/ssQueries";
import { getMdsOverview } from "@/lib/mdsQueries";
import { getScoreTables } from "@/lib/scoreRank";

export const SITE = "https://www.admissionhands.com";

export type Cell = string | number | null;

/**
 * The formal licence (owner's choice, 2026-11-04): CC BY 4.0 on the tables built from MCC's and NBEMS's
 * published results — reuse with credit and a link, which is what journalists, Wikipedia and Google Dataset
 * Search look for. The three fee and stipend tables carry no formal licence: they are compiled from figures in
 * data we imported, and we do not grant rights we may not hold. They stay "free to use with a link".
 */
export const CC_BY = { name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" } as const;

export interface Dataset {
  id: string;
  title: string;
  /** The page on the site the data belongs to — what a citation links to. */
  page: string;
  description: string;
  source: string;
  columns: string[];
  rows: Cell[][];
  /** Rows shown in the embeddable widget before "see all". */
  embedRows: number;
  /** Only on the official-results tables; see CC_BY. */
  license?: typeof CC_BY;
}

const complete = (years: YearCuts[]) => years.find((y) => y.rounds.includes("R3")) ?? years[0];

async function ugCut(course: "MBBS" | "BDS"): Promise<Dataset> {
  const y = complete(await getUgAiqCuts(course));
  return {
    id: `neet-ug-cutoff-${course.toLowerCase()}`,
    title: `NEET UG ${y?.year ?? ""} ${course} cutoff by category (All India Quota)`,
    page: course === "MBBS" ? "/neet-ug-cutoff" : "/bds-india",
    description: `All India Quota ${course} closing ranks by category: the tightest round-1 close and the last rank admitted in any round of ${y?.year}.`,
    source: "MCC, All India Quota UG round results",
    columns: ["Category", "Colleges", "Round 1 close (AIR)", "Last admitted (AIR)"],
    rows: (y?.categories ?? []).map((c) => [c.category, c.colleges, c.bestR1, c.widest]),
    embedRows: 12,
    license: CC_BY,
  };
}

const LOADERS: Record<string, () => Promise<Dataset>> = {
  "neet-ug-cutoff-mbbs": () => ugCut("MBBS"),
  "neet-ug-cutoff-bds": () => ugCut("BDS"),
  "neet-pg-cutoff-category": async () => {
    const y = complete(await getPgAiqCuts());
    return {
      id: "neet-pg-cutoff-category",
      title: `NEET PG ${y?.year ?? ""} cutoff by category (All India Quota)`,
      page: "/neet-pg-cutoff",
      description: `All India Quota MD/MS/diploma closing ranks by category, all branches together, every round of ${y?.year}.`,
      source: "MCC, All India Quota PG round results",
      columns: ["Category", "Colleges", "Round 1 close (AIR)", "Last admitted (AIR)"],
      rows: (y?.categories ?? []).map((c) => [c.category, c.colleges, c.bestR1, c.widest]),
      embedRows: 12,
      license: CC_BY,
    };
  },
  "neet-pg-cutoff-branch": async () => {
    const y = complete(await getPgAiqCuts());
    const b = y ? await getPgAiqBranches("GEN", y.year) : [];
    return {
      id: "neet-pg-cutoff-branch",
      title: `NEET PG ${y?.year ?? ""} branch-wise cutoff, general category (All India Quota)`,
      page: "/neet-pg-cutoff",
      description: "Every MD, MS and diploma branch: colleges, the tightest round-1 close and the last rank admitted, general category, most competitive first.",
      source: "MCC, All India Quota PG round results",
      columns: ["Branch", "Colleges", "Round 1 close (AIR)", "Last admitted (AIR)"],
      rows: b.map((x) => [x.branch, x.colleges, x.bestR1, x.widest]),
      embedRows: 15,
      license: CC_BY,
    };
  },
  "neet-pg-marks-vs-rank": async () => {
    const t = (await getScoreTables("pg"))[0];
    return {
      id: "neet-pg-marks-vs-rank",
      title: `NEET PG ${t?.year ?? ""} marks vs rank (score to All India Rank)`,
      page: "/neet-pg-marks-vs-rank",
      description: `Every NEET PG ${t?.year ?? ""} score out of ${t?.outOf ?? ""}: the range of All India Ranks it held and how many candidates had it. Candidates on one score share it, so a score is a range of ranks.`,
      source: t?.source ?? "NBEMS, NEET PG result",
      columns: [`Score (out of ${t?.outOf ?? ""})`, "Rank from (AIR)", "Rank to (AIR)", "Candidates at this score"],
      rows: (t?.rows ?? []).map((r) => [r.score, r.rankMin, r.rankMax, r.candidates]),
      embedRows: 15,
      license: CC_BY,
    };
  },
  "pg-stipend-by-state": async () => {
    const s = await getStipends();
    return {
      id: "pg-stipend-by-state",
      title: "NEET PG stipend by state (first year, per month)",
      page: "/md-ms-india/stipend",
      description: `Median monthly first-year MD/MS stipend in each state, government and private, over ${s.colleges.toLocaleString("en-IN")} colleges: ${stipendBasis(s.colleges, s.official)}.`,
      source: "Colleges' published PG stipends, compiled by AdmissionHands",
      columns: ["State", "Colleges", "Median (₹/month)", "Govt median (₹/month)", "Private median (₹/month)", "Lowest (₹/month)", "Highest (₹/month)"],
      rows: s.states.map((x) => [x.state, x.colleges, x.median, x.govtMedian, x.privateMedian, x.min, x.max]),
      embedRows: 15,
    };
  },
  "pg-fees-private-by-state": async () => {
    const f = await getPrivatePgFees();
    return {
      id: "pg-fees-private-by-state",
      title: `MD/MS fees in private medical colleges by state and quota (${f.year ?? ""})`,
      page: "/md-ms-india/private-college-fees",
      description: "Yearly MD/MS fees in private colleges by state and quota family: median and the middle 80% (10th–90th percentile) of published fees.",
      source: "Fees published with the PG counselling, compiled by AdmissionHands",
      columns: ["State", "Quota", "Colleges", "Median (₹/year)", "10th percentile (₹/year)", "90th percentile (₹/year)"],
      rows: f.states.flatMap((s) => s.bands.map((b) => [s.state, b.family, b.colleges, b.median, b.p10, b.p90] as Cell[])),
      embedRows: 15,
    };
  },
  "pg-fees-deemed": async () => {
    const d = await getDeemedPg();
    return {
      id: "pg-fees-deemed",
      title: `Deemed university MD/MS fees (${d.year ?? ""})`,
      page: "/md-ms-india/deemed-universities",
      description: "Every deemed university's yearly MD/MS fee for management and NRI seats: median across its branches, and the range by branch.",
      source: "Fees published with MCC's deemed university counselling, compiled by AdmissionHands",
      columns: ["University", "State", "Management median (₹/year)", "Management low (₹/year)", "Management high (₹/year)", "NRI median (₹/year)"],
      rows: d.colleges.map((c) => [c.name, c.state, c.mngMedian, c.mngLow, c.mngHigh, c.nriMedian]),
      embedRows: 15,
    };
  },
  "neet-ss-cutoff": async () => {
    const s = await getSsCourses();
    return {
      id: "neet-ss-cutoff",
      title: `NEET SS ${s.year ?? ""} cutoff by course (DM, MCh, DrNB)`,
      page: "/neet-ss-cutoff",
      description: `Every super-speciality course: seats, the round-1 close and the last rank admitted in ${s.year}, with ${s.prevYear} beside it. Group ranks.`,
      source: "MCC, NEET SS round results",
      columns: ["Course", "Group", "Seats (round 1)", "Round 1 close (group rank)", "Last admitted (group rank)", `${s.prevYear ?? "Previous"} last admitted`],
      rows: s.courses.map((c) => [c.course, c.grp, c.seats, c.r1Close, c.widest, c.prevWidest]),
      embedRows: 15,
      license: CC_BY,
    };
  },
  "neet-mds-cutoff": async () => {
    const o = await getMdsOverview();
    return {
      id: "neet-mds-cutoff",
      title: `NEET MDS ${o.year ?? ""} cutoff by speciality`,
      page: "/neet-mds-cutoff",
      description: "Every MDS speciality, open category: All India Quota round-1 close and last rank admitted, and the furthest deemed-university seat.",
      source: "MCC, NEET MDS round results",
      columns: ["Speciality", "AIQ round 1 close (AIR)", "AIQ last admitted (AIR)", "Deemed last admitted (AIR)"],
      rows: o.courses.map((c) => [`MDS ${c.course}`, c.aiqR1, c.aiqLast, c.deemedLast]),
      embedRows: 9,
      license: CC_BY,
    };
  },
};

export const DATASET_IDS = Object.keys(LOADERS);

/**
 * Which page each dataset belongs to — so a page can describe its own tables to Google Dataset Search
 * (components/seo/PageDatasets.tsx, 2026-11-11) without loading every other dataset. Each loader's `page` must agree;
 * getDatasetsForPage() drops any that does not.
 */
export const DATASET_PAGES: Record<string, string> = {
  "neet-ug-cutoff-mbbs": "/neet-ug-cutoff",
  "neet-ug-cutoff-bds": "/bds-india",
  "neet-pg-cutoff-category": "/neet-pg-cutoff",
  "neet-pg-cutoff-branch": "/neet-pg-cutoff",
  "neet-pg-marks-vs-rank": "/neet-pg-marks-vs-rank",
  "pg-stipend-by-state": "/md-ms-india/stipend",
  "pg-fees-private-by-state": "/md-ms-india/private-college-fees",
  "pg-fees-deemed": "/md-ms-india/deemed-universities",
  "neet-ss-cutoff": "/neet-ss-cutoff",
  "neet-mds-cutoff": "/neet-mds-cutoff",
};

export async function getDatasetsForPage(path: string): Promise<Dataset[]> {
  const ids = Object.entries(DATASET_PAGES).filter(([, p]) => p === path).map(([id]) => id);
  const loaded = await Promise.all(ids.map((id) => LOADERS[id]?.().catch(() => null) ?? null));
  return loaded.filter((d): d is Dataset => Boolean(d && d.page === path && d.rows.length));
}

/** The official body behind a dataset's figures, for `isBasedOn`. */
const SOURCE_SITES: [RegExp, string][] = [
  [/\bMCC\b/, "https://mcc.nic.in"],
  [/NBEMS|NEET PG result/i, "https://natboard.edu.in"],
];

/** schema.org Dataset for one table: what /data and the table's own page both print. */
export function datasetLd(d: Dataset, dateModified?: string | null) {
  const basedOn = SOURCE_SITES.filter(([re]) => re.test(d.source)).map(([, u]) => u);
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: d.title,
    description: d.description,
    url: `${SITE}${d.page}`,
    isAccessibleForFree: true,
    ...(d.license ? { license: d.license.url } : {}),
    creator: { "@type": "Organization", name: "AdmissionHands", url: SITE },
    ...(basedOn.length ? { isBasedOn: basedOn } : {}),
    ...(dateModified ? { dateModified } : {}),
    spatialCoverage: "India",
    inLanguage: "en-IN",
    variableMeasured: d.columns,
    distribution: [{ "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: `${SITE}/data/${d.id}.csv` }],
  };
}

export async function getDataset(id: string): Promise<Dataset | null> {
  const load = LOADERS[id];
  return load ? load() : null;
}

export async function getAllDatasets(): Promise<Dataset[]> {
  return Promise.all(DATASET_IDS.map((id) => LOADERS[id]()));
}

/** RFC 4180: quote a cell that holds a comma, quote or newline; and never let a cell start a formula. */
export function toCsv(d: Dataset): string {
  const cell = (v: Cell) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@]/.test(s)) s = `'${s}`;
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [d.columns, ...d.rows].map((r) => r.map(cell).join(",")).join("\n") + "\n";
}

/** What a site pastes to embed a dataset: the widget, and a plain source link beside it. */
export function embedCode(d: Dataset): string {
  return [
    `<iframe src="${SITE}/embed/${d.id}" width="100%" height="560" style="border:0;max-width:760px" loading="lazy" title="${d.title} — AdmissionHands"></iframe>`,
    `<p style="font-size:13px">Source: <a href="${SITE}${d.page}">${d.title} — AdmissionHands</a></p>`,
  ].join("\n");
}

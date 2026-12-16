import { sql, type SQL } from "drizzle-orm";
import { db } from "@/db/client";
import { pageCopy } from "@/lib/pageCopy";
import { collegeName } from "@/lib/collegeName";
import { getPgStates, type PgState } from "@/lib/pgStateQueries";
import { getStateStipend, getStipends } from "@/lib/cutoffHubQueries";
import { getBondByState, getCollegeSeatTerms, type BondState, type SeatTerms } from "@/lib/pgSeatData";
import { getLowRankClinical, CLINICAL, type ClinicalRow } from "@/lib/lowRankClinical";
import { scoreRange } from "@/lib/scoreRank";
import { getPgStatistics } from "@/lib/pgStatistics";
import { getSeatMatrixOverview, MATRIX_LABEL } from "@/lib/pgSeatData";
import { ROUND_RULES, DEPOSITS, SOURCES } from "@/lib/choiceFillingRules";
import { getDeemedPg, getPrivatePgFees, type FeeBand } from "@/lib/pgFeeQueries";
import { unstable_cache } from "next/cache";
import { getStateAuthority } from "@/lib/stateAuthorities";
import { getStateNotices, getHubNotices, stateKey, FEED_STATE } from "@/lib/stateNotices";
import { ALERT_SOURCES } from "@/lib/alertFeed";
import { getCounselPgStates, getCounselUgStates } from "@/lib/counselStates";
import { officialLink, portalHome } from "@/lib/zynNotices";
import { authorityLabel, pgNoticePages } from "@/lib/pgAuthority";
import { branchWord, branchRound, branchSeats, branchState, collegeBranch, roundIn, roundOverall, withoutBranchWords, INI_CET, SUPER_SPECIALTY } from "@/lib/huntBranch";
import { branchMoneyDraft, cityMoneyDraft, type MoneyScope } from "@/lib/branchMoney";
import { cityIn, CITY_WORDS } from "@/lib/cityKey";
import { approxFeeFor } from "@/lib/chance";
import { cityPagePath } from "@/lib/cityQueries";
import { getCollegeCutoffs } from "@/lib/collegeQueries";
import { generalBands } from "@/lib/cutoffBands";
import { ssSeats } from "@/lib/huntSs";
import { getCounsellingYear } from "@/lib/mccResults";
import { bindsAiq, clean, getOfficialBond, getOfficialCollegeBond, getOfficialStateByName, govtBond, hasOwnBond, isCentralInstitution, money, noOwnBond, OWN_BOND_TEXT, publicTerms, rangeText, yearsText, serviceYears, zeroException } from "@/lib/officialBond";
import { getOfficialCollegeStipend, getOfficialStipend, getOfficialStipendState, hasOwnStipend, type GovtStipend } from "@/lib/officialStipend";

/** A bare quota code as words: "MNG" → "management" ("costs ₹36.1 lakh a year on a MNG seat", 2026-11-28). */
const QUOTA_CODE: Record<string, string> = { MNG: "management", MGT: "management", MGMT: "management", MQ: "management", NRI: "NRI", GQ: "government quota" };
const quotaWords = (q: string) => QUOTA_CODE[q.trim().toUpperCase()] ?? q;

/**
 * Answers the daily hunt writes (2026-11-10; owner, with his own AIIMS New Delhi answer as the model: "aise detailed
 * answers bane outreach mai post karne ke liye… as per specific questions… signup wala etc bhi rehna chaiye").
 *
 * The shape is the owner's: the answer in the first line, the figures that make it, what to check before accepting a
 * seat, where the figures come from, one comparison, the page (free, no sign-up — said only of pages that need none),
 * the disclosure and his signature. No LLM (owner: no paid AI before Dec 2026): the question is read for what it asks
 * (a college, a state, a branch, a score, a round) and the figures come from the same readers the pages use.
 *
 * The rules every page keeps hold here too: no college's closing rank (rank figures are group figures over three or
 * more colleges), no seat promised, a bond / seat-leaving figure always with its "as listed for the counselling…
 * confirm" caveat, a fee or stipend only as the college or its notice publishes it.
 *
 * Order of trust: the owner's saved answers (`hunt_library`) first, then a builder for what the question asks, then the
 * answering page's own first line.
 *
 * Server only.
 */
const SITE = "https://www.admissionhands.com";
const n = (v: number | null | undefined) => (v == null ? "—" : Math.round(v).toLocaleString("en-IN"));
const inr = (v: number | null | undefined) => {
  if (v == null || !Number.isFinite(v)) return "—";
  if (v >= 1e7) return `₹${+(v / 1e7).toFixed(2)} crore`;
  if (v >= 1e5) return `₹${+(v / 1e5).toFixed(2)} lakh`;
  return `₹${n(v)}`;
};
const fold = (s: string) => ` ${s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
const span = (lo: number | null | undefined, hi: number | null | undefined) => (lo != null && hi != null && lo !== hi ? ` (${inr(lo)} – ${inr(hi)})` : "");
const has = (q: string, word: string) => fold(q).includes(` ${word.toLowerCase()} `);
/** Said once, in the source line, wherever a bond or seat-leaving figure appears (pg_seat_terms is a compilation). */
// Seat-leaving terms are never quoted from the listing (2026-11-25, lib/officialLeaving.ts), so the caveat names the bond only.
const CAVEAT = "the service bond as listed for the 2026 counselling, not an official notice — confirm with the state's notice or the college before you pay a fee or sign a bond";

export type Draft = {
  /** Our page the answer links to. */
  page: string;
  /** Which builder wrote it. */
  kind: string;
  lead: string;
  pointsTitle?: string;
  points?: string[];
  /** Things to check before accepting a seat. */
  checks?: string[];
  source?: string;
  compare?: string;
  /** What the page holds, for "The full {what} is free…". */
  what: string;
  /** Add the predictor line (rank → colleges). */
  predictor?: boolean;
  /** An official site the answer names, shown as a link. */
  link?: { url: string; title: string };
};

export type Answer = { page: string; kind: string; answer: string };

async function render(d: Draft): Promise<Answer> {
  const c = await pageCopy("site.hunt_answer", { what: d.what, url: `${SITE}${d.page}` });
  // The predictor opens on the answer's own course: an MBBS college's cut off linked the MD/MS predictor (2026-11-28).
  const ug = /^\/(mbbs-india|bds-india|neet-ug)/.test(d.page) || /:ug\b/.test(d.kind);
  const pred = await pageCopy("site.hunt_answer", { url: `${SITE}/neet-college-predictor?course=${ug ? "mbbs" : "pg"}` });
  const out: string[] = [d.lead];
  if (d.link) out.push("", `Official site: ${d.link.url}`);
  if (d.points?.length) {
    if (d.pointsTitle) out.push("", d.pointsTitle);
    out.push("", ...d.points.map((p) => `- ${p}`));
  }
  if (d.checks?.length) out.push("", c.check_title, "", ...d.checks.map((p) => `- ${p}`));
  if (d.source) out.push("", `Source: ${d.source}`);
  if (d.compare) out.push("", d.compare);
  out.push("", c.free_line);
  if (d.predictor) out.push(pred.predictor_line);
  out.push("", c.disclosure, "", c.signature);
  return { page: d.page, kind: d.kind, answer: out.join("\n") };
}

/* ---------------------------------------------------------------- saved answers --- */

export type LibraryEntry = { id: number; match: string; answer: string; page: string; checked_on: string | null; is_active: boolean };

/** "aiims, stipend | salary": every comma group must match, any one alternative within a group. */
export function libraryMatches(match: string, question: string): boolean {
  const groups = match.split(",").map((g) => g.split("|").map((w) => w.trim().toLowerCase()).filter(Boolean)).filter((g) => g.length);
  if (!groups.length) return false;
  const q = fold(question);
  return groups.every((alts) => alts.some((w) => q.includes(` ${w.replace(/[^a-z0-9]+/g, " ").trim()} `)));
}

export async function listLibrary(): Promise<LibraryEntry[]> {
  return (await db.execute(sql`
    SELECT id, match, answer, page, to_json(checked_on)#>>'{}' AS checked_on, is_active FROM hunt_library ORDER BY updated_at DESC`)) as unknown as LibraryEntry[];
}

export async function saveLibrary(e: { id?: number; match: string; answer: string; page: string; checkedOn?: string | null; active?: boolean }) {
  const match = e.match.trim().slice(0, 300);
  const answer = e.answer.trim().slice(0, 8000);
  const page = /^\/[^\s]*$/.test(e.page.trim()) ? e.page.trim().slice(0, 300) : "/";
  const checked = e.checkedOn && /^\d{4}-\d{2}-\d{2}$/.test(e.checkedOn) ? e.checkedOn : null;
  if (!match || !answer) throw new Error("Give the words to match and the answer.");
  if (e.id) {
    await db.execute(sql`
      UPDATE hunt_library SET match = ${match}, answer = ${answer}, page = ${page}, checked_on = ${checked}::date,
             is_active = ${e.active ?? true}, updated_at = now() WHERE id = ${e.id}`);
  } else {
    await db.execute(sql`INSERT INTO hunt_library (match, answer, page, checked_on) VALUES (${match}, ${answer}, ${page}, ${checked}::date)`);
  }
}

export async function deleteLibrary(id: number) {
  await db.execute(sql`DELETE FROM hunt_library WHERE id = ${id}`);
}

async function fromLibrary(question: string): Promise<Answer | null> {
  const rows = (await db.execute(sql`SELECT id, match, answer, page FROM hunt_library WHERE is_active ORDER BY length(match) DESC`).catch(() => [])) as unknown as LibraryEntry[];
  const hit = rows.find((r) => libraryMatches(r.match, question));
  if (!hit) return null;
  const c = await pageCopy("site.hunt_answer", {});
  const firstSig = c.signature.split("\n")[0]?.trim();
  // The owner's answer as he wrote it; the disclosure and signature are added only if it has none.
  const answer = firstSig && hit.answer.includes(firstSig) ? hit.answer : [hit.answer.trim(), "", c.disclosure, "", c.signature].join("\n");
  return { page: hit.page, kind: "saved", answer };
}

/* ------------------------------------------------------- reading the question --- */

/**
 * How India types a state: short forms, misspellings, and the counselling authority or university searched in its place
 * ("jk neet pg website", "kea pg counselling", "bopee merit list"). Matched as whole words; compared by `stateKey`, so
 * "Jammu and Kashmir" and "Jammu & Kashmir" are one state (the alias said "&" while our list says "and", so "jk" had
 * matched nothing).
 */
const STATE_ALIAS: Record<string, string> = {
  mp: "Madhya Pradesh", up: "Uttar Pradesh", tn: "Tamil Nadu", tamilnadu: "Tamil Nadu", ap: "Andhra Pradesh", wb: "West Bengal",
  bengal: "West Bengal", jk: "Jammu and Kashmir", "j k": "Jammu and Kashmir", "jammu kashmir": "Jammu and Kashmir",
  kashmir: "Jammu and Kashmir", jammu: "Jammu and Kashmir", hp: "Himachal Pradesh", himachal: "Himachal Pradesh",
  mh: "Maharashtra", cg: "Chhattisgarh", tg: "Telangana", uttrakhand: "Uttarakhand", chattisgarh: "Chhattisgarh", chhatisgarh: "Chhattisgarh",
  pondicherry: "Puducherry", pondy: "Puducherry", orissa: "Odisha", andaman: "Andaman and Nicobar Islands",
  // Authorities that run a state's counselling, searched by name.
  kea: "Karnataka", bopee: "Jammu and Kashmir", jkbopee: "Jammu and Kashmir", bceceb: "Bihar", bceceboard: "Bihar",
  pgmac: "Bihar", ugmac: "Bihar", wbmcc: "West Bengal", bfuhs: "Punjab", hnbumu: "Uttarakhand", amru: "Himachal Pradesh",
  centac: "Puducherry", uhsr: "Haryana", knruhs: "Telangana", kaloji: "Telangana", ntruhs: "Andhra Pradesh",
  drntruhs: "Andhra Pradesh", uhsap: "Andhra Pradesh", acppgmec: "Gujarat", acpugmec: "Gujarat", medadmgujarat: "Gujarat",
  upneet: "Uttar Pradesh", mahacet: "Maharashtra", "cet cell": "Maharashtra", jceceb: "Jharkhand", ojee: "Odisha",
  pgmcc: "Odisha", trmcc: "Tripura", tnmedicalselection: "Tamil Nadu", "cee kerala": "Kerala",
  // Cities with many medical colleges, searched in place of the state ("md radiology cut off jaipur"). A city in two
  // states (Bilaspur, Aurangabad in Bihar) is left out or given to the one with the medical colleges people mean.
  jaipur: "Rajasthan", jodhpur: "Rajasthan", udaipur: "Rajasthan", kota: "Rajasthan", bikaner: "Rajasthan", ajmer: "Rajasthan",
  lucknow: "Uttar Pradesh", kanpur: "Uttar Pradesh", varanasi: "Uttar Pradesh", agra: "Uttar Pradesh", meerut: "Uttar Pradesh",
  prayagraj: "Uttar Pradesh", allahabad: "Uttar Pradesh", gorakhpur: "Uttar Pradesh", noida: "Uttar Pradesh",
  mumbai: "Maharashtra", pune: "Maharashtra", nagpur: "Maharashtra", nashik: "Maharashtra", aurangabad: "Maharashtra",
  bangalore: "Karnataka", bengaluru: "Karnataka", mysore: "Karnataka", mysuru: "Karnataka", mangalore: "Karnataka",
  mangaluru: "Karnataka", hubli: "Karnataka", belgaum: "Karnataka", belagavi: "Karnataka", davangere: "Karnataka", manipal: "Karnataka",
  chennai: "Tamil Nadu", madurai: "Tamil Nadu", coimbatore: "Tamil Nadu", salem: "Tamil Nadu", trichy: "Tamil Nadu", vellore: "Tamil Nadu",
  hyderabad: "Telangana", warangal: "Telangana", kolkata: "West Bengal", ahmedabad: "Gujarat", surat: "Gujarat", vadodara: "Gujarat",
  rajkot: "Gujarat", jamnagar: "Gujarat", indore: "Madhya Pradesh", bhopal: "Madhya Pradesh", gwalior: "Madhya Pradesh",
  jabalpur: "Madhya Pradesh", patna: "Bihar", darbhanga: "Bihar", kochi: "Kerala", cochin: "Kerala", trivandrum: "Kerala",
  thiruvananthapuram: "Kerala", kozhikode: "Kerala", calicut: "Kerala", thrissur: "Kerala", bhubaneswar: "Odisha", cuttack: "Odisha",
  ranchi: "Jharkhand", jamshedpur: "Jharkhand", dhanbad: "Jharkhand", raipur: "Chhattisgarh", dehradun: "Uttarakhand",
  guwahati: "Assam", dibrugarh: "Assam", srinagar: "Jammu and Kashmir", ludhiana: "Punjab", amritsar: "Punjab", patiala: "Punjab",
  faridkot: "Punjab", rohtak: "Haryana", shimla: "Himachal Pradesh", visakhapatnam: "Andhra Pradesh", vizag: "Andhra Pradesh",
  guntur: "Andhra Pradesh", vijayawada: "Andhra Pradesh", kurnool: "Andhra Pradesh", tirupati: "Andhra Pradesh",
};

function stateIn<T extends { name: string }>(q: string, states: T[]): T | null {
  const f = fold(q);
  const byName = [...states].sort((a, b) => b.name.length - a.name.length).find((s) => f.includes(fold(s.name.replace(/&/g, "and"))) || f.includes(fold(s.name)));
  if (byName) return byName;
  for (const [k, v] of Object.entries(STATE_ALIAS)) if (has(q, k)) return states.find((s) => stateKey(s.name) === stateKey(v)) ?? null;
  // "uk neet pg counselling" is Uttarakhand; "uk" alone is also the United Kingdom, so only beside neet / pg.
  if (has(q, "uk") && /\b(neet|pg)\b/i.test(q)) return states.find((s) => stateKey(s.name) === stateKey("Uttarakhand")) ?? null;
  return null;
}

/** Words that say what is asked, not which college. What is left names the college. */
const NOT_A_NAME = new Set(
  (
    "pg md ms mbbs neet ini cet inicet stipend stipends salary salaries pay paid fee fees structure cut off cutoff rank ranks closing " +
    "bond penalty seat seats leaving leave how much what which is are the in at of for per month monthly year yearly annual a an and or " +
    "to kitna kitni kitne kya hai milta milti milega ka ki ke me mein se 2023 2024 2025 2026 2027 college colleges medical government govt " +
    "private deemed university india residents resident junior jr doctor doctors student students admission counselling counseling quota " +
    "management nri total details list branch branches wise state best highest lowest top compare vs hostel tuition first second third " +
    "1st 2nd 3rd do does can i my get given gross net hand in-hand ctc amount new old structure institute sciences hospital cost costs charges " +
    "with without from by on under near which dnb drnb fnb diploma course courses"
  ).split(" "),
);

type College = { id: number; slug: string; name: string; state: string | null; ownership: string };

/** Colleges searched by their initials, as the name we hold spells them (with a place word, "jnmc wardha", one is left). */
export const COLLEGE_ACRONYM: Record<string, string> = {
  aiims: "all india institute of medical sciences", gmc: "government medical college", kgmu: "king george", kgmc: "king george",
  bhu: "banaras hindu", ims: "institute of medical sciences", amu: "aligarh muslim", mamc: "maulana azad", lhmc: "lady hardinge",
  ucms: "university college of medical sciences", vmmc: "vardhman mahavir", sgpgi: "sanjay gandhi postgraduate", sgpgims: "sanjay gandhi postgraduate",
  kmc: "kasturba medical college", cmc: "christian medical college", afmc: "armed forces medical college", mmc: "madras medical college",
  bmcri: "bangalore medical college", bmc: "bangalore medical college", igims: "indira gandhi institute of medical sciences",
  pmch: "patna medical college", nmch: "nalanda medical college", ipgmer: "ipgme", sskm: "ipgme", rgkar: "rg kar",
  nrs: "nil ratan sircar", gsmc: "seth gs medical", kem: "seth gs medical", bjmc: "bj medical", jnmc: "jawaharlal nehru medical college",
  grmc: "gajra raja", gmch: "government medical college and hospital", hims: "himalayan institute", srmc: "sri ramachandra",
  dmc: "dayanand medical college",
};

/**
 * A college named in full ("bangalore medical college", "sri ramachandra medical college"): the words before "medical
 * college" / "institute of medical sciences", one to three of them, as the start of a college's name. Tried before the
 * word match, which drops "medical" and "college" and so cannot tell Bangalore Medical College from every college in
 * Bangalore.
 */
/**
 * A college the search cannot mean (2026-11-12, found on the bot's live answers): "bj medical college pune" had been
 * answered as BJ Medical College, Ahmedabad, and "bharath medical college" as Viswabharathi, Kurnool. A city or state the
 * search names must be in the college's name or state, and a search that says "college" is never a hospital's.
 */
function fitsSearch(q: string, c: { name: string; state: string | null }, states: PgState[]): boolean {
  const where = fold(`${c.name} ${c.state ?? ""}`);
  const city = cityIn(q);
  if (city && !city.words.some((w) => where.includes(` ${fold(w).trim()} `))) return false;
  const st = stateIn(q, states);
  if (st && c.state && stateKey(st.name) !== stateKey(c.state)) return false;
  if (/\bcollege\b/i.test(q) && !/college|institute|university|school|aiims|jipmer|pgimer|academy/i.test(c.name)) return false;
  return true;
}

async function collegeByPhrase(q: string, states: PgState[] = [], level: "pg" | "ug" = "pg"): Promise<College | null> {
  const m = fold(q).match(/ ((?:[a-z]+ ){1,4})(medical college|institute of medical sciences|medical sciences|medical university)(?: ([a-z]{3,}))?/);
  if (!m) return null;
  const before = m[1].trim().split(" ").filter((w) => !NOT_A_NAME.has(w) || w === "government");
  // The word after the name, when it is a place ("government medical college nagpur"), narrows a common name.
  const after = m[3] && !NOT_A_NAME.has(m[3]) ? m[3] : "";
  const tries: { phrase: string; take: number }[] = [];
  // The longest name first: "seth gs medical college" is Seth GS, Mumbai, not GS Medical College, Hapur (2026-12-03).
  for (let take = Math.min(3, before.length); take >= 1; take--) {
    const head = `${before.slice(-take).join(" ")} ${m[2]}`;
    tries.push({ phrase: `${head}%`, take });
    if (after) tries.push({ phrase: `${head}% ${after}%`, take });
  }
  for (const { phrase, take } of tries) {
    const rows = (await db.execute(sql`
      SELECT i.id, i.slug, i.name, s.name AS state, i.ownership::text AS ownership,
             EXISTS (SELECT 1 FROM seat_options so JOIN courses co ON co.id = so.course_id
                      WHERE so.institute_id = i.id AND co.name !~* '^(DNB|DrNB|FNB|Diploma|PG Diploma)') AS mdms
        FROM institutes i LEFT JOIN states s ON s.id = i.state_id
       WHERE i.level = ${level} AND i.is_active AND i.slug IS NOT NULL
         AND lower(regexp_replace(i.name, '[^A-Za-z]+', ' ', 'g')) LIKE ${phrase}
       LIMIT 4`)) as unknown as (College & { mdms: boolean })[];
    // The place the search names after the name is the college's own (2026-11-26 audit: "government homeopathic medical
    // college jalgaon" matched the one in Kathua on the name alone).
    // A word left off the front must still be the college's (2026-12-10: "jss mysore medical college fees" had dropped
    // "jss" and been answered as the government Mysore Medical College, not JSS Medical College, Mysore).
    const dropped = before.slice(0, Math.max(0, before.length - take));
    const fit = rows.filter(
      (r) =>
        fitsSearch(q, r, states) &&
        (!after || fold(`${r.name} ${r.state ?? ""}`).includes(` ${after}`)) &&
        dropped.every((w) => w === "government" || nameFits(w, `${r.name} ${r.state ?? ""}`)),
    );
    const mdms = fit.filter((r) => r.mdms);
    const pick = mdms.length === 1 ? mdms[0] : fit.length === 1 ? fit[0] : null;
    if (pick) return { id: Number(pick.id), slug: pick.slug, name: pick.name, state: pick.state, ownership: pick.ownership };
  }
  return null;
}

/** What a hospital treats, not which hospital it is: dropped before a name is matched (2026-11-26 audit). */
const SPECIALTY_WORD = new Set(
  "plastic surgery surgical cardiac cardio heart cancer oncology onco eye eyes neuro ortho orthopaedic kidney child children women maternity dental trauma spine skin chest tb mental psychiatric".split(" "),
);
/**
 * A search word fits a college's name when a name word is that word, or the word with at most two letters more
 * ("bharath" for "bharat", "missions" for "mission") — never a longer word it only starts ("bharat" is not Bharatpur, "shah"
 * is not Shahdol: 2026-11-26 audit, "bharat medical college fees" and "mp shah medical college pg stipend").
 */
function nameFits(w: string, name: string): boolean {
  if (COLLEGE_ACRONYM[w]) return true;
  return fold(name).trim().split(" ").some((nw) => nw === w || (nw.startsWith(w) && nw.length - w.length <= 2));
}

async function collegeIn(q: string, states: PgState[], level: "pg" | "ug" = "pg"): Promise<College | null> {
  const byPhrase = await collegeByPhrase(q, states, level).catch(() => null);
  if (byPhrase) return byPhrase;
  const st = stateIn(q, states);
  let words = fold(q).trim().split(" ").filter((w) => w.length >= 2 && !NOT_A_NAME.has(w) && !SPECIALTY_WORD.has(w) && !/^\d+$/.test(w));
  if (st) words = words.filter((w) => !fold(st.name).includes(` ${w} `));
  if (!words.length || words.length > 5 || !words.some((w) => w.length >= 3)) return null;
  const like = (w: string): SQL =>
    COLLEGE_ACRONYM[w]
      ? sql`i.name ILIKE ${`%${COLLEGE_ACRONYM[w]}%`}`
      : w.length <= 3
          ? sql`i.name ~* ${`\\y${w}\\y`}`
          : sql`i.name ~* ${`\\y${w}`}`;
  const rows = (await db.execute(sql`
    SELECT i.id, i.slug, i.name, s.name AS state, i.ownership::text AS ownership,
           EXISTS (SELECT 1 FROM seat_options so JOIN courses co ON co.id = so.course_id
                    WHERE so.institute_id = i.id AND co.name !~* '^(DNB|DrNB|FNB|Diploma|PG Diploma)') AS mdms
      FROM institutes i LEFT JOIN states s ON s.id = i.state_id
     WHERE i.level = ${level} AND i.is_active AND i.slug IS NOT NULL AND ${sql.join(words.map(like), sql` AND `)}
     LIMIT 6`)) as unknown as (College & { mdms: boolean })[];
  const fit = rows.filter((r) => words.every((w) => nameFits(w, r.name)) && fitsSearch(q, r, states));
  const mdms = fit.filter((r) => r.mdms);
  const pick = mdms.length === 1 ? mdms[0] : fit.length === 1 ? fit[0] : null;
  return pick ? { id: Number(pick.id), slug: pick.slug, name: pick.name, state: pick.state, ownership: pick.ownership } : null;
}

const branchIn = (q: string) => CLINICAL.find((c) => c.re.test(q)) ?? null;

/**
 * A rule's words cut to a length without breaking a word (2026-11-26 audit: "…After the course starts, the R", "Choice 4 q"):
 * the whole text when short, else up to its last full sentence that fits, else its last whole word and "…".
 */
function clip(text: string, max: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const head = t.slice(0, max);
  const sentence = head.match(/^.*[.;](?=\s|$)/)?.[0];
  if (sentence && sentence.length >= max * 0.5) return sentence.replace(/;$/, ".");
  return `${head.replace(/\s+\S*$/, "").replace(/[\s,;:(–-]+$/, "")}…`;
}

/* ------------------------------------------------------------------- builders --- */

/**
 * A college's service bond from the official 2026-27 documents, in the college page's own order (2026-11-26 audit: the
 * answers quoted the listing's "1 year, ₹50 lakh" at Bangalore Medical College while Karnataka's own rules say 3 years,
 * ₹25–50 lakh, and "1 year, ₹20 lakh" at Delhi's state hospitals where Delhi's documents set no bond): the college's own
 * official row; else, for a state government college that is not a central institution, the state's government bond;
 * null when neither is read — the listing's line is used then, said to be the listing.
 */
async function officialBondCheck(c: College): Promise<string | null> {
  const [row, state] = await Promise.all([
    getOfficialCollegeBond(c.slug).catch(() => null),
    c.state ? getOfficialStateByName(c.state).catch(() => null) : Promise.resolve(null),
  ]);
  if (row && row.status !== "not_verified") {
    const own =
      OWN_BOND_TEXT[row.ourId] ??
      (row.status === "none_in_official_documents" || noOwnBond(row)
        ? "no service bond of its own (0 years)"
        : [row.years ? `${row.years} year${row.years === 1 ? "" : "s"}` : null, row.amount ? `${money(row.amount)} if not served` : null].filter(Boolean).join(", ") || null);
    // The session field can carry the researchers' words about the document ("…only its FRA fee proposal is on the site"):
    // only its year is printed.
    const year = row.session?.match(/20\d\d-\d\d/)?.[0];
    return own ? `Service bond: ${own}, from the college's own ${year ? `${year} ` : ""}documents.` : null;
  }
  if (!state || c.ownership !== "government" || isCentralInstitution(c.name)) return null;
  const g = govtBond(state);
  if (g.flag === "lead") return null;
  if (g.flag === "not_notified") return `Service bond: ${state.state} has not notified a government service bond for this batch yet.`;
  if (g.zero) return `Service bond: none (0 years) — none is stated in ${state.state}'s own 2026-27 documents.`;
  const parts = [serviceYears(g), rangeText(g.min, g.max) ? `${rangeText(g.min, g.max)} if not served` : null].filter(Boolean);
  return parts.length ? `Service bond: ${parts.join(", ")}, under ${state.state}'s own 2026-27 rules for its government colleges.` : null;
}

function bondChecks(t: SeatTerms | undefined, official?: string | null): string[] {
  if (!t && !official) return [];
  const out: string[] = [];
  if (official) out.push(official);
  // No official figure: the counselling listing's bond years and amount are never quoted (owner, 2026-11-28) — what to ask.
  else out.push("Whether your seat carries a service bond, for how many years and what it costs if you do not serve it, in writing: no official 2026-27 figure is published for it.");
  // The listing's seat-leaving terms are never quoted (2026-11-25, lib/officialLeaving.ts): no official 2026 document backs
  // them. The question to ask is said instead.
  out.push("What leaving the seat costs under the counselling's own 2026-27 rules, round by round, before you join.");
  if (t?.hostelMin) out.push(`Hostel: ${inr(t.hostelMin)}${t.hostelMax && t.hostelMax !== t.hostelMin ? ` – ${inr(t.hostelMax)}` : ""}${t.hostelPeriod ? ` a ${t.hostelPeriod}` : ""}${t.hostelMess ? ", mess included" : ""}.`);
  return out;
}

/**
 * A college whose 2026-27 fee notice is not out: the fee as listed for last year's counselling, per quota, as the brackets
 * with * its own page shows (lib/chance.ts approxFeeFor) — never as an exact 2026-27 figure.
 */
async function listedFees(c: College, label: string, q: string, quotaAsked: RegExp | null, terms: SeatTerms[]): Promise<Draft | null> {
  // A listing figure under a tenth of the same quota's middle is a slip, not a fee (2026-11-12 audit: Rohilkhand's UP
  // private open seats read "under ₹1 L to ₹20–30 L" from one junk row) — the PG fee pages' † rule, applied here too.
  const rows = (await db.execute(sql`
    WITH f AS (
      SELECT q.label AS quota, so.fee_inr AS fee
        FROM seat_options so JOIN quotas q ON q.id = so.quota_id
       WHERE so.institute_id = ${c.id} AND so.fee_inr >= 1000),
    m AS (SELECT quota, percentile_cont(0.5) WITHIN GROUP (ORDER BY fee) AS med FROM f GROUP BY quota)
    SELECT f.quota, MIN(f.fee)::int AS lo, MAX(f.fee)::int AS hi
      FROM f JOIN m USING (quota)
     WHERE f.fee >= m.med / 10
     GROUP BY f.quota ORDER BY MIN(f.fee) LIMIT 6`)) as unknown as { quota: string; lo: number; hi: number }[];
  const list = quotaAsked ? rows.filter((r) => quotaAsked.test(r.quota)) : rows;
  if (!list.length) return null;
  const band = (r: { lo: number; hi: number }) => {
    const a = approxFeeFor(r.lo, null);
    const b = approxFeeFor(r.hi, null);
    return a && b && a !== b ? `${a} to ${b} (by branch)` : a;
  };
  const first = list[0];
  if (!band(first)) return null;
  const main = terms.find((t) => t.family === "state") ?? terms.find((t) => t.family === "aiq") ?? terms[0];
  const officialBond = await officialBondCheck(c);
  const listedBond = false; // the listing's bond is never quoted (2026-11-28)
  return {
    page: `/md-ms-india/colleges/${c.slug}`,
    kind: "college-fee-listed",
    lead: `${label}${c.state ? ` (${c.state})` : ""} has not published its 2026-27 PG fee yet; as listed for last year's counselling, its ${first.quota} seats cost ${band(first)}.`,
    pointsTitle: "Fees as listed for last year's counselling:",
    points: list.slice(0, 4).map((r) => `${r.quota}: ${band(r)}.`),
    checks: [...bondChecks(main, officialBond), "Ask the college for its 2026-27 fee notice, and what hostel and deposits add, before you pay."],
    source: `fees as listed for last year's counselling, shown as approximate brackets (*); the college's 2026-27 notice is awaited${listedBond ? `; ${CAVEAT}` : officialBond ? "; the service bond: the official 2026-27 documents" : ""}.`,
    what: `fee, stipend and seat table for ${label}`,
    predictor: true,
  };
}

async function college(c: College, q: string): Promise<Draft | null> {
  const nm = collegeName(c.name);
  const label = nm.place && !nm.short.toLowerCase().includes(nm.place.toLowerCase()) ? `${nm.short}, ${nm.place}` : nm.short;
  const [stipend, fees, terms, ownStipend, stateStipendRule] = await Promise.all([
    db.execute(sql`
      SELECT f.stipend_y1_inr AS y1, f.stipend_y2_inr AS y2, f.stipend_y3_inr AS y3, f.year
        FROM fees f WHERE f.institute_id = ${c.id} AND f.level = 'pg' AND f.stipend_y1_inr > 0 AND f.stipend_periodicity = 'per_month'
       ORDER BY f.year DESC NULLS LAST, f.stipend_y1_inr DESC LIMIT 1`),
    // Each end of a range names its branch (one row is one seat — 2026-12-10: "JSS Mysore's PG fee starts at ₹10,000"
    // was its pre-clinical management seats, while its clinical seats cost lakhs).
    db.execute(sql`
      WITH x AS (
        SELECT q.label AS quota, co.name AS course, f.fee_inr AS fee, f.fee_label AS label, f.fee_periodicity AS period
          FROM fees f LEFT JOIN quotas q ON q.id = f.quota_id LEFT JOIN courses co ON co.id = f.course_id
         WHERE f.institute_id = ${c.id} AND f.level = 'pg' AND f.fee_source IS NOT NULL AND f.fee_inr > 0
           AND f.fee_periodicity IN ('per year', 'first year')),
      g AS (SELECT quota, period, MIN(fee)::int AS lo, MAX(fee)::int AS hi, MAX(label) AS label FROM x GROUP BY quota, period)
      SELECT g.*,
             (SELECT array_agg(DISTINCT x.course) FROM x WHERE x.quota IS NOT DISTINCT FROM g.quota AND x.period = g.period AND x.fee = g.lo) AS lo_courses,
             (SELECT array_agg(DISTINCT x.course) FROM x WHERE x.quota IS NOT DISTINCT FROM g.quota AND x.period = g.period AND x.fee = g.hi) AS hi_courses
        FROM g ORDER BY g.lo, (g.quota ILIKE '%service%'), g.quota LIMIT 4`),
    getCollegeSeatTerms(c.slug).catch(() => [] as SeatTerms[]),
    getOfficialCollegeStipend(c.slug).catch(() => null),
    c.state ? getOfficialStipendState(c.state).catch(() => null) : Promise.resolve(null),
  ]);
  const listedRow = (stipend as unknown as { y1: number; y2: number | null; y3: number | null }[])[0];
  const f = fees as unknown as {
    quota: string | null; lo: number; hi: number; label: string | null; period: string;
    lo_courses: string[] | null; hi_courses: string[] | null;
  }[];
  const branches = (list: string[] | null) => {
    const l = (list ?? []).filter(Boolean).sort();
    if (!l.length) return "";
    return l.length <= 2 ? l.join(" and ") : `${l.slice(0, 2).join(", ")} and ${l.length - 2} more`;
  };
  const per = (period: string) => (period === "first year" ? "in year 1" : "a year");
  const main = terms.find((t) => t.family === "state") ?? terms.find((t) => t.family === "aiq") ?? terms[0];
  const tStipend = main?.stipend?.[0] ? main.stipend : null;
  // The stipend in the same order as the college page (2026-11-25: this answer called the listing's figure "what the college
  // publishes" — Goa Medical College ₹80,000 against its own notice's ₹60,000): the college's own official row; then, for a
  // state government college, the state's official government rate; then the listing, said to be the listing.
  const govtRate = stateStipendRule?.state.govt;
  const own = ownStipend && ownStipend.status.startsWith("official") && ownStipend.y[0] ? ownStipend : null;
  const useState =
    !own && !!govtRate?.y[0] && (govtRate.kind === "figures" || govtRate.kind === "disclosure") &&
    c.ownership === "government" && !isCentralInstitution(c.name);
  const sy: [number | null, number | null, number | null] = own
    ? own.y
    : useState
      ? govtRate!.y
      : [listedRow?.y1 ?? tStipend?.[0] ?? null, listedRow?.y2 ?? tStipend?.[1] ?? null, listedRow?.y3 ?? tStipend?.[2] ?? null];
  const noStipend = !own && ownStipend?.status === "states_no_stipend";
  const y1 = noStipend ? null : sy[0];
  const stipendFrom = own
    ? own.status === "official_2026_27" ? "the college's own 2026-27 notice" : "the latest stipend sheet the college published"
    : useState
      ? `${c.state}'s 2026-27 rate for government colleges`
      : "as listed for the counselling, not an official notice";
  const asksFee = /fee|cost|tuition/i.test(q);
  // An entry named NBEMS's way, ending in a PIN code, is a DNB / NBE-diploma hospital (2026-12-03: Chandan Hospital,
  // Lucknow and General Hospital, Panchkula were called "MD/MS"). Only for the listing's figure: a state's government rate
  // or the college's own document is the MD/MS rate (Guru Gobind Singh, Faridkot's NBEMS entry).
  const nationalBoard = /-\s?\d{6}\s*$/.test(c.name);
  if (!y1 && !f.length) return null;
  // A fee question is answered with a fee, never with the stipend ("fees of afmc pune"); a management or NRI fee
  // question only with that quota's fee.
  const quotaAsked = /\bnri\b/i.test(q) ? /nri/i : /management|mgmt|paid/i.test(q) ? /management|mgmt|paid|institutional|self/i : null;
  if (asksFee && !f.length) return listedFees(c, label, q, quotaAsked, terms);
  if (asksFee && quotaAsked && !f.some((r) => quotaAsked.test(r.quota ?? ""))) return null;

  const points: string[] = [];
  if (noStipend) points.push("The college's own documents state that it pays no stipend.");
  if (y1) {
    const [, y2, y3] = sy;
    points.push(`Stipend, year 1: ${inr(y1)} a month${y2 ? `; year 2: ${inr(y2)}` : ""}${y3 ? `; year 3: ${inr(y3)}` : ""} — ${stipendFrom}.`);
  }
  for (const r of f) {
    const lb = branches(r.lo_courses);
    const hb = branches(r.hi_courses);
    const range =
      r.hi !== r.lo
        ? `${inr(r.lo)}${lb ? ` (${lb})` : ""} to ${inr(r.hi)}${hb ? ` (${hb})` : ""}`
        : `${inr(r.lo)}${lb && (r.lo_courses?.length ?? 0) <= 2 ? ` (${lb})` : ""}`;
    points.push(`${r.quota ?? "Fee"}: ${range} ${per(r.period)}${/tuition/i.test(r.label ?? "") ? ", tuition alone" : ""} — the college's 2026-27 notice.`);
  }
  // The whole range, each end with its branch and seat: the cheapest seat and the dearest one.
  const service = (r: { quota: string | null }) => /service/i.test(r.quota ?? "");
  const top = f.reduce<(typeof f)[number] | null>(
    (a, r) => (!a || r.hi > a.hi || (r.hi === a.hi && service(a) && !service(r)) ? r : a),
    null,
  );
  const seat = (quota: string | null) => {
    const w = quotaWords(quota ?? "state");
    return `${/^[aeiou]|^nri\b/i.test(w) ? "an" : "a"} ${w} seat`;
  };
  const more = (list: string[] | null) => branches(list).replace(/and (\d+) more$/, (_, n) => `and ${n} more branch${n === "1" ? "" : "es"}`);
  const lowEnd = f[0]
    ? `${inr(f[0].lo)} ${per(f[0].period)}${branches(f[0].lo_courses) ? ` for ${more(f[0].lo_courses)}` : ""} on ${seat(f[0].quota)}`
    : "";
  const highEnd =
    top && (top.hi !== f[0].lo || top !== f[0])
      ? `${inr(top.hi)} ${per(top.period)}${branches(top.hi_courses) ? ` for ${more(top.hi_courses)}` : ""} on ${seat(top.quota)}`
      : "";
  const feeRange = highEnd ? `runs from ${lowEnd} to ${highEnd}` : `is ${lowEnd}`;

  const lead =
    (asksFee || !y1) && f.length
      ? `At ${label}${c.state ? ` (${c.state})` : ""}, the 2026-27 PG fee ${feeRange}${y1 ? `; the stipend is ${inr(y1)} a month in the first year` : ""}.`
      : `At ${label}${c.state ? ` (${c.state})` : ""}, a first-year ${nationalBoard && !own && !useState ? "DNB" : "MD/MS"} resident's stipend is ${inr(y1)} a month (${stipendFrom})${f.length ? `, and the 2026-27 fee ${feeRange}` : ""}.`;
  const [compareState, officialBond] = await Promise.all([c.state ? getStateStipend(c.state).catch(() => null) : Promise.resolve(null), officialBondCheck(c)]);
  const listedBond = false; // the listing's bond is never quoted (2026-11-28)
  return {
    page: `/md-ms-india/colleges/${c.slug}`,
    kind: "college",
    lead,
    pointsTitle: "The figures, with where each comes from:",
    points,
    checks: [...bondChecks(main, officialBond), "Ask the college whether the stipend is paid from month one, and what is deducted from it."],
    source: [
      f.length ? "the college's own 2026-27 fee notice" : null,
      y1 ? `the stipend: ${stipendFrom}` : null,
      listedBond ? CAVEAT : officialBond ? "the service bond: the official 2026-27 documents" : null,
    ].filter(Boolean).join("; ") + ".",
    compare:
      compareState && y1
        ? `For comparison, the median first-year stipend as listed for the counselling across ${compareState.colleges} PG colleges in ${c.state} is ${inr(compareState.median)} a month${compareState.govtMedian ? ` (government colleges ${inr(compareState.govtMedian)})` : ""}.`
        : undefined,
    what: `fee, stipend and seat table for ${label}`,
    predictor: true,
  };
}

/** "₹77,662, ₹80,050 and ₹82,441 in years 1–3" — a state's official government rate in words. */
function govtRateWords(g: GovtStipend): string | null {
  const ys = g.y.map((v, i) => (v ? `${inr(v)} in year ${i + 1}` : null)).filter(Boolean) as string[];
  if (!ys.length) return null;
  const list = ys.length > 1 ? `${ys.slice(0, -1).join(", ")} and ${ys[ys.length - 1]}` : ys[0];
  return `${list.replace(" in year", " a month in year")}${g.kind === "basic" ? ", as basic pay with DA and allowances on top" : ""}`;
}

/** A state's official government-college bond in words, from its own 2026-27 rules; null when there is no figure. */
async function officialBondLine(state: string): Promise<string | null> {
  const off = await getOfficialStateByName(state).catch(() => null);
  if (!off) return null;
  const g = govtBond(off);
  if (g.flag === "not_notified") return `${state} has not notified a government service bond for the 2026-27 batch yet.`;
  if (g.flag === "lead") return null;
  const parts = [serviceYears(g), rangeText(g.min, g.max) ? `${rangeText(g.min, g.max)} if not served` : null].filter(Boolean);
  if (g.zero) return `Government colleges here carry no service bond (0 years): none is stated in the state's own 2026-27 documents.${zeroException(off) ? ` ${zeroException(off)}` : ""}`;
  return parts.length ? `Government colleges here bind you to ${parts.join(", ")}${bindsAiq(off) ? ", All India Quota seats included" : ""} (the state's own 2026-27 rules).` : null;
}

/**
 * A state's PG stipend: its own order where read (lib/officialStipend.ts, 2026-11-16) — the government rate, private
 * colleges' own figures, NMC's at-par rule — else the listing's medians, labelled as such.
 */
async function stateStipend(st: PgState): Promise<Draft | null> {
  const off = await getOfficialStipendState(st.name).catch(() => null);
  if (off) {
    const g = off.state.govt;
    const rate = govtRateWords(g);
    const own = off.colleges.filter((c) => hasOwnStipend(c) && c.y[0]).sort((a, z) => (z.y[0] ?? 0) - (a.y[0] ?? 0));
    const bondLine = await officialBondLine(st.name);
    return {
      page: `/md-ms-india/stipend/${st.slug}`,
      kind: "state-stipend",
      lead: rate
        ? `In ${st.name}, government colleges pay MD/MS residents ${rate}, ${g.label ? "per the state counselling authority's prospectus" : g.kind === "disclosure" ? "as an official government-college document gives it" : "under the state's own order"}.`
        : g.kind === "formula" && g.asWritten
          ? // "Formula, no rupee total in the orders." (West Bengal) is the research file's note, not the order's words.
            /^formula\b|no rupee/i.test(g.asWritten.trim())
            ? `In ${st.name}, the state's order sets the government-college PG stipend by a formula and prints no rupee total; ask the college what it pays in each year, in writing.`
            : `In ${st.name}, the state's order sets the government-college PG stipend by a formula: ${g.asWritten.split(/(?<=\.)\s/)[0]}`
          : `${st.name} has no official order with the government-college rupee figure; ask the college what it pays in each year, in writing.`,
      pointsTitle: "Private and deemed colleges:",
      points: [
        ...(own.length ? [`Their own published figures, year 1: ${own.slice(0, 3).map((c) => `${collegeName(c.name).short} ${inr(c.y[0])}`).join(", ")}.`] : []),
        "NMC's PGMER-2023 (regulation 5.4) requires every college to pay PG students at par with the state's government colleges.",
      ],
      checks: [...(bondLine ? [bondLine] : []), "Whether the stipend is paid from month one, and what is deducted from it.", "Income tax is deducted at source, so the amount credited is lower."],
      source: `${st.name}'s own stipend order and each college's own document, 2026-27${bondLine ? "; the state's own bond rules" : ""}.`,
      what: `${st.name} official stipend, college by college`,
    };
  }
  const [s, bond, all] = await Promise.all([getStateStipend(st.name).catch(() => null), getBondByState().catch(() => null), getStipends().catch(() => null)]);
  if (!s) return null;
  const b: BondState | undefined = bond?.states.find((x) => x.state === st.name);
  const ranked = all ? [...all.states].sort((a, z) => (z.govtMedian ?? z.median) - (a.govtMedian ?? a.median)) : [];
  const pos = ranked.findIndex((x) => x.state === st.name);
  const top = s.list.slice(0, 3);
  return {
    page: `/md-ms-india/stipend/${st.slug}`,
    kind: "state-stipend",
    lead: `In ${st.name}, the median first-year PG stipend is ${inr(s.median)} a month across ${s.colleges} colleges as listed for the counselling${s.govtMedian ? `; government colleges pay a median of ${inr(s.govtMedian)}` : ""}${s.privateMedian ? ` and private/deemed colleges ${inr(s.privateMedian)}` : ""}.`,
    pointsTitle: "How it runs:",
    points: [
      ...(s.y2Median ? [`Year 2: median ${inr(s.y2Median)} a month${s.y3Median ? `; year 3: ${inr(s.y3Median)}` : ""}.`] : []),
      `Range: ${inr(s.min)} to ${inr(s.max)} a month, college to college.`,
      ...(top.length ? [`Highest published: ${top.map((c) => `${collegeName(c.name).short} ${inr(c.y1)}`).join(", ")}.`] : []),
    ],
    checks: [
      // The listing's bond count and figures are never quoted (owner, 2026-11-28): what to ask instead.
      ...(b && b.govt.colleges ? ["Whether your seat carries a service bond, for how many years and what it costs if you do not serve it, in writing."] : []),
      "Income tax is deducted at source on the stipend, so the amount credited is lower.",
    ],
    source: "the stipend as listed for the counselling (not an official notice), its latest year.",
    compare:
      all && pos >= 0
        ? `For comparison, the national median is ${inr(all.median)} a month; ${st.name} is ${pos === 0 ? "the highest" : `number ${pos + 1}`} of ${ranked.length} states by its government colleges' median.`
        : undefined,
    what: `${st.name} college-by-college stipend table`,
  };
}

async function nationalStipend(): Promise<Draft | null> {
  const off = await getOfficialStipend().catch(() => null);
  const ranked = (off?.states ?? []).filter((x) => x.govt.y[0] && (x.govt.kind === "figures" || x.govt.kind === "disclosure")).sort((a, z) => (z.govt.y[0] ?? 0) - (a.govt.y[0] ?? 0));
  if (off && ranked.length >= 3) {
    const basic = off.states.filter((x) => x.govt.kind === "basic").map((x) => x.state);
    return {
      page: "/md-ms-india/stipend",
      kind: "stipend",
      lead: `Under each state's own order, government colleges pay MD/MS residents from ${inr(ranked[ranked.length - 1].govt.y[0])} to ${inr(ranked[0].govt.y[0])} a month in year 1; ${ranked[0].state} pays the most.${basic.length ? ` ${basic.join(", ")} print basic pay only, with DA and allowances on top.` : ""}`,
      pointsTitle: "Highest government rates, year 1:",
      points: ranked.slice(0, 3).map((x) => `${x.state}: ${inr(x.govt.y[0])} a month${x.govt.y[2] ? `, ${inr(x.govt.y[2])} by year 3` : ""}`),
      checks: [
        "Private colleges must pay at par with the state's government colleges (NMC, PGMER-2023 regulation 5.4); ask the college what it actually pays.",
        "Whether the state binds you to a service bond after the course, and what breaking it costs.",
        "Income tax is deducted at source, so the credited amount is lower.",
      ],
      source: "each state's own stipend order, 2026-27, and NMC's regulations.",
      compare: "AIIMS, JIPMER and PGIMER admit through INI-CET and pay residents a salary on the central pay matrix, so they are not in NEET PG stipend lists.",
      what: "official state-wise and college-wise stipend",
    };
  }
  const all = await getStipends().catch(() => null);
  if (!all) return null;
  const states = [...all.states].sort((a, z) => (z.govtMedian ?? z.median) - (a.govtMedian ?? a.median)).slice(0, 3);
  return {
    page: "/md-ms-india/stipend",
    kind: "stipend",
    lead: `The median first-year MD/MS stipend in India is ${inr(all.median)} a month across ${n(all.colleges)} MD/MS colleges as listed for the counselling${all.govtMedian ? ` — government colleges ${inr(all.govtMedian)}` : ""}${all.privateMedian ? `, private and deemed ${inr(all.privateMedian)}` : ""}.`,
    pointsTitle: "Where it is highest (government colleges' median):",
    points: states.map((s) => `${s.state}: ${inr(s.govtMedian ?? s.median)} a month (${s.colleges} colleges)`),
    checks: ["Whether the state binds you to a service bond after the course, and what breaking it costs.", "Whether the stipend rises in years 2 and 3, and whether it is paid from month one.", "Income tax is deducted at source, so the credited amount is lower."],
    source: "the monthly stipend as listed for the counselling (not an official notice), its latest year; each state's official rate is on its stipend page.",
    compare: "AIIMS, JIPMER and PGIMER admit through INI-CET and pay residents a salary on the central pay matrix, so they are not in NEET PG stipend lists.",
    what: "state-wise and college-wise stipend table",
  };
}

/** A state's bond from its own 2026-27 rules where read (lib/officialBond.ts), else the listing's, labelled as such. */
async function bond(st: PgState | null): Promise<Draft | null> {
  const official = await getOfficialBond().catch(() => null);
  const os = st && official ? official.states.find((x) => x.state === st.name) : undefined;
  if (os) {
    const g = govtBond(os);
    const own = official!.colleges.filter((c) => c.state === os.state);
    const ownBond = own.filter(hasOwnBond);
    const rows = Array.isArray(os.data.seat_leaving) ? (os.data.seat_leaving as Record<string, unknown>[]).filter((r) => r && typeof r === "object") : [];
    const parts = [serviceYears(g), rangeText(g.min, g.max) ? `${rangeText(g.min, g.max)} if it is not served` : null].filter(Boolean);
    return {
      page: `/md-ms-india/bond/${os.slug}`,
      kind: "bond-state",
      lead:
        g.flag === "not_notified"
          ? `${os.state} has not notified a government service bond for the 2026-27 batch yet; its own rules still set what leaving a seat or the course costs.`
          : g.flag === "lead"
            ? // Only a lead in the state's own documents (Jharkhand): no figure — the listing's is never quoted (2026-11-28).
              `${os.state}'s own 2026-27 documents do not print the government-college bond, so no figure is quoted; ask the college or the state's counselling authority for it in writing. Its rules still set what leaving a seat costs.`
            : parts.length
              ? g.zero
                ? `In ${os.state}, government colleges carry no service bond (0 years): none is stated in the state's own 2026-27 documents. Its rules still set what leaving a seat costs.`
                : `In ${os.state}, government colleges bind MD/MS graduates to ${parts.join(", ")}, under the state's own 2026-27 rules.`
              : `${os.state}'s own 2026-27 rules set the government-college bond as printed on its bond page.`,
      points: [
        // Who the "no bond" leaves out, in the state's words (J&K: Ladakh candidates sign one).
        ...(zeroException(os) ? [zeroException(os)!] : []),
        ...(bindsAiq(os) ? ["The bond binds All India Quota seats in the state's government colleges too."] : []),
        ...rows
          .slice(0, 2)
          .map((r) => [clip(publicTerms(clean(String(r.when ?? ""))) ?? "", 90), clip(publicTerms(clean(String(r.government ?? ""))) ?? "", 220)] as const)
          .filter(([, text]) => !!text)
          .map(([when, text]) => (when ? `${when}: ${text}` : text)),
        ...(own.length ? [`Private and deemed colleges: ${ownBond.length} of ${own.length} print their own service bond${ownBond[0] ? `, e.g. ${collegeName(ownBond[0].name).short}` : ""}.`] : []),
      ],
      checks: ["Whether the bond is served in a government post (and paid) or only as a penalty.", "Whether original certificates are kept by the college until the course ends.", "The college's own course-leaving terms, in writing, before you pay."],
      source: `${os.state}'s own 2026-27 bulletin, orders and each college's own notice.`,
      what: `${os.state} official bond and seat-leaving rules`,
    };
  }
  if (!st && official && official.states.length >= 5) {
    const ranked = official.states.map((x) => ({ x, g: govtBond(x) })).filter((r) => r.g.max && r.g.flag !== "lead").sort((a, z) => (z.g.max ?? 0) - (a.g.max ?? 0));
    const ys = official.states.map((x) => govtBond(x)).filter((g) => g.years && !g.flag);
    const yMin = Math.min(...ys.map((g) => g.years!));
    const yMax = Math.max(...ys.map((g) => g.yearsMax ?? g.years!));
    return {
      page: "/md-ms-india/bond",
      kind: "bond",
      lead: `Under each state's own 2026-27 rules, a government-college PG bond runs ${yMin}–${yMax} years and costs up to ${money(ranked[0].g.max!)} (${ranked[0].x.state}) if you do not serve it.`,
      points: [
        `Highest: ${ranked.slice(0, 3).map((r) => `${r.x.state} ${money(r.g.max!)}`).join(", ")}.`,
        `States whose bond binds All India Quota seats too: ${official.states.filter(bindsAiq).map((x) => x.state).join(", ")}.`,
      ],
      checks: ["Your state's own rules for the bond and the seat-leaving terms, round by round.", "Whether the bond is a paid government posting or a penalty only.", "Whether the college keeps your original certificates."],
      source: "each state's own 2026-27 bulletin, orders and gazette.",
      what: "official state-wise bond and seat-leaving rules",
    };
  }
  // A state whose own rules are not read gets no answer: the counselling listing's bond figures are never quoted (owner,
  // 2026-11-28: "bond figures hum claim kie bina"). India as a whole: from the states' own rules only.
  if (st || !official) return null;
  const rows = official.states
    .filter((x) => x.slug !== "mcc")
    .map((x) => ({ x, g: govtBond(x) }))
    .filter((r) => !r.g.flag);
  const bonded = rows.filter((r) => !r.g.zero && (r.g.years || r.g.min));
  const byAmount = bonded.filter((r) => r.g.max).sort((a, z) => (z.g.max ?? 0) - (a.g.max ?? 0));
  if (!bonded.length) return null;
  return {
    page: "/md-ms-india/bond",
    kind: "bond",
    lead: `${bonded.length} of the ${rows.length} states whose own 2026-27 rules we hold bind government-college MD/MS graduates to a service bond${byAmount[0] ? `; the highest is ${inr(byAmount[0].g.max!)} if it is not served (${byAmount[0].x.state})` : ""}.`,
    points: [
      ...byAmount.slice(0, 3).map((r) => `${r.x.state}: ${[serviceYears(r.g), rangeText(r.g.min, r.g.max) ? `${rangeText(r.g.min, r.g.max)} if not served` : null].filter(Boolean).join(", ")}.`),
      "What leaving a seat costs is set by each counselling's own rules, round by round: MCC's for its seats, each state's for its own.",
    ],
    checks: ["Your state's own counselling notice for the bond and penalty in your year.", "Whether the bond is a paid government posting or a penalty only.", "Whether the college keeps your original certificates."],
    source: "each state's own 2026-27 bulletin, orders and gazette.",
    what: "official state-wise bond rules",
  };
}

async function marks(score: number): Promise<Draft | null> {
  const r = await scoreRange("pg", score);
  if (!r.ok) return null;
  const { year, outOf, rankMin, rankMax, candidates } = r.range;
  const d = await getLowRankClinical().catch(() => null);
  const last = d ? (d.runningRound ? d.years[0] : d.years[d.years.length - 1]) : null;
  const reach = (fam: "aiq" | "deemed") =>
    d && last ? d.rows.filter((x) => (x.cuts[last]?.[fam]?.rank ?? 0) >= rankMax).map((x) => x.branch) : [];
  const aiq = reach("aiq");
  const deemed = reach("deemed");
  return {
    page: "/neet-pg-marks-vs-rank",
    kind: "marks",
    lead: `A score of ${score} out of ${outOf} in NEET PG ${year} was rank ${n(rankMin)}${rankMax !== rankMin ? ` – ${n(rankMax)}` : ""}${candidates ? ` (${n(candidates)} candidates had exactly this score)` : ""}.`,
    pointsTitle: last ? `Where a rank like that went in ${last} (last rank admitted, over three or more colleges):` : undefined,
    points: last
      ? [
          aiq.length ? `All India Quota, government seats (open category): ${aiq.join(", ")}.` : "All India Quota government seats in the clinical branches closed before this rank.",
          deemed.length ? `Deemed universities' paid seats: ${deemed.join(", ")}.` : "Deemed universities' paid clinical seats closed before this rank.",
          "State quota, management and NRI seats are filled by each state's own counselling and close at their own ranks.",
        ]
      : undefined,
    checks: ["Your category and domicile — they change which seats count for you.", "Which round: the later rounds reach further down the list.", "The fee and bond of each seat before you put it in your choices."],
    source: `NBEMS's NEET PG ${year} result (score and rank of every candidate); MCC's published allotment results.`,
    what: "marks vs rank table for every score",
    predictor: true,
  };
}

function branch(row: ClinicalRow, d: NonNullable<Awaited<ReturnType<typeof getLowRankClinical>>>): Draft {
  const last = d.runningRound ? d.years[0] : d.years[d.years.length - 1];
  const now = d.years[d.years.length - 1];
  const c = row.cuts[last] ?? {};
  const cn = now !== last ? row.cuts[now] ?? {} : {};
  const sc = (x?: { score: number | null; outOf: number | null }) => (x?.score != null ? ` (score ${x.score}/${x.outOf})` : "");
  const name = row.slug?.startsWith("ms-") ? `MS ${row.branch}` : `MD ${row.branch}`;
  const points: string[] = [];
  if (c.aiq) points.push(`All India Quota, government seats, open category, ${last}: last admitted AIR ${n(c.aiq.rank)}${sc(c.aiq)}, over ${c.aiq.colleges} colleges.`);
  if (c.deemed) points.push(`Deemed universities' paid seats, ${last}: AIR ${n(c.deemed.rank)}${sc(c.deemed)}.`);
  if (c.dnb) points.push(`DNB, open, ${last}: AIR ${n(c.dnb.rank)}${sc(c.dnb)}.`);
  if (cn.aiq || cn.deemed) points.push(`${now} ${d.runningRound ?? ""} so far: ${[cn.aiq ? `AIQ AIR ${n(cn.aiq.rank)}` : null, cn.deemed ? `deemed paid AIR ${n(cn.deemed.rank)}` : null].filter(Boolean).join(", ")}.`.replace("  ", " "));
  return {
    page: row.slug ? `/md-ms-india/branches/${row.slug}` : "/neet-pg-cutoff",
    kind: "branch",
    lead: c.aiq
      ? `${name}: in ${last} the last All India Quota government seat (open category) went to AIR ${n(c.aiq.rank)}${sc(c.aiq)}${c.deemed ? `, and deemed universities' paid seats went down to AIR ${n(c.deemed.rank)}` : ""}.`
      : `${name}: in ${last}, deemed universities' paid seats went down to AIR ${n(c.deemed?.rank)}${sc(c.deemed)}.`,
    pointsTitle: "Round by round, MCC's own results:",
    points,
    checks: ["Your category and state quota — state counselling seats close at their own ranks.", "The fee and bond of a deemed or management seat before you choose it.", "Which round to aim for, and whether to hold a seat or upgrade."],
    source: "MCC's published allotment results; scores from NBEMS's result. Each rank is the last admitted over three or more colleges.",
    what: `${name} cut off, seats and colleges page`,
    predictor: true,
  };
}

async function lowScore(): Promise<Draft | null> {
  const d = await getLowRankClinical().catch(() => null);
  if (!d) return null;
  const last = d.runningRound ? d.years[0] : d.years[d.years.length - 1];
  const deep = d.rows
    .map((r) => ({ r, c: r.cuts[last]?.deemed }))
    .filter((x) => x.c)
    .sort((a, b) => (b.c?.rank ?? 0) - (a.c?.rank ?? 0));
  if (!deep.length) return null;
  const med = d.rows.find((r) => r.branch === "General Medicine")?.cuts[last]?.deemed;
  return {
    page: "/neet-pg-low-score-clinical-branches",
    kind: "low-score",
    lead: `Yes, at a low rank a clinical branch is still possible — on paid seats. In ${last}, MD General Medicine on deemed universities' paid seats went to AIR ${n(med?.rank)}${med?.score != null ? ` (score ${med.score}/${med.outOf})` : ""}, out of ${n(d.ranked[last])} ranked.`,
    pointsTitle: `Deepest clinical seats in ${last} (deemed paid, last admitted over three or more colleges):`,
    points: deep.slice(0, 6).map((x) => `${x.r.branch}: AIR ${n(x.c?.rank)}${x.c?.score != null ? ` (score ${x.c.score}/${x.c.outOf})` : ""}`),
    checks: ["The fee for all three years — paid seats cost far more than government seats.", "State management and NRI quotas, which each state fills in its own counselling.", "Which round: the widest ranks come in round 3 and the stray round."],
    source: "MCC's published allotment results; scores from NBEMS's result.",
    what: "table of every clinical branch, rank and score",
    predictor: true,
  };
}

async function seats(): Promise<Draft | null> {
  const [s, m] = await Promise.all([getPgStatistics().catch(() => null), getSeatMatrixOverview().catch(() => null)]);
  if (!s?.scores.length) return null;
  const now = s.scores[s.scores.length - 1];
  const md = s.nmc.find((r) => r.type === "MD")?.seats ?? 0;
  const ms = s.nmc.find((r) => r.type === "MS")?.seats ?? 0;
  return {
    page: "/neet-pg-statistics",
    kind: "seats",
    lead: `India has ${n(md + ms)} MD/MS seats on NMC's register (${n(md)} MD, ${n(ms)} MS), for ${n(now.ranked)} candidates ranked in NEET PG ${now.year} — about ${((now.ranked) / (md + ms)).toFixed(1)} for every seat.`,
    points: [
      ...s.nmc.filter((r) => r.type !== "MD" && r.type !== "MS").map((r) => `${r.type}: ${n(r.seats)} seats in ${n(r.colleges)} colleges.`),
      ...(m ? [`MCC's ${m.year} counselling fills ${n(m.total)} of them: ${m.byMatrix.map((b) => `${n(b.seats)} ${MATRIX_LABEL[b.seatMatrix] ?? b.seatMatrix}`).join(", ")}.`] : []),
      ...s.kinds.map((k) => `${k.kind}: ${n(k.seats)} MD/MS seats.`),
    ],
    source: "NMC's college and course register; NBEMS's NEET PG result; MCC's seat matrix.",
    what: "NEET PG statistics page (seats by course and branch, rounds, scores)",
  };
}

/** PG fees in deemed universities or private colleges: the middle 80% and the median, per seat family. */
async function fees(q: string): Promise<Draft | null> {
  const deemed = /deemed/i.test(q);
  const band = (b: FeeBand) =>
    b.p10 === b.p90
      ? `${b.family}: ${inr(b.median)} a year (${n(b.colleges)} colleges).`
      : `${b.family}: ${inr(b.median)} a year in the middle; most between ${inr(b.p10)} and ${inr(b.p90)} (${n(b.colleges)} colleges).`;
  if (deemed) {
    const d = await getDeemedPg().catch(() => null);
    if (!d?.national.length) return null;
    const m = d.national.find((b) => b.family === "Management");
    return {
      page: "/md-ms-india/deemed-universities",
      kind: "fees-deemed",
      lead: m
        ? `An MD/MS paid seat in a deemed university costs ${inr(m.median)} a year in the middle, with most between ${inr(m.p10)} and ${inr(m.p90)} a year, across ${m.colleges} deemed universities.`
        : `MD/MS fees in deemed universities, across ${d.colleges.length} of them:`,
      points: d.national.filter((b) => b.median).map(band),
      checks: [
        "Whether the figure is a year's fee or the whole course — notices differ, and some print only the first year.",
        "Hostel, mess, caution deposit and university charges on top of tuition.",
        "MCC's deemed-university security deposit (₹2 lakh) and when it is refunded.",
      ],
      source: `fees the universities published${d.year ? ` (${d.year})` : ""} — a 2026-27 notice where one exists; the middle 80% is shown, never the extremes.`,
      what: "college-by-college deemed university fee table",
      predictor: true,
    };
  }
  const p = await getPrivatePgFees().catch(() => null);
  if (!p?.national.length) return null;
  const g = p.national.find((b) => /state|government/i.test(b.family));
  const m = p.national.find((b) => b.family === "Management");
  return {
    page: "/md-ms-india/private-college-fees",
    kind: "fees-private",
    lead: `In private medical colleges, an MD/MS ${g ? `state-quota seat costs ${inr(g.median)} a year in the middle` : "seat's fee depends on the quota"}${m ? `, and a management seat ${inr(m.median)} a year` : ""}.`,
    points: p.national.filter((b) => b.median).map(band),
    checks: ["The quota: the same branch can cost several times more on a management or NRI seat.", "Whether the figure is a year's fee or the whole course.", "Hostel, mess, deposits, and the bond or seat-leaving penalty the state sets."],
    source: `fees the colleges published${p.year ? ` (${p.year})` : ""} — a 2026-27 notice where one exists; the middle 80% is shown, never the extremes.`,
    what: "state-by-state private college fee table",
    predictor: true,
  };
}

function choice(q: string): Draft {
  const which = /stray/i.test(q) ? "Stray vacancy round" : /round ?3|third/i.test(q) ? "Round 3" : /round ?2|second/i.test(q) ? "Round 2" : /round ?1|first|free exit/i.test(q) ? "Round 1" : null;
  const rule = which ? ROUND_RULES.find((r) => r.round === which) : null;
  const dep = DEPOSITS.map((x) => `${x.who}: ₹${n(x.registration)} registration, ₹${n(x.deposit)} security deposit.`);
  return {
    page: "/neet-pg-choice-filling",
    kind: "choice",
    lead: rule
      ? `${rule.round} of MCC's NEET PG counselling: ${rule.leaving}`
      : "In MCC's NEET PG counselling, a round 1 seat can be left free, a round 2 seat costs the security deposit, and a round 3 seat cannot be resigned once joined.",
    points: rule ? [rule.choices, rule.upgrade] : ROUND_RULES.map((r) => `${r.round}: ${r.exit}. ${r.upgrade}`),
    checks: [...dep, "Each round needs fresh choice filling and locking — earlier rounds' choices do not count."],
    source: `MCC's ${SOURCES.bulletin.title} (${SOURCES.bulletin.date})${(rule?.sources ?? [])
      .filter((k) => k !== "bulletin")
      .map((k) => `; MCC's ${SOURCES[k].title} (${SOURCES[k].date})`)
      .join("")}.`,
    what: "round-by-round guide to choice filling, upgrades and free exit",
    predictor: true,
  };
}

/* ------------------------------------------------- a counselling's official site --- */

/** "jk neet pg website", "kea pg counselling portal", "neet pg official site": which site runs it. */
const WEBSITE = /\b(website|web site|official (site|page|portal)|portal|login|log in)\b/i;
const COUNSEL_WORDS = /\b(neet|pg|ug|mbbs|bds|md|ms|dnb|counsel\w*|admission|merit list|allotment|registration|choice filling|seat matrix)\b/i;
/** A counselling authority searched by its own name ("kea website", "bopee portal") — no exam word needed. */
const AUTHORITY_NAMED =
  /\b(kea|bopee|jkbopee|bceceb|bceceboard|pgmac|ugmac|wbmcc|bfuhs|hnbumu|amru|centac|uhsr|knruhs|kaloji|ntruhs|drntruhs|uhsap|acppgmec|acpugmec|medadmgujarat|upneet|mahacet|cet cell|jceceb|ojee|pgmcc|trmcc|tnmedicalselection|mcc|nbems|natboard)\b/i;
/** A college's or a university's own site is not a counselling's. */
const A_COLLEGE = /\b(college|institute|hospital|aiims|jipmer|pgimer|university)\b/i;
/** Words beside a branch's fee that name no college ("radiology course fees in private college"). */
const MONEY_FILLER = new Set(
  ("course courses programme program degree near only open category general gen unreserved obc sc st ews pwd ph seat " +
    "average approx approximate range rupees rs inr lakh lakhs crore cost costs charges amount kya kitna kitni hindi").split(" "),
);
const day = (iso: string | Date | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
};
const hostLabel = (u: string) => {
  try {
    const x = new URL(u);
    const path = x.pathname.replace(/\/+$/, "");
    return `${x.hostname.replace(/^www\./, "")}${path && path.length <= 30 ? path : ""}`;
  } catch {
    return u;
  }
};

/** "9 Nov 2026: Online registration…" — the board's name the alerts bar puts before a title is said once, above. */
const noticeLine = (x: { on: string; title: string }) => {
  // Only a name before the colon (no digits): "Round 2: result" keeps its words.
  const t = x.title.replace(/^[^:\d]{2,80}:\s*/, "").trim() || x.title;
  const d = day(x.on);
  return d ? `${d}: ${t}` : t;
};

const CHECKS = [
  "Register, fill choices and pay only on the official site — no agent, college office or \"direct admission\" contact can register you or hold a counselling seat.",
  "Dates move between rounds: the newest notice on the authority's own site is the final word.",
];

async function nationalSite(level: "pg" | "ug"): Promise<Draft> {
  const mcc = ALERT_SOURCES.find((s) => s.id === (level === "pg" ? "mcc-pg" : "mcc-ug"))!;
  const notes = (await getHubNotices(level, 60).catch((): Awaited<ReturnType<typeof getHubNotices>> => [])).filter((x) => x.where === "MCC").slice(0, 3);
  return {
    page: "/neet-counselling-updates",
    kind: "authority",
    lead:
      level === "pg"
        ? "NEET PG has two official websites: NBEMS (natboard.edu.in) conducts the exam — application, admit card and result — and MCC (mcc.nic.in) runs the All India Quota counselling, with the deemed and central universities' seats and DNB seats. Each state runs its own state-quota counselling on its own site."
        : "NEET UG has two official websites: NTA (neet.nta.nic.in) conducts the exam — application, admit card and result — and MCC (mcc.nic.in) runs the All India Quota counselling, with AIIMS, JIPMER and the deemed and central universities. Each state runs its own state-quota counselling on its own site.",
    link: { url: mcc.url, title: hostLabel(mcc.url) },
    pointsTitle: notes.length ? "MCC's latest notices:" : undefined,
    points: notes.map(noticeLine),
    checks: CHECKS,
    source: "the authorities' own sites.",
    what: `list of every official ${level === "pg" ? "NEET PG" : "NEET UG"} counselling notice`,
  };
}

/**
 * "haryana neet pg counselling", "manipur pg counselling", "uttarakhand mbbs counselling", "pgmcc odisha": the search is
 * the state's counselling itself — who runs it, where, its latest notices (2026-11-24: 2,500 impressions in ten days at
 * #9 with three clicks, and no builder answered them). Only when nothing else is asked: a date, a fee, a cut off, a
 * result, a counsellor or senior-resident counselling each have their own answer or none.
 */
const OTHER_ASK =
  /counsel+ors?\b|consultan|\bagents?\b|guidance|expert|\bbest\b|\btop\b|fee|cost|cut ?off|\brank|marks|score|stipend|bond|\bdates?\b|schedule|result|merit|allot|\bseats?\b|matrix|round|regist|document|eligib|senior resident|\bsr\b|\bss\b|super ?special|nursing|ayush|bams|bhms|\bmds\b|process|kaise|\bhow\b|\bwhat\b|\bwhen\b/i;
export function bareCounselling(q: string): boolean {
  if (WEBSITE.test(q) || OTHER_ASK.test(q) || A_COLLEGE.test(q)) return false;
  const medical = /\b(neet|pg|ug|mbbs|md|ms|medical)\b/i.test(q);
  // An authority by its own name needs a medical word too, unless it only ever runs medical counselling ("kea" alone is every exam KEA holds).
  return (/\bcounsel+ing\b/i.test(q) && medical) || (AUTHORITY_NAMED.test(q) && (medical || MEDICAL_ONLY.test(q)));
}
const MEDICAL_ONLY = /\b(pgmac|ugmac|wbmcc|pgmcc|trmcc|acppgmec|acpugmec|medadmgujarat|tnmedicalselection)\b/i;

async function authoritySite(q: string, states: PgState[]): Promise<Draft | null> {
  const bare = bareCounselling(q);
  if ((!WEBSITE.test(q) && !bare) || A_COLLEGE.test(q)) return null;
  if (!COUNSEL_WORDS.test(q) && !AUTHORITY_NAMED.test(q)) return null;
  const pgWords = /\b(pg|md|ms|dnb|pgmac|pget|post ?grad\w*)\b/i.test(q);
  const ugWords = /\b(mbbs|bds|ug|ugmac|under ?grad\w*)\b/i.test(q);
  const level: "pg" | "ug" = ugWords && !pgWords ? "ug" : "pg";
  // Every state with MD/MS colleges or an MBBS college on NMC's register (a state with none has no counselling of its own).
  const ugStates = await getCounselUgStates().catch((): Awaited<ReturnType<typeof getCounselUgStates>> => []);
  const places = [...states.map((s) => ({ name: s.name, slug: s.slug })), ...ugStates.filter((u) => !states.some((s) => stateKey(s.name) === stateKey(u.name)))];
  const st = stateIn(q, places);
  // "neet pg counselling" with no state is the whole country's counselling: the national answer is for a website search.
  if (bare && (!st || /\bmcc\b|all india|\baiq\b|central counsel/i.test(q))) return null;
  if (!st || /\bmcc\b|all india|\baiq\b|central counsel/i.test(q)) return nationalSite(level);

  const key = stateKey(st.name);
  let site: { url: string; who: string; when: string | null; checked: string | null } | null = null;
  if (level === "pg") {
    const z = (await pgNoticePages().catch((): Awaited<ReturnType<typeof pgNoticePages>> => [])).find((r) => stateKey(r.state) === key && (r.level ?? "pg") === "pg" && officialLink(r.page));
    // The portal's home, not the address its notices are read from (Rajasthan's and Haryana's `page` is an API).
    if (z) site = { url: portalHome(z.page), who: authorityLabel(z.authority), when: day(z.on), checked: null };
  }
  if (!site) {
    const a = await getStateAuthority(st.name).catch(() => null);
    if (a && (level === "ug" || a.scope === "UG and PG")) site = { url: a.url, who: a.authority, when: null, checked: a.checked };
  }
  if (!site && level === "ug") {
    const id = Object.entries(FEED_STATE).find(([, s]) => stateKey(s) === key)?.[0];
    const src = id ? ALERT_SOURCES.find((x) => x.id === id) : undefined;
    if (src) site = { url: src.url, who: src.label, when: null, checked: null };
  }
  if (!site) return null;

  const exam = level === "pg" ? "NEET PG" : "MBBS and BDS";
  const notes = await getStateNotices(st.name, level, 3).catch((): Awaited<ReturnType<typeof getStateNotices>> => []);
  const counsel = level === "pg" ? await getCounselPgStates().catch((): { name: string; slug: string }[] => []) : ugStates;
  const c = counsel.find((s) => stateKey(s.name) === key);
  const pg = states.find((s) => stateKey(s.name) === key);
  const page = c ? `/counselling/${level === "pg" ? "neet-pg" : "mbbs"}/${c.slug}` : level === "pg" && pg ? `/md-ms-india/states/${pg.slug}` : "/counselling";
  const mcc = ALERT_SOURCES.find((s) => s.id === (level === "pg" ? "mcc-pg" : "mcc-ug"))!;
  return {
    page,
    kind: "authority",
    lead: bare
      ? `${exam} counselling in ${st.name} for the state quota seats is run by ${site.who}, on its official site ${hostLabel(site.url)}.`
      : `The official website for ${exam} counselling in ${st.name} (the state quota seats) is ${hostLabel(site.url)}, run by ${site.who}.`,
    link: { url: site.url, title: hostLabel(site.url) },
    pointsTitle: notes.length ? `${site.who}'s latest notices:` : undefined,
    points: [
      ...notes.map(noticeLine),
      `The All India Quota seats in ${st.name}'s government colleges, and the deemed universities' seats, are filled by MCC instead: ${hostLabel(mcc.url)}.`,
    ],
    checks: CHECKS,
    source: site.when ? `${site.who}'s own site, as linked from its notice of ${site.when}.` : site.checked ? `${site.who}'s own site (checked ${site.checked}).` : `${site.who}'s own site.`,
    what: `${st.name} ${level === "pg" ? "NEET PG" : "MBBS"} counselling guide`,
  };
}

/* ---------------------------------------------------------------------- entry --- */

const STIPEND = /stipend|salary|\bpay\b|in hand|ctc/i;
const BOND = /\bbond\b|penalt|seat leaving|leav(e|ing) (the |my )?seat/i;
const CHOICE = /upgrad|freeze|float|choice fill|lock(ing)? (my )?choices|choice (list|order)|free exit|resign/i;
const MARKS = /\b(-?\d{2,3})\s*(marks?|score|no\.?|number)\b|\b(marks?|score)\s*(of\s*)?(-?\d{2,3})\b/i;
const SEATS = /how many (pg|md|ms|md ?\/ ?ms|post ?graduate)? ?seats|seats in india|total (pg|md|ms)? ?seats|statistic|how many candidates|candidates appeared/i;
const LOW = /low (score|rank|marks)|just (qualified|eligible|passed)|clinical (branch\w*|seat\w*) (at|with|in) (low|less|\d)|clinical at|less marks|kam marks/i;
const CUTOFF = /cut ?off|closing rank|rank (needed|required)|kitn[ae] rank|which rank|rank for/i;

const UG_ASK = /\b(ug|mbbs|bds|neet ug|neet-ug)\b/i;
const PG_ASK = /\b(pg|md|ms|dnb|neet pg|neet-pg|post ?grad\w*)\b/i;

/**
 * "sms jaipur cut off", "lady hardinge medical college cut off neet ug 2026", "mysore medical college cut off 2026"
 * (2026-11-24: the cut-off theme was 10,200 impressions in ten days at 0.43% clicks, and a college named with no branch
 * or round had no answer). The college page's own bands — a band of ranks, general category, merit quotas — never a rank.
 * The level the search names; with none, PG first (the counselling in progress), then MBBS.
 */
const CLINICAL_RE =
  /general medicine|emergency medicine|respiratory medicine|tuberculosis|general surgery|paediatric|pediatric|obstetric|gynae|orthop|radio.?diagnosis|radiology|dermat|anaes|\bent\b|otorhino|ophthal|psychiat|pulmon|mbbs|bds/i;

async function collegeCut(q: string, states: PgState[]): Promise<Draft | null> {
  const ug = UG_ASK.test(q);
  const pg = PG_ASK.test(q);
  const levels: ("pg" | "ug")[] = ug && !pg ? ["ug"] : pg && !ug ? ["pg"] : ["pg", "ug"];
  const rest = withoutBranchWords(q).replace(/\b(ug|mbbs|bds|marks?|score|cut|off|neet|nirf)\b/gi, " ").replace(/\s+/g, " ").trim();
  for (const level of levels) {
    const c = await collegeIn(rest, states, level).catch(() => null);
    if (!c) continue;
    const nm = collegeName(c.name);
    const label = nm.place && !nm.short.toLowerCase().includes(nm.place.toLowerCase()) ? `${nm.short}, ${nm.place}` : nm.short;
    // A year the search names is the year answered (2026-11-26 audit: "karwar medical college cut off 2025" got 2026's
    // bands). MCC's year in progress answers a PG search that names it or no year at all.
    const askedYear = q.match(/\b(20\d\d)\b/)?.[1] ?? null;
    if (level === "pg" && (!askedYear || Number(askedYear) === (await getCounsellingYear().catch(() => 0)))) {
      const live = await collegeBranch(q, { slug: c.slug, label }, true).catch(() => null);
      if (live) return live;
    }
    // The clinical branches lead: a cut off search reads the first line, and "MD Pathology ≈ 2L–3L" told it little.
    // Newest year first, then the clinical branches (KMC Manipal's 2025 rows must not give way to a 2024 one).
    const clinical = (course: string) => (CLINICAL_RE.test(course) ? 0 : 1);
    const rows = generalBands(await getCollegeCutoffs(c.slug, level).catch(() => []), 12)
      .filter((r) => !askedYear || String(r.year ?? "") === askedYear)
      .sort((a, b) => Number(b.year ?? 0) - Number(a.year ?? 0) || clinical(a.course) - clinical(b.course))
      .slice(0, 6);
    if (!rows.length) continue;
    const exam = level === "ug" ? "NEET UG" : "NEET PG";
    const first = rows[0];
    const line = (r: (typeof rows)[number]) => `${r.course}, ${r.quota}${r.year ? ` (${r.year})` : ""}: open category ${r.band}.`;
    return {
      page: `/${level === "ug" ? "mbbs-india" : "md-ms-india"}/colleges/${c.slug}`,
      kind: `college-cut:${level}`,
      lead: `${label}, ${exam} cut off${first.year ? ` ${first.year}` : ""}: ${first.course}, ${first.quota} — open category ${first.band} (a band of ranks, not the exact rank).`,
      pointsTitle: rows.length > 1 ? "Other seats here:" : undefined,
      points: rows.slice(1, 6).map(line),
      checks: [
        "Your category and quota: a reserved category, a state quota and a management seat each close at their own ranks.",
        "Which round you are reading: later rounds can reach much further down the list, or close tighter.",
        "The fee and bond of the seat before you lock it.",
      ],
      source: `The counselling authorities' published allotment results. Each figure is a band of ranks, not the rank itself.`,
      what: `${label} fees, seats and cut off page`,
      predictor: true,
    };
  }
  return null;
}

/** Which builder answers a question, from our live data — or none. Shared by the hunt and the site's search answers. */
async function pickDraft(q: string, all: string, hasText: boolean, states: PgState[]): Promise<Draft | null> {
  if (WEBSITE.test(q) || bareCounselling(q)) {
    const d = await authoritySite(q, states);
    if (d) return d;
  }
  // A DM / MCh / DrNB course's seats ("dm cardiology seats in india") — NEET SS, lib/huntSs.ts. Not under a state's name.
  if (/\bseats?\b/i.test(q) && (SUPER_SPECIALTY.test(q) || /\b(dm|m\.?\s?ch|drnb)\b/i.test(q)) && !stateIn(q, states)) {
    const d = await ssSeats(q);
    if (d) return d;
  }
  // A branch, a round, a college or a state in any spelling, asking for a cut off ("neet pg 2026 md radio cut off",
  // "sms jaipur radiology round 2", "md radiology cut off rajasthan") — lib/huntBranch.ts. Not a fee or stipend question.
  const bw = branchWord(q);
  // A round named in a process question ("neet pg 2025 round 3 registration") asks how or when, not a rank (2026-12-03).
  const PROCESS = /\b(registration|register|schedule|dates?|last date|process|documents?|how to|choice filling|security deposit|resign\w*|upgrad\w*|eligib\w*)\b/i;
  const cutAsked = (CUTOFF.test(q) || (/\b(rank|round|closing|allot\w*)\b/i.test(q) && !PROCESS.test(q))) && !STIPEND.test(q) && !/fee|cost|tuition/i.test(q);
  // AIIMS, JIPMER, PGIMER… fill their PG seats through INI-CET: no NEET PG figure answers their cut off. Their MBBS seats
  // are NEET UG's (MCC), so a search that says UG or MBBS goes on.
  if (cutAsked && INI_CET.test(q) && !(UG_ASK.test(q) && !PG_ASK.test(q))) return null;
  if (cutAsked && (bw || roundIn(q))) {
    // What is left once the branch, round, year and category words go: a college's name, or only a place.
    const rest = withoutBranchWords(q);
    const onlyPlace = fold(rest).trim().split(" ").filter(Boolean).every((w) => w.length < 2 || NOT_A_NAME.has(w) || /^\d+$/.test(w) || STATE_ALIAS[w] !== undefined || states.some((s) => fold(s.name).includes(` ${w} `)));
    const c = onlyPlace ? null : await collegeIn(rest, states);
    if (c) {
      // A college named is answered with its own bands or not at all — never with the national figure under its name
      // (a deemed university's paid seats have no public band).
      const nm = collegeName(c.name);
      const label = nm.place && !nm.short.toLowerCase().includes(nm.place.toLowerCase()) ? `${nm.short}, ${nm.place}` : nm.short;
      return collegeBranch(q, { slug: c.slug, label });
    } else if (bw) {
      const st = stateIn(q, states);
      const d = st ? await branchState(q, st) : await branchRound(q);
      if (d) return d;
    } else {
      const d = await roundOverall(q);
      if (d) return d;
    }
  }
  // A college named, no branch or round: its own bands (collegeCut). Not a state or a place alone.
  if (cutAsked && !bw && !roundIn(q) && !SUPER_SPECIALTY.test(q)) {
    const d = await collegeCut(q, states);
    if (d) return d;
  }
  // A branch's fees, stipend or bond — in India, a state, a city or one college ("md radiology fees", "ms ortho fees in
  // pune", "kmc manipal radiology fees", "md medicine stipend maharashtra", "md radiology bond") — lib/branchMoney.ts.
  // Not DNB or diploma seats (no 2026 fee is published for them), not an INI-CET institute.
  const FEE = /\bfees?\b|\bcost\b|tuition|fee structure/i;
  if (bw && !/\b(dnb|drnb|diploma|nbe)\b/i.test(q) && !INI_CET.test(q) && (FEE.test(q) || STIPEND.test(q) || BOND.test(q))) {
    const want = FEE.test(q) ? "fees" : STIPEND.test(q) ? "stipend" : "bond";
    const rest = withoutBranchWords(q);
    const city = cityIn(q);
    const placeWord = (w: string) =>
      w.length < 2 || NOT_A_NAME.has(w) || /^\d+$/.test(w) || STATE_ALIAS[w] !== undefined || CITY_WORDS.has(w) || states.some((st) => fold(st.name).includes(` ${w} `));
    const onlyPlace = fold(rest).trim().split(" ").filter(Boolean).every(placeWord);
    // A place word can be a college's own name ("Madras Medical College", "Bangalore Medical College"): when the search
    // says college / institute / hospital, a single college that matches wins over the city.
    const c = onlyPlace && !A_COLLEGE.test(q) ? null : await collegeIn(rest, states);
    // A college, institute or hospital named that we could not find is answered by nobody — never by its city's,
    // state's or India's figures ("institute of naval medicine mumbai pg stipend", 2026-11-15 audit). Generic words
    // ("fees in private college") name no one.
    const named = fold(rest).trim().split(" ").filter((w) => w.length >= 3 && !placeWord(w) && !MONEY_FILLER.has(w));
    // Without the word "college" too (2026-12-16 audit): "dy patil dermatology fees" had India's MD Dermatology fees.
    if (!c && named.length) return null;
    const st = stateIn(q, states);
    let scope: MoneyScope;
    if (c) {
      const nm = collegeName(c.name);
      scope = { kind: "college", slug: c.slug, label: nm.place && !nm.short.toLowerCase().includes(nm.place.toLowerCase()) ? `${nm.short}, ${nm.place}` : nm.short };
    } else if (city) scope = { kind: "city", city, page: await cityPagePath(city.slug) };
    else if (st) scope = { kind: "state", state: { name: st.name, slug: st.slug } };
    else scope = { kind: "india" };
    const d = await branchMoneyDraft(want, bw, scope);
    if (d) return d;
    // A college, city or state named is answered with its own figures or not at all — never India's under its name.
    if (scope.kind !== "india") return null;
  }
  // "pg fees in pune": only place words left → a city's own figures, a state's further down, never one college's (a
  // lone place word used to pick the one MD/MS college the name search happened to read).
  const moneyAsked = STIPEND.test(q) || /fee|cost|tuition/i.test(q);
  const placeOnly =
    moneyAsked &&
    fold(withoutBranchWords(q))
      .trim()
      .split(" ")
      .filter(Boolean)
      .every((w) => w.length < 2 || NOT_A_NAME.has(w) || /^\d+$/.test(w) || STATE_ALIAS[w] !== undefined || CITY_WORDS.has(w) || states.some((st) => fold(st.name).includes(` ${w} `)));
  // …unless the place word is a college's own name ("madras medical college pg stipend" is Madras Medical College).
  const namedCollege = placeOnly && !bw && A_COLLEGE.test(q) ? await collegeIn(q, states) : null;
  if (namedCollege) {
    const d = await college(namedCollege, q);
    if (d) return d;
  }
  if (placeOnly && !bw && !namedCollege) {
    const city = cityIn(q);
    // Delhi, Chandigarh and Puducherry are a city and a state at once: a stipend search there is the state's — its
    // stipend page counts 92 Delhi colleges where the city answer counted 15 (2026-11-15 audit).
    // A state too small for a stipend figure (Chandigarh) keeps the city's answer.
    if (city && STIPEND.test(q) && ["delhi", "chandigarh", "puducherry"].includes(city.slug)) {
      const st = stateIn(q, states);
      const d = st ? await stateStipend(st).catch(() => null) : null;
      if (d) return d;
    }
    if (city) return cityMoneyDraft(/fee|cost|tuition/i.test(q) ? "fees" : "stipend", city);
  }
  if (moneyAsked && !placeOnly) {
    const c = await collegeIn(q, states);
    if (c) {
      const d = await college(c, q);
      if (d) return d;
    }
  }
  if (BOND.test(q)) {
    const d = await bond(stateIn(q, states));
    if (d) return d;
  }
  // A state's or India's stipend — not for a search about one hospital or college we could not find ("batra hospital
  // delhi dnb stipend" is not answered by Delhi's median).
  const unread = fold(withoutBranchWords(q))
    .trim()
    .split(" ")
    .filter((w) => w.length >= 2 && !NOT_A_NAME.has(w) && !/^\d+$/.test(w) && STATE_ALIAS[w] === undefined && !CITY_WORDS.has(w) && !states.some((st) => fold(st.name).includes(` ${w} `)));
  if (STIPEND.test(q) && !/\b(hospital|college|institute|aiims|jipmer|pgimer)\b/i.test(q) && !unread.some((w) => !/^(stipend|pg|neet|med|medical|student|students|wise|per)$/.test(w))) {
    const st = stateIn(q, states);
    const d = await (st ? stateStipend(st) : nationalStipend());
    if (d) return d;
  }
  if (CHOICE.test(q)) return choice(q);
  // …and not for a search that names one college we could not find ("bharath medical college management quota fees").
  const nameLeft = fold(withoutBranchWords(q))
    .trim()
    .split(" ")
    .filter((w) => w.length >= 3 && !NOT_A_NAME.has(w) && !/^\d+$/.test(w) && STATE_ALIAS[w] === undefined && !CITY_WORDS.has(w) && !states.some((st) => fold(st.name).includes(` ${w} `)));
  if (/fee|cost/i.test(q) && /deemed|private|management/i.test(q) && !(A_COLLEGE.test(q) && nameLeft.length)) {
    const d = await fees(q);
    if (d) return d;
  }
  const mk = q.match(MARKS);
  const score = mk ? Number(mk[1] ?? mk[5]) : NaN;
  if (Number.isFinite(score) && score >= -180 && score <= 800 && /pg|md|ms|rank|marks|score/i.test(q)) {
    const d = await marks(score);
    if (d) return d;
  }
  if (LOW.test(q)) {
    const d = await lowScore();
    if (d) return d;
  }
  // A branch's seats in India ("md nuclear medicine seats in india") — never under a state's name, which asks another question.
  if (bw && /\bseats?\b/i.test(q) && !stateIn(q, states)) {
    const d = await branchSeats(q);
    if (d) return d;
  }
  // India's seat totals — never for a search that names a branch or a super-speciality ("dnb dermatology seats").
  // Not a question about the increase ("how many seats increased in neet pg 2026"): the totals do not answer it (2026-12-03).
  // Nor for a DM / MCh / DrNB search at all, however short its course word: "dm ir seats in india" (interventional
  // radiology) would have had India's MD/MS total (2026-12-08 dry run).
  if (SEATS.test(q) && !bw && !SUPER_SPECIALTY.test(q) && !/\b(increas\w*|added|addition\w*|new seats|extra|hike\w*|more seats)\b/i.test(q) && !/\b(dm|drnb|m\.?\s?ch)\b/i.test(q) && !/\b(dnb|diploma)\s+(in\s+)?[a-z]{3,}/i.test(q)) {
    const d = await seats();
    if (d) return d;
  }
  const br = branchIn(q);
  // The older national branch answer: a cut-off question with no state named ("md radiology seats in maharashtra" asks
  // for a state's seats — no national cut off answers it).
  if (br && (CUTOFF.test(q) || /\b(rank|marks|get)\b/i.test(q)) && !stateIn(q, states)) {
    const d = await getLowRankClinical().catch(() => null);
    const row = d?.rows.find((r) => r.branch === br.branch);
    if (d && row) return branch(row, d);
  }
  // A thread's text can say more than its title: read it once more for the broad topics.
  if (hasText) {
    if (STIPEND.test(all)) {
      const st = stateIn(all, states);
      const d = await (st ? stateStipend(st) : nationalStipend());
      if (d) return d;
    }
    if (BOND.test(all)) {
      const d = await bond(stateIn(all, states));
      if (d) return d;
    }
    if (CHOICE.test(all)) return choice(all);
    if (LOW.test(all)) {
      const d = await lowScore();
      if (d) return d;
    }
  }
  return null;
}

/**
 * The same answer as a draft — lead, points, checks, source — for a page of the site (lib/searchFaq.ts): only a data
 * builder's, never the owner's saved forum answers or a page's first line, and without the forum's link and signature.
 */
export async function draftFor(question: string): Promise<Draft | null> {
  const q = question.slice(0, 300);
  const states = await getPgStates().catch((): PgState[] => []);
  try {
    return await pickDraft(q, q, false, states);
  } catch {
    return null;
  }
}

/**
 * An answer for a question (a search or a thread title, with the thread's text when there is one). `fallback` is the
 * page that answers it when no builder fits; `pageLine` reads that page's own first line.
 */
export async function answerFor(
  question: string,
  opts: { text?: string; fallback?: string | null; pageLine?: (path: string) => Promise<string | null> } = {},
): Promise<Answer | null> {
  const q = question.slice(0, 300);
  const all = `${q} ${opts.text ?? ""}`.slice(0, 1500);
  const saved = await fromLibrary(q).catch(() => null);
  if (saved) return saved;

  const states = await getPgStates().catch((): PgState[] => []);
  try {
    const d = await pickDraft(q, all, Boolean(opts.text), states);
    if (d) return render(d);
  } catch {
    /* a builder failed — fall back to the page's own line */
  }

  if (opts.fallback && opts.pageLine) {
    const line = await opts.pageLine(opts.fallback);
    if (line) return render({ page: opts.fallback, kind: "page", lead: line, what: "table", predictor: false });
  }
  return null;
}

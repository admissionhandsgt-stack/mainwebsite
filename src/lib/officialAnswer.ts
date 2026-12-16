/**
 * An answer from an official page, for a search our own data cannot answer (2026-11-11, owner: "jinka result nhi hai
 * hamare DB mai unka MCC ya authorised bodies ke website se scrap ya search karke dhundke verify karke laga sakte hai…
 * Gemini key").
 *
 *  1. Find: one Tavily search limited to official sites — *.gov.in, *.nic.in, MCC, NMC, NBEMS, NTA and every state board
 *     the alert feed reads (the same rule as zynNotices `officialLink`) — with each page's own text.
 *  2. Copy: Gemini (lib/gemini.ts, gemini-3.6-flash, keys in turn) answers from that text alone, says which page it used and the
 *     date it prints, or says it cannot; told never to give one college's closing rank or promise a seat.
 *  3. Verify, in code, before anything is shown: the page used is official; every figure in the answer (2+ digits,
 *     amounts, years, dates) appears in that page's text; no college's closing rank, no promise, no fee guessed.
 * Anything that fails is dropped, not shown. Server only.
 */
import { webSearch, type WebResult } from "@/lib/webSearch";
import { geminiJson, geminiReady } from "@/lib/gemini";
import { officialLink } from "@/lib/zynNotices";
import { ALERT_SOURCES } from "@/lib/alertFeed";

export interface OfficialAnswer {
  lead: string;
  points: string[];
  sourceUrl: string;
  sourceTitle: string;
  asOf: string | null;
}

const host = (u: string) => {
  try {
    return new URL(u).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
};
const DOMAINS = [
  "gov.in",
  "nic.in",
  "mcc.nic.in",
  "nmc.org.in",
  "natboard.edu.in",
  "nbe.edu.in",
  "nta.ac.in",
  ...ALERT_SOURCES.map((s) => host(s.url)).filter(Boolean),
];

/** "₹1,67,300", "2026", "50%", "18.11.2026": the digits of every figure, commas and spaces dropped. */
const figures = (s: string) => [...s.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((m) => m[0].replace(/,/g, "")).filter((x) => x.replace(/\D/g, "").length >= 2);
const flat = (s: string) => s.replace(/[,\s]/g, "");
/** One college's closing rank, a promise, or a sales line — never on our pages. */
const FORBIDDEN = /\b(guarantee|assured|100%\s*(seat|admission)|direct admission|donation)\b/i;
const COLLEGE_RANK = /\b(closing|last|cut ?off)\s*(rank|air)\b[^.]{0,80}\b(college|institute|hospital|university)\b|\b(college|institute|hospital|university)\b[^.]{0,80}\b(closing|last|cut ?off)\s*(rank|air)\b/i;

/**
 * The years an answer is about, leaving out a year that is only part of a date ("13.01.2026", "13 January 2026",
 * "December 2, 2026"): a notice dated January 2026 about NEET PG 2025 is about 2025.
 */
function yearsNamed(s: string): number[] {
  const out: number[] = [];
  const re = /(\d{1,2}[./-]\d{1,2}[./-]|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(?:\d{1,2}(?:st|nd|rd|th)?,?\s+)?)?\b(20[1-3]\d)\b/gi;
  for (const m of s.matchAll(re)) if (!m[1]) out.push(Number(m[2]));
  return out;
}

/**
 * An official answer about another year than the search asks (2026-12-02): "neet pg reduced cut off 2026" was answered
 * with NBEMS's reduction for NEET PG 2025, which reads as if 2026's had been cut, and "neet pg cutoff reduction" with
 * 2023's zero percentile. A search naming a year needs that year in the answer; a search naming none takes no answer
 * whose newest year is older than the counselling in progress (July–December: this year's; January–June: last year's,
 * whose counselling is still running). Until 2026-12-08 it allowed last calendar year, so in December 2026 "neet pg total
 * marks cut off" carried NEET PG 2025's marks out of 800 — 2026's paper is out of 720.
 */
export function wrongYear(question: string, answer: string, now = new Date()): boolean {
  const asked = yearsNamed(question);
  const said = yearsNamed(answer);
  if (asked.length) return !said.includes(Math.max(...asked));
  if (!said.length) return false;
  const [y, m] = now.toLocaleString("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "numeric" }).split(/\D+/).map(Number);
  const counselling = m >= 7 ? y : y - 1;
  return Math.max(...said) < counselling;
}

/** Every date an answer prints, as YYYY-MM-DD: "01.12.2026", "1 December 2026", "December 1, 2026". */
function datesIn(s: string): string[] {
  const out: string[] = [];
  const MON = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
  const pad = (n: number) => String(n).padStart(2, "0");
  for (const m of s.matchAll(/\b(\d{1,2})[./-](\d{1,2})[./-](20\d\d)\b/g)) out.push(`${m[3]}-${pad(+m[2])}-${pad(+m[1])}`);
  for (const m of s.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?\s+(20\d\d)\b/gi))
    out.push(`${m[3]}-${pad(MON.indexOf(m[2].toLowerCase()) + 1)}-${pad(+m[1])}`);
  for (const m of s.matchAll(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d\d)\b/gi))
    out.push(`${m[3]}-${pad(MON.indexOf(m[1].toLowerCase()) + 1)}-${pad(+m[2])}`);
  return out;
}

/**
 * A deadline that has passed (2026-12-10): "neet pg counselling registration" was answered on 9 Dec with MCC's notice
 * that Round 3 registration was extended "upto 04:00 PM of 01.12.2026" — true on the 1st, misleading a week later. An
 * answer that speaks of a window (extended, up to, till, last date, open, available) and whose dates have all passed is
 * not shown.
 */
export function pastDeadline(answer: string, now = new Date()): boolean {
  if (!/\b(extended|extension|up ?to|till|until|last date|deadline|closes?|closing|opens?|available|reopen\w*|window|schedule)\b/i.test(answer)) return false;
  const dates = datesIn(answer);
  if (!dates.length) return false;
  const today = now.toLocaleString("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).slice(0, 10);
  return dates.every((d) => d < today);
}

const UG_WORDS = /\b(neet[ -]?ug|ug medical|mbbs|bds|undergraduate)\b/i;
/**
 * An answer about the other exam (2026-12-10): "neet cut off 2026" sat on /neet-pg-cutoff answered with Telangana's NEET
 * UG qualified list. An answer about NEET UG / MBBS / BDS goes only to a search that names one of them, and never to a
 * page outside the MBBS / NEET UG / BDS family.
 */
export function wrongExam(question: string, answer: string, path?: string): boolean {
  const ugAnswer = UG_WORDS.test(answer) && !/\bneet[ -]?pg\b|\bmd\/ms\b|\bpost ?graduate\b/i.test(answer);
  if (!ugAnswer) return false;
  if (!UG_WORDS.test(question)) return true;
  return !!path && !/^\/(mbbs-india|neet-ug|bds-india|counselling\/mbbs|ayush)/.test(path);
}

const AYUSH = /\b(ayush|bams|bhms|bums|bsms|ayurved\w*|homo?eopath\w*|unani|siddha|naturopathy)\b/i;
const PAPERWORK = /\b(embassy|attestation|apostille|certificate verification|verification of certificates?|fee charged per certificate)\b/i;
/**
 * An answer about something the search did not ask (2026-12-16 audit): "west bengal registration fee payment" had WBMCC's
 * PG AYUSH counselling fee, and "university of mysore fees" an embassy's fee for verifying a Mysore University certificate.
 */
export function offTopic(question: string, answer: string): boolean {
  if (AYUSH.test(answer) && !AYUSH.test(question)) return true;
  return PAPERWORK.test(answer) && !/\b(certificate|attestation|apostille|embassy|verification)\b/i.test(question);
}

/**
 * Dates of a round MCC has put on hold (2026-12-16 audit): with Round 3 held since 4 Dec and no new dates, "neet pg
 * counselling round 3 reporting dates" still printed the superseded "last date of joining is 12th Dec / 18th Dec". An
 * answer that gives dates for a round whose `pg_schedule` row carries `hold` is not shown. `held` = round numbers
 * (stray = 4).
 */
export function heldRoundDates(answer: string, held: number[]): boolean {
  if (!held.length || !datesIn(answer).length) return false;
  const ROMAN = ["", "I", "II", "III", "IV"];
  return held.some((n) =>
    new RegExp(`\\bround[\\s-]*(${n}|${ROMAN[n]})\\b|\\b${["", "1st", "2nd", "3rd", "4th"][n]} round\\b${n === 4 ? "|\\bstray\\b" : ""}`, "i").test(answer),
  );
}

const SCHEMA = {
  type: "OBJECT",
  properties: {
    answerable: { type: "BOOLEAN" },
    lead: { type: "STRING" },
    points: { type: "ARRAY", items: { type: "STRING" } },
    source_index: { type: "INTEGER" },
    as_of: { type: "STRING" },
  },
  required: ["answerable", "lead", "points", "source_index", "as_of"],
};

function prompt(question: string, docs: WebResult[]): string {
  const blocks = docs.map((d, i) => `[${i + 1}] ${d.title}\nURL: ${d.url}\n---\n${(d.raw ?? d.content).slice(0, 12_000)}\n---`).join("\n\n");
  return [
    "You answer a search from an Indian NEET PG / NEET UG student, using ONLY the official documents below (government,",
    "regulator or counselling-authority pages). Rules:",
    "- If the documents do not answer exactly what the search asks (same exam, same year or the latest one, same state,",
    "  branch or college it names), set answerable=false and leave the rest empty.",
    "- lead: 1–2 plain sentences that answer the search directly, in English. Copy every figure, date and name exactly as",
    "  the document prints it. No figure that is not in the document.",
    "- points: up to 4 short facts from the same document that a student needs next (dates, steps, rules, amounts).",
    "- Never state any single college's closing rank or cut off, never promise a seat or admission, never advise.",
    "- source_index: the number of the one document you used. as_of: the date or session the document itself prints",
    "  (e.g. '7 Nov 2026', '2026-27'), or '' if it prints none.",
    "",
    `Search: "${question}"`,
    "",
    blocks,
  ].join("\n");
}

export async function officialAnswer(question: string): Promise<OfficialAnswer | null> {
  if (!(await geminiReady())) return null;
  const found = await webSearch(question, { includeDomains: DOMAINS, maxResults: 5, raw: true }).catch(() => null);
  const docs = (found ?? []).filter((r) => officialLink(r.url) && (r.raw ?? r.content).length > 200).slice(0, 3);
  if (!docs.length) return null;
  const out = await geminiJson<{ answerable: boolean; lead: string; points: string[]; source_index: number; as_of: string }>(prompt(question, docs), SCHEMA);
  if (!out?.answerable || !out.lead?.trim()) return null;
  const doc = docs[(out.source_index ?? 0) - 1];
  if (!doc || !officialLink(doc.url)) return null;
  const lead = out.lead.trim().slice(0, 500);
  const points = (out.points ?? []).map((p) => p.trim()).filter(Boolean).slice(0, 4).map((p) => p.slice(0, 300));
  const all = [lead, ...points].join(" ");
  // Every figure must be in the page's own text, as printed.
  const text = flat(doc.raw ?? doc.content);
  if (figures(all).some((f) => !text.includes(f))) return null;
  if (FORBIDDEN.test(all) || COLLEGE_RANK.test(all)) return null;
  if (wrongYear(question, all) || wrongExam(question, all) || pastDeadline(all) || offTopic(question, all)) return null;
  return { lead, points, sourceUrl: doc.url, sourceTitle: doc.title.trim() || host(doc.url), asOf: out.as_of?.trim() || null };
}

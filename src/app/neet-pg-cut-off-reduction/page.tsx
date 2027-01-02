import type { Metadata } from "next";
import { CheckCircle2, ExternalLink, FileText, Phone } from "lucide-react";
import Link from "@/components/ui/Link";
import { fitDescription, fitTitle } from "@/lib/seoTitle";
import { getContactInfo, resolveMetadata } from "@/lib/content";
import { pageCopy, pageHeroImage } from "@/lib/pageCopy";
import { getScoreTables, type ScoreTable } from "@/lib/scoreRank";
import { NEET_PG_QUALIFYING, type QualifyingNotice } from "@/lib/neetPgQualifying";
import { getQualifyingNotices, getTypedLowered, withLoweredCopy } from "@/lib/neetPgQualifyingLive";
import { getCutReduction, type CutNotice } from "@/lib/cutoffReduction";
import StructuredData, { breadcrumb, faqPage, webPage } from "@/components/seo/StructuredData";
import DataHero from "@/components/hero/DataHero";
import SectionHead from "@/components/ui/SectionHead";
import NoticeSummary from "@/components/states/NoticeSummary";
import DataPageEnd from "@/components/lead/DataPageEnd";
import { FaqList, LinkCards } from "@/components/counsel/CounselBlocks";
import InsightCards from "@/components/ui/InsightCards";
import DataTools from "@/components/ui/DataTools";
import QuickPgForm from "@/components/lead/QuickPgForm";
import RefundPromise from "@/components/counsel/RefundPromise";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import EligibilityCheck from "@/components/reduction/EligibilityCheck";
import ReadinessCheck from "@/components/reduction/ReadinessCheck";
import RevisedMarks from "@/components/reduction/RevisedMarks";
import RoundVacancy, { vacancyFigures } from "@/components/reduction/RoundVacancy";
import { getRoundVacancy } from "@/lib/mccVacancy";
import { atOrBelowPct, ordinal, percentileRows } from "@/lib/percentileMarks";
import { getAfterReduction, type AfterReduction } from "@/lib/cutoffReductionSeats";
import { hinglishFaqs } from "@/lib/hinglishFaq";
import { toolLabels } from "@/lib/dataToolLabels";
import { CONTACT_INFO } from "@/lib/constants";

/**
 * /neet-pg-cut-off-reduction (2026-11-26) — "neet pg cut off reduction 2026", "neet pg percentile reduced", "will neet pg
 * cut off reduce". The owner's rule: no advance or false claim; last year's reduction from NBEMS's own notice; this year's
 * appears by itself when NBEMS (or MCC) posts it (lib/cutoffReduction.ts reads the site's notice lists).
 *
 * Order: hero (the year's status in one line) → is it reduced (the notice, when there is one) → the year's qualifying cut
 * off as declared with the result → last year's: original beside lowered, with how many candidates each covered → NEET MDS
 * this year (dental, a separate exam) → earlier NBEMS notices → DataPageEnd → FAQ → links.
 * Every figure is NBEMS's (its notices, its result list); no forecast of whether or when a reduction comes.
 *
 * 2026-12-02 (owner: "is page par kam karke more targeted … personalised plan … non eligible whi becomes eligible … state,
 * branch, category, college, year"): a personal-plan block right after the status (WhatsApp, call, quick form, the refund
 * strip); "who got a seat after last year's reduction" from MCC's and the states' own results (lib/cutoffReductionSeats.ts:
 * branch, seat type, category, state — counts, and a branch's last rank only over 3+ colleges); the reduction record year
 * by year; FAQs for what people search (when, how much, zero percentile, −40, registration, state quota, clinical, which
 * colleges, the court case, next year, Hindi and Hinglish). Searches by state, branch or college with "cut off reduction"
 * do not exist (Google and Bing autocomplete, three months of Search Console), so those are sections here, not pages.
 */

const PATH = "/neet-pg-cut-off-reduction";
const n = (v: number | null | undefined) => (v == null ? "—" : v.toLocaleString("en-IN"));
const fmtDay = (iso: string | null) =>
  iso ? new Date(`${iso}T12:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) : "";

/** How many candidates scored at or above a score: the lowest rank held by that score or any higher one. */
function atOrAbove(t: ScoreTable | undefined, score: number): number | null {
  if (!t) return null;
  const rows = t.rows.filter((r) => r.score >= score);
  return rows.length ? Math.max(...rows.map((r) => r.rankMax)) : null;
}

/** The result row and the lowered row of one year, from NBEMS's notices (and this year's lowered table, as typed in the admin). */
function notices(all: QualifyingNotice[], year: number) {
  const ofYear = all.filter((x) => x.year === year);
  return { result: ofYear.find((x) => /result/i.test(x.label)) ?? null, lowered: ofYear.find((x) => /lower/i.test(x.label)) ?? null };
}

async function load() {
  const [red, tables, typed, all, vac] = await Promise.all([getCutReduction(), getScoreTables("pg").catch(() => [] as ScoreTable[]), getTypedLowered(), getQualifyingNotices(), getRoundVacancy()]);
  const year = red.year;
  const cur = notices(all, year);
  // Last year with a lowered row in NBEMS's notices: the reduction this page shows as precedent.
  const prevYear = [...new Set(NEET_PG_QUALIFYING.filter((x) => x.year < year && /lower/i.test(x.label)).map((x) => x.year))].sort((a, b) => b - a)[0] ?? year - 1;
  const prev = notices(all, prevYear);
  const tCur = tables.find((t) => t.year === year);
  const tPrev = tables.find((t) => t.year === prevYear);
  // NBEMS's notice from the boards' lists; without the feed, the one the team typed with the lowered marks, else the code's.
  const low = cur.lowered;
  const notice =
    red.current[0] ??
    (typed && typed.notice.year === year
      ? { title: typed.title, url: typed.notice.source, on: typed.on, by: "NBEMS", brief: null, points: [] as string[] }
      : low
        ? { title: low.title ?? `Revised cut-off scores of NEET-PG ${year}`, url: low.source, on: low.on ?? null, by: "NBEMS", brief: null, points: [] as string[] }
        : null);
  const after = await getAfterReduction(prevYear).catch(() => null);
  // MCC's or NBEMS's word that no reduction has been decided ("Advisory for Fake Notice regarding Percentile Reduction",
  // MCC Notice No. 15 of 03.12.2026): the year's answer while nothing has been lowered.
  const adv = notice ? null : red.advisories[0] ?? null;
  return { red, year, cur, prevYear, prev, tCur, tPrev, notice, after, adv, vac };
}

/** The source a link comes from, for the badge on a typed update line. */
function sourceOf(url: string): string {
  try {
    const h = new URL(url).hostname.replace(/^www\./, "");
    if (/s3waas\.gov\.in$|mcc\.nic\.in$/.test(h)) return "MCC";
    if (/natboard\.edu\.in$|nbe\.edu\.in$/.test(h)) return "NBEMS";
    if (/medicaldialogues\.in$/.test(h)) return "Medical Dialogues";
    if (/tribuneindia\.com$/.test(h)) return "PTI, The Tribune";
    if (/newsonair|akashvani/.test(h)) return "Akashvani";
    return h;
  } catch {
    return "";
  }
}

/**
 * The latest updates: MCC's and NBEMS's own notices of the last three weeks, plus the admin's lines ("date | what it says |
 * link"). A line whose link is a listed notice explains that notice; any other line stands as an update of its own. Lines
 * older than six weeks, or without a date and a link, are dropped.
 */
function latestUpdates(listed: CutNotice[], lines: string, first?: string | null): CutNotice[] {
  const cutoff = new Date(Date.now() - 42 * 864e5).toISOString().slice(0, 10);
  const items = listed.map((x) => ({ ...x }));
  for (const l of lines.split("\n")) {
    const [on, text, url] = l.split("|").map((x) => x.trim());
    if (!/^20\d\d-\d\d-\d\d$/.test(on ?? "") || !text || !/^https:\/\//.test(url ?? "") || on < cutoff) continue;
    const hit = items.find((x) => x.url === url || x.alt?.includes(url));
    if (hit) hit.brief = text;
    else items.push({ title: text, url, on, by: sourceOf(url), brief: null, points: [] });
  }
  // The lists carry a day, not an hour: on the day of the reduction, NBEMS's notice of it leads.
  const lead = (x: CutNotice) => Number(!!first && x.url === first);
  return items.sort((a, b) => (b.on ?? "").localeCompare(a.on ?? "") || lead(b) - lead(a)).slice(0, 10);
}

/** "MD General Medicine, MS General Surgery, MS Orthopaedics and MD Radio Diagnosis": the clinical branches with the most seats. */
function topClinical(a: AfterReduction | null, k = 4): string {
  const names = (a?.branches ?? []).filter((b) => b.kind === "clinical").slice(0, k).map((b) => `${b.name} (${b.seats})`);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0] ?? "";
}

type Loaded = Awaited<ReturnType<typeof load>>;

/** The percentile table's figures: the 7th, 5th and 0th percentile in marks, and the share at the General cut off. */
function pctTokens(d: Loaded) {
  const rows = d.tCur ? percentileRows(d.tCur.rows, d.tCur.ranked) : [];
  const at = (p: number) => rows.find((x) => x.percentile === p);
  const gen = d.cur.result?.rows[0]?.score;
  const g = gen != null ? d.tCur?.rows.find((x) => x.score === gen) : undefined;
  return {
    pct7: at(7)?.score ?? "",
    pct7_rank: at(7) ? n(at(7)!.lastRank) : "",
    pct5: at(5)?.score ?? "",
    pct0: at(0)?.score ?? "",
    gen_share: g && d.tCur ? atOrBelowPct(g, d.tCur.ranked).toFixed(3) : "",
  };
}

/** MCC's Round 3 vacancy lists (lib/mccVacancy.ts), for the year they belong to only. */
function vacTokens(d: Loaded) {
  if (d.vac.year !== d.year) return { vac_on: "", vac_clear: "", vac_virtual: "", vac_colleges: "", vac_clinical: "", vac_aiq: "", vac_paid: "", vac_dnb: "", vac_top: "" };
  const f = vacancyFigures(d.vac);
  return {
    vac_on: f.on,
    vac_clear: n(f.clear),
    vac_virtual: n(f.virtual),
    vac_colleges: n(f.colleges),
    vac_clinical: n(f.clinical),
    vac_aiq: n(f.aiq),
    vac_paid: n(f.paid),
    vac_dnb: n(f.dnb),
    vac_top: f.top,
  };
}

function tokensOf(d: Loaded) {
  const r = d.cur.result;
  const p = d.prev.result;
  const l = d.prev.lowered;
  const row = (q: QualifyingNotice | null, i: number) => q?.rows[i] ?? null;
  const genFrom = row(p, 0)?.score ?? null;
  const genTo = row(l, 0)?.score ?? null;
  const reachFrom = genFrom != null ? atOrAbove(d.tPrev, genFrom) : null;
  const reachTo = genTo != null ? atOrAbove(d.tPrev, genTo) : null;
  // This year's revised marks (empty until NBEMS lowers them): {l_*}.
  const w = d.cur.lowered;
  const reach = (q: QualifyingNotice | null, i: number) => (row(q, i) ? atOrAbove(d.tCur, row(q, i)!.score) : null);
  const drops = w && r ? w.rows.map((x, i) => parseInt(r.rows[i]?.percentile ?? "", 10) - parseInt(x.percentile, 10)) : [];
  const gen0 = reach(r, 0);
  const gen1 = reach(w, 0);
  const lOn = w ? d.notice?.on ?? w.on ?? null : null;
  return {
    l_gen: row(w, 0)?.score ?? "",
    l_gen_pct: row(w, 0)?.percentile ?? "",
    l_pwd: row(w, 1)?.score ?? "",
    l_pwd_pct: row(w, 1)?.percentile ?? "",
    l_res: row(w, 2)?.score ?? "",
    l_res_pct: row(w, 2)?.percentile ?? "",
    l_date: w?.date ?? "",
    l_date_hi: lOn ? new Date(`${lOn}T12:00:00+05:30`).toLocaleDateString("hi-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata", numberingSystem: "latn" }) : "",
    // " by 10 percentile in every category" when every row moved by the same amount; nothing otherwise.
    l_by: drops.length && drops.every((x) => x === drops[0] && x > 0) ? ` by ${drops[0]} percentile in every category` : "",
    l_gen_reach: w ? n(gen1) : "",
    l_res_reach: w ? n(reach(w, 2)) : "",
    l_gen_more: gen0 != null && gen1 != null ? n(gen1 - gen0) : "",
    res_reach: row(r, 2) ? n(reach(r, 2)) : "",
    year: d.year,
    session: `${d.year}-${String((d.year + 1) % 100).padStart(2, "0")}`,
    date: r?.date ?? "",
    out_of: r?.outOf ?? "",
    gen: row(r, 0)?.score ?? "",
    gen_pct: row(r, 0)?.percentile ?? "",
    pwd: row(r, 1)?.score ?? "",
    pwd_pct: row(r, 1)?.percentile ?? "",
    res: row(r, 2)?.score ?? "",
    res_pct: row(r, 2)?.percentile ?? "",
    gen_reach: row(r, 0) ? n(atOrAbove(d.tCur, row(r, 0)!.score)) : "",
    ranked: d.tCur ? n(d.tCur.ranked) : "",
    prev_year: d.prevYear,
    prev_date: l?.date ?? "",
    p_out_of: l?.outOf ?? p?.outOf ?? "",
    p_gen_from: genFrom ?? "",
    p_gen_to: genTo ?? "",
    p_gen_pct_from: row(p, 0)?.percentile ?? "",
    p_gen_pct_to: row(l, 0)?.percentile ?? "",
    p_pwd_from: row(p, 1)?.score ?? "",
    p_pwd_to: row(l, 1)?.score ?? "",
    p_res_from: row(p, 2)?.score ?? "",
    p_res_to: row(l, 2)?.score ?? "",
    p_reach_from: n(reachFrom),
    p_reach_to: n(reachTo),
    p_more: reachFrom != null && reachTo != null ? n(reachTo - reachFrom) : "",
    notice_title: d.notice?.title ?? "",
    notice_date: fmtDay(d.notice?.on ?? null),
    notice_by: d.notice?.by ?? "",
    adv_title: d.adv?.title ?? "",
    adv_date: fmtDay(d.adv?.on ?? null),
    adv_by: d.adv?.by ?? "",
    mds_date: fmtDay(d.red.mds?.on ?? null),
    next_year: d.year + 1,
    after_seats: d.after ? n(d.after.seats) : "",
    after_clinical: d.after ? n(d.after.clinical) : "",
    after_colleges: d.after ? n(d.after.colleges) : "",
    after_govt: d.after ? n(d.after.government) : "",
    after_deemed: d.after ? n(d.after.deemed) : "",
    after_aiq: d.after ? n(d.after.families.find((f) => /^all india/i.test(f.label))?.seats ?? 0) : "",
    top_clinical: topClinical(d.after),
    state_count: d.after?.stateLater.length ? d.after.stateLater.length : "",
    state_options: d.after?.stateLaterTotal ? n(d.after.stateLaterTotal) : "",
    floor_rank: d.after ? n(d.after.floorRank) : "",
    floor_score: d.after?.floorScore ?? "",
    gen_band: d.after ? n(d.after.genBand) : "",
    before_max: d.after?.beforeMax ? n(d.after.beforeMax) : "",
    ...pctTokens(d),
    ...vacTokens(d),
  };
}

export async function generateMetadata(): Promise<Metadata> {
  const d = await load();
  const t = tokensOf(d);
  const out = !!d.notice;
  // As searched ("neet pg cut off reduction 2026"); "Notice Out" only with a notice on the page. While none is listed, the
  // question people type most ("will neet pg 2026 cut off be reduced": ~1,800 impressions a day at the end of Nov 2026,
  // 0.1% clicked) is in the title, and the description answers it first.
  // While MCC or NBEMS has said no reduction is decided (2026-12-05: MCC's Notice No. 15 of 3 Dec), the title asks the
  // question and the description answers it with who said so and when.
  const denied = !out && !!d.adv;
  // The admin's own description while a reduction is reported to be under consideration (2026-12-30: PTI's report of
  // 25 Dec stood against a snippet that still led with MCC's denial of 3 Dec). Empty: the lines below, from the notices.
  const seo = (await pageCopy("page.pg_cut_reduction", t)).seo_description_denied;
  const advShort = d.adv?.on ? new Date(`${d.adv.on}T12:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }) : "";
  const low = d.cur.lowered;
  const title = low
    ? // The marks themselves in the title: "neet pg 2026 revised cut off" and "… cut off reduction" are the page's biggest searches.
      fitTitle(
        `NEET PG ${d.year} Cut Off Reduction: Revised Cut Off ${t.l_gen}, ${t.l_pwd}, ${t.l_res}`,
        `NEET PG ${d.year} Cut Off Reduction: ${t.l_gen}, ${t.l_pwd}, ${t.l_res} Marks`,
        `NEET PG ${d.year} Cut Off Reduction: Revised Cut Off`,
      )
    : out
    ? fitTitle(`NEET PG Cut Off Reduction ${d.year}: Revised Percentile, Notice Out`, `NEET PG Cut Off Reduction ${d.year}: Notice Out`, `NEET PG Cut Off Reduction ${d.year}`)
    : denied
    ? fitTitle(
        // "neet pg 2026 revised cut off" and "neet pg 2026 cut off reduction" are the page's biggest searches (Search
        // Console, 5-19 Dec 2026); the advisory's day in the title had begun to read as an old page.
        `NEET PG ${d.year} Cut Off Reduction: Is the Revised Cut Off Out?`,
        `NEET PG ${d.year} Cut Off Reduction: Revised Cut Off`,
      )
    : fitTitle(
        `NEET PG Cut Off Reduction ${d.year}: Will It Be Reduced? Latest`,
        `NEET PG Cut Off Reduction ${d.year}: Will It Be Reduced?`,
        `NEET PG Cut Off Reduction ${d.year}: Qualifying Percentile`,
        `NEET PG Cut Off Reduction ${d.year}`,
      );
  const description = low
    ? fitDescription(
        `NEET PG ${d.year} revised cut off (NBEMS, ${t.notice_date}): General/EWS ${t.l_gen}, General PwBD ${t.l_pwd}, SC/ST/OBC ${t.l_res} out of ${t.out_of}. Check if you are eligible for Round 3.`,
        `NEET PG ${d.year} revised cut off (NBEMS, ${t.notice_date}): General/EWS ${t.l_gen}, General PwBD ${t.l_pwd}, SC/ST/OBC ${t.l_res} out of ${t.out_of}.`,
      )
    : out
    ? fitDescription(
        `NEET PG ${d.year} cut off reduction: ${t.notice_by}'s notice “${t.notice_title}” (${t.notice_date}), linked. The cut off declared with the result: ${t.gen}/${t.out_of} for General/EWS.`,
        `NEET PG ${d.year} cut off reduction: ${t.notice_by}'s notice of ${t.notice_date}, linked, beside the cut off declared with the result.`,
      )
    : denied
    ? fitDescription(
        ...(seo ? [seo] : []),
        `No revised cut off for NEET PG ${d.year} yet (${t.adv_by}, ${advShort}). It stands at ${t.gen}/${t.out_of} General/EWS, ${t.pwd} PwBD, ${t.res} SC/ST/OBC. ${d.prevYear}'s was lowered on ${t.prev_date}.`,
        `No revised cut off for NEET PG ${d.year} yet (${t.adv_by}, ${advShort}). It stands at ${t.gen}/${t.out_of} General/EWS, ${t.pwd} PwBD, ${t.res} SC/ST/OBC.`,
        `Will the NEET PG ${d.year} cut off be reduced? Not yet: on ${t.adv_date} ${t.adv_by} said no decision has been taken and called the reduction news fake. ${d.prevYear}'s came on ${t.prev_date}, for round 3.`,
        `NEET PG ${d.year} cut off reduction: not yet. ${t.adv_by} (${t.adv_date}) says no decision has been taken and the news is fake. ${d.year}: ${t.gen}/${t.out_of} General/EWS.`,
        `NEET PG ${d.year} cut off reduction: not yet, ${t.adv_by} said on ${t.adv_date}. The revised cut off appears here the day NBEMS posts it.`,
      )
    : fitDescription(
        `Will the NEET PG ${d.year} cut off be reduced? No NBEMS notice yet. Lowered every year 2021–${d.prevYear}; ${d.prevYear}: to ${t.p_gen_to}/${t.p_out_of} on ${t.prev_date}. ${d.year}: ${t.gen}/${t.out_of} General/EWS.`,
        `NEET PG ${d.year} qualifying cut off: ${t.gen}/${t.out_of} General/EWS (${t.gen_pct} percentile), ${t.pwd} PwBD, ${t.res} SC/ST/OBC. No reduction notice listed yet. ${d.prevYear}: lowered to ${t.p_gen_to}/${t.p_out_of} on ${t.prev_date}.`,
        `NEET PG ${d.year} qualifying cut off: ${t.gen}/${t.out_of} for General/EWS. No reduction notice listed yet; ${d.prevYear}'s was lowered on ${t.prev_date}, for round 3.`,
      );
  return resolveMetadata(PATH, {
    title,
    description,
    keywords: `NEET PG cut off reduction ${d.year}, NEET PG percentile reduction ${d.year}, NEET PG cut off reduced, NEET PG qualifying percentile ${d.year}, NEET PG cut off ${d.year} lowered, NEET PG ${d.prevYear} cut off reduction, NEET PG ${d.year} percentile to marks, NEET PG ${d.year} round 3 vacant seats`,
  });
}

function NoticeRow({ x }: { x: CutNotice }) {
  return (
    <li className="flex gap-3 px-4 py-3.5">
      <FileText className="mt-1 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0">
        {x.url ? (
          <a href={x.url} target="_blank" rel="noopener noreferrer" data-placement="cut_reduction_notice" className="break-words text-[14.5px] font-semibold leading-snug text-foreground hover:text-primary hover:underline">
            {x.title}
            <ExternalLink className="ml-1 inline h-3.5 w-3.5 align-[-2px] text-muted-foreground" aria-hidden="true" />
          </a>
        ) : (
          <span className="break-words text-[14.5px] font-semibold leading-snug text-foreground">{x.title}</span>
        )}
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-muted-foreground">
          <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11.5px] font-semibold text-primary-strong">{x.by}</span>
          {x.on && <time dateTime={x.on}>{fmtDay(x.on)}</time>}
        </p>
        <NoticeSummary brief={x.brief} points={x.points} />
      </div>
    </li>
  );
}

export default async function NeetPgCutOffReductionPage() {
  const d = await load();
  const t = tokensOf(d);
  const out = !!d.notice;
  const denied = !out && !!d.adv;
  const [figures, contact, quick, labels] = await Promise.all([
    pageCopy("page.services.figures"),
    getContactInfo().catch(() => null),
    pageCopy("site.quick_form", { college: "Cut off reduction", topic: "Cut off reduction" }),
    toolLabels("branch_search"),
  ]);
  const tk = { ...t, years: figures.years, students: figures.students };
  const low = d.cur.lowered;
  const [copy, heroImage, hinglish] = await Promise.all([
    pageCopy("page.pg_cut_reduction", tk),
    pageHeroImage("page.pg_cut_reduction.hero", "page.neet_pg_marks_rank.hero"),
    hinglishFaqs(low ? "cut_reduction_low" : "cut_reduction", tk).catch(() => []),
  ]);
  // Once the year's marks are lowered, every line with a "_low" twin in the admin reads as that twin.
  const c = withLoweredCopy(copy, !!low);
  const r = d.cur.result;
  const a = d.after;
  const waNumber = (contact?.whatsappNumber || CONTACT_INFO.whatsapp).replace(/\D/g, "");
  const phone = contact?.phoneNumber || CONTACT_INFO.phone;
  const wa = (text: string) => `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;
  const formCopy = { name: quick.name, phone: quick.phone, rank: quick.rank, rank_hint: quick.rank_hint, button: quick.button, done: quick.done, privacy: quick.privacy };
  // "title | text" lines; a line left with an empty figure (no state rows, say) is dropped rather than shown with a gap.
  const points = (a ? c.plan_points : "")
    .split("\n")
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter((x) => x.length >= 2 && x[0] && x[1] && !/\s{2}|\(\s|\s\)|\b0 seat options/.test(x[1]))
    .map(([title, text]) => ({ title, text }));
  const histHead = c.hist_head.split("|").map((x) => x.trim());
  const hist = [...(low ? [c.hist_row_now] : []), ...c.hist_rows.split("\n")]
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter((x) => x.length >= 3 && x[0] && x[2] && !/\{|\}|\s{2}/.test(x.join(" ")));
  const lowestNegative = (d.prev.lowered?.rows.at(-1)?.score ?? 0) < 0;
  // The cut offs the eligibility check compares with: this year's lowered table once it is typed in, else the result's.
  const checkAgainst = d.cur.lowered ?? r;
  const readyItems = c.ready_items
    .split("\n")
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter((x) => x.length >= 2 && x[0] && x[1])
    .map(([q, fix]) => ({ q, fix }));
  const vsHead = c.vs_head.split("|").map((x) => x.trim());
  const vsRows = c.vs_rows
    .split("\n")
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter((x) => x.length >= 3 && x[0]);

  const latest = latestUpdates(d.red.latest, c.latest_lines, d.notice?.url);

  const faqs = [
    { question: c.faq_will_q, answer: out ? c.faq_will_out_a : denied ? c.faq_will_denied_a : c.faq_will_a },
    (!out || low) && r ? { question: c.faq_revised_q, answer: c.faq_revised_a } : null,
    low ? { question: c.faq_who_q, answer: c.faq_who_a } : null,
    low ? { question: c.faq_round_q_low, answer: c.faq_round_a_low } : null,
    low && t.l_gen_more ? { question: c.faq_more_q_low, answer: c.faq_more_a_low } : null,
    low ? { question: c.faq_again_q_low, answer: c.faq_again_a_low } : null,
    denied ? { question: c.faq_fake_q, answer: c.faq_fake_a } : null,
    !out ? { question: c.faq_spot_q, answer: c.faq_spot_a } : null,
    !out ? { question: c.faq_when_q, answer: c.faq_when_a } : null,
    !out && r ? { question: c.faq_gap_q, answer: c.faq_gap_a } : null,
    !out ? { question: c.faq_vacant_q, answer: c.faq_vacant_a } : null,
    !out ? { question: c.faq_committee_q, answer: c.faq_committee_a } : null,
    t.vac_clear ? { question: c.faq_vac_branch_q, answer: c.faq_vac_branch_a } : null,
    t.gen_share ? { question: c.faq_pct_how_q, answer: c.faq_pct_how_a } : null,
    t.pct7 && !out ? { question: c.faq_pct_low_q, answer: c.faq_pct_low_a } : null,
    { question: c.faq_rankbased_q, answer: c.faq_rankbased_a },
    r && !low ? { question: c.faq_what_q, answer: c.faq_what_a } : null,
    d.prev.lowered && d.prev.result ? { question: c.faq_prev_q, answer: c.faq_prev_a } : null,
    d.prev.lowered ? { question: c.faq_history_q, answer: c.faq_history_a } : null,
    d.prev.lowered ? { question: c.faq_zero_q, answer: c.faq_zero_a } : null,
    lowestNegative ? { question: c.faq_minus_q, answer: c.faq_minus_a } : null,
    { question: c.faq_register_q, answer: c.faq_register_a },
    d.prev.lowered ? { question: c.faq_mcc_q, answer: c.faq_mcc_a } : null,
    a?.stateLater.length ? { question: c.faq_state_q, answer: c.faq_state_a } : null,
    a?.clinical ? { question: c.faq_clinical_q, answer: c.faq_clinical_a } : null,
    a ? { question: c.faq_colleges_q, answer: c.faq_colleges_a } : null,
    { question: c.faq_rank_q, answer: c.faq_rank_a },
    low ? null : { question: c.faq_who_q, answer: c.faq_who_a },
    { question: c.faq_court_q, answer: c.faq_court_a },
    { question: c.faq_next_q, answer: c.faq_next_a },
    d.red.mds ? { question: c.faq_mds_q, answer: c.faq_mds_a } : null,
    !out ? { question: c.faq_hindi_q, answer: denied ? c.faq_hindi_denied_a : c.faq_hindi_a } : null,
    low ? { question: c.faq_hindi_q_low, answer: c.faq_hindi_a_low } : null,
    ...((!out && a) || low ? hinglish : []),
  ].filter((f): f is { question: string; answer: string } => !!f && !!f.question && !!f.answer);

  const waBtn = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-accent px-5 text-[15px] font-bold text-accent-foreground hover:bg-accent/90";
  const callBtn = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-border bg-card px-5 text-[15px] font-semibold text-foreground hover:border-primary/40";
  const mini = (title: string, head: [string, string], list: { label: string; value: string }[], note?: string) => (
    <div className="mb-5 break-inside-avoid overflow-hidden rounded-2xl border border-border bg-card">
      <table className="w-full text-left text-sm">
        <caption className="px-4 pt-3 text-left text-[13.5px] font-semibold text-foreground">{title}</caption>
        <thead className="border-b border-border text-[11.5px] uppercase tracking-wide text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-2 font-semibold">{head[0]}</th>
            <th scope="col" className="px-4 py-2 text-right font-semibold">{head[1]}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {list.map((x) => (
            <tr key={x.label}>
              <th scope="row" className="px-4 py-2 font-medium text-foreground">{x.label}</th>
              <td className="tnum px-4 py-2 text-right">{x.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {note && <p className="px-4 pb-3 pt-1 text-[12px] leading-relaxed text-muted-foreground">{note}</p>}
    </div>
  );

  const links = [
    { label: `NEET PG ${d.year} qualifying marks`, href: "/neet-pg-qualifying-marks", note: "Category wise, and what to do below them" },
    { label: `NEET PG ${d.year} marks vs rank`, href: "/neet-pg-marks-vs-rank", note: "Every score with its rank, from NBEMS's result" },
    { label: "NEET PG cut off, branch wise", href: "/neet-pg-cutoff", note: "The rank each branch closed at, round by round" },
    { label: "Clinical branches at a low rank", href: "/neet-pg-low-score-clinical-branches", note: "Where low ranks were admitted, and how" },
    { label: `NEET PG counselling ${d.year}`, href: `/neet-pg-counselling/${d.year}`, note: "MCC's rounds and results, and each state's" },
    { label: `NEET PG ${d.year} round 3`, href: `/neet-pg-counselling/${d.year}/round-3-result`, note: "MCC's dates and rules, and last year's round 3" },
    { label: "NEET PG choice filling", href: "/neet-pg-choice-filling", note: "Rounds, upgrades, deposits — MCC's rules" },
    { label: "Every authority's latest notices", href: "/neet-counselling-updates", note: "NBEMS, MCC and each state, newest first" },
  ];

  const table = (q: QualifyingNotice, reach: ScoreTable | undefined, caption: string) => (
    <div className="overflow-x-auto rounded-2xl border border-border bg-card">
      <table className="w-full min-w-[460px] text-left text-sm">
        <caption className="px-4 pt-3 text-left text-[13px] font-semibold text-foreground">{caption}</caption>
        <thead className="border-b border-border bg-surface-1 text-[12px] uppercase tracking-wide text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">Category</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">Percentile</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">Marks (out of {q.outOf})</th>
            {reach && <th scope="col" className="px-4 py-3 text-right font-semibold">Candidates at or above</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {q.rows.map((x) => (
            <tr key={x.category}>
              <th scope="row" className="px-4 py-3 font-medium text-foreground">{x.category}</th>
              <td className="tnum px-4 py-3 text-right text-muted-foreground">{x.percentile}</td>
              <td className="tnum px-4 py-3 text-right font-semibold">{x.score}</td>
              {reach && <td className="tnum px-4 py-3 text-right">{n(atOrAbove(reach, x.score))}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const pctCur = d.tCur ? percentileRows(d.tCur.rows, d.tCur.ranked) : [];
  const pctPrev = d.tPrev && d.prevYear !== d.year ? percentileRows(d.tPrev.rows, d.tPrev.ranked) : [];
  const plainCat = (s: string) => s.replace(/\s*\(.*\)$/, "");
  /** One year's percentiles in marks; the rows NBEMS declared (and lowered to) carry their label, matched by percentile. */
  const pctTable = (rows: typeof pctCur, tb: ScoreTable, declared: QualifyingNotice | null, lowered: QualifyingNotice | null, caption: string) => {
    const tag = (p: number) => {
      const out: string[] = [];
      for (const x of declared?.rows ?? []) if (parseInt(x.percentile, 10) === p) out.push(c.pct_declared.replace("{cat}", plainCat(x.category)));
      for (const x of lowered?.rows ?? [])
        if (parseInt(x.percentile, 10) === p) out.push(c.pct_lowered.replace("{cat}", plainCat(x.category)).replace("{when}", lowered!.date));
      return out;
    };
    return (
      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full min-w-[340px] text-left text-sm">
          <caption className="px-4 pt-3 text-left text-[13px] font-semibold text-foreground">{caption}</caption>
          <thead className="border-b border-border bg-surface-1 text-[12px] uppercase tracking-wide text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">Percentile</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">Marks (of {tb.outOf})</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">Last AIR (candidates at or above)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((x) => {
              const tags = tag(x.percentile);
              return (
                <tr key={x.percentile} className={tags.length ? "bg-primary-soft/40" : undefined}>
                  <th scope="row" className="px-4 py-2.5 font-medium text-foreground">
                    {ordinal(x.percentile)}
                    {tags.map((g) => (
                      <span key={g} className="mt-0.5 block text-[11.5px] font-normal text-primary-strong dark:text-primary">
                        {g}
                      </span>
                    ))}
                  </th>
                  <td className="tnum px-4 py-2.5 text-right font-semibold">{x.score}</td>
                  <td className="tnum px-4 py-2.5 text-right">{n(x.lastRank)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <main className="min-h-screen bg-background">
      <StructuredData
        data={[
          breadcrumb([
            { name: "Home", path: "/" },
            { name: "NEET PG cut off", path: "/neet-pg-cutoff" },
            { name: "Cut off reduction", path: PATH },
          ]),
          webPage({ name: `NEET PG cut off reduction ${d.year}`, description: out ? c.subtitle_out : denied ? c.subtitle_denied : c.subtitle_wait, path: PATH }),
          ...(faqs.length ? [faqPage(faqs)] : []),
        ]}
      />

      <DataHero
        crumbs={[{ label: "Home", href: "/" }, { label: "NEET PG cut off", href: "/neet-pg-cutoff" }, { label: "Cut off reduction" }]}
        eyebrow={c.eyebrow}
        title={c.title}
        accent={out ? c.accent_out : c.accent_wait}
        subtitle={out ? c.subtitle_out : denied ? c.subtitle_denied : c.subtitle_wait}
        image={heroImage}
        topic="document"
        cta={{ label: c.cta, href: "/neet-college-predictor?course=pg" }}
        telegram="hero_pg_cut_reduction"
        source={c.source}
        insights={[
          {
            icon: "spark" as const,
            label: c.tile_status,
            value: out ? c.tile_status_out : denied ? c.tile_status_denied : c.tile_status_wait,
            note: out ? t.notice_date : denied ? `${t.adv_by}, ${t.adv_date}` : "no notice listed yet",
          },
          // Lowered: the three revised marks, each with what it was. Otherwise the declared mark and last year's reduction.
          ...(low
            ? low.rows.slice(0, 3).map((x, i) => ({
                icon: "authority" as const,
                label: [c.tile_low_gen, c.tile_low_pwd, c.tile_low_res][i],
                value: `${x.score}/${low.outOf}`,
                note: `${x.percentile} percentile${r?.rows[i] ? `, was ${r.rows[i].score}` : ""}`,
              }))
            : []),
          ...(r && !low ? [{ icon: "authority" as const, label: c.tile_cur, value: `${r.rows[0].score}/${r.outOf}`, note: `General/EWS, ${r.rows[0].percentile} percentile` }] : []),
          ...(d.prev.lowered && !low ? [{ icon: "down" as const, label: c.tile_prev, value: `${d.prev.lowered.rows[0].score}/${d.prev.lowered.outOf}`, note: `General/EWS, ${d.prev.lowered.rows[0].percentile} percentile` }] : []),
          ...(t.p_more && !low ? [{ icon: "people" as const, label: c.tile_more, value: t.p_more, note: `more candidates at or above, ${d.prevYear}` }] : []),
        ]}
      />

      {/* ------------------------------------------------------- is it reduced */}
      <section className="container-custom pt-10 md:pt-14" id="status">
        <SectionHead
          icon="document"
          title={out ? c.status_title_out || c.status_title : c.status_title}
          intro={out ? c.status_out : denied ? c.status_denied : c.status_wait}
        />
        {d.notice && (
          <ul className="mt-5 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {(d.red.current.length ? d.red.current : [d.notice]).map((x) => (
              <NoticeRow key={`${x.url}-${x.title}`} x={x} />
            ))}
          </ul>
        )}
        {denied && d.adv && (
          <ul className="mt-5 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            <NoticeRow x={latest.find((x) => x.url === d.adv!.url) ?? d.adv} />
          </ul>
        )}
        {d.red.states.length > 0 && (
          <>
            <h3 className="font-heading mt-6 text-[16px] font-bold text-foreground">{c.states_title}</h3>
            <ul className="mt-3 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
              {d.red.states.map((x) => (
                <NoticeRow key={`${x.url}-${x.title}`} x={x} />
              ))}
            </ul>
          </>
        )}
      </section>

      {/* ------------------------------------------------------- latest updates (MCC's and NBEMS's notices, dated) */}
      {latest.length > 0 && (
        <section className="container-custom pt-10 md:pt-14" id="latest">
          <SectionHead icon="route" title={c.latest_title} intro={c.latest_intro} />
          <ul className="mt-5 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {latest
              .filter((x) => !(denied && x.url === d.adv?.url))
              .map((x) => (
                <NoticeRow key={`${x.url}-${x.title}`} x={x} />
              ))}
          </ul>
        </section>
      )}

      {/* ------------------------------------------------------- am I eligible? (score + category, against NBEMS's cut off) */}
      {checkAgainst && (
        <section className="container-custom pt-10 md:pt-14" id="check">
          <EligibilityCheck
            year={d.year}
            outOf={checkAgainst.outOf}
            cutoffs={checkAgainst.rows.map((x) => ({ label: x.category, score: x.score }))}
            before={low && r ? r.rows.map((x) => x.score) : undefined}
            rows={(d.tCur?.rows ?? []).map((x) => [x.score, x.rankMin, x.rankMax] as [number, number, number])}
            waNumber={waNumber}
            copy={{
              title: c.check_title,
              intro: c.check_intro,
              score: c.check_score,
              category: c.check_category,
              button: c.check_button,
              eligible: c.check_eligible,
              below: c.check_below,
              rank: c.check_rank,
              pct: c.check_pct,
              pct_below: c.check_pct_below,
              cta_eligible: c.check_cta_eligible,
              cta_below: c.check_cta_below,
              wa_eligible: c.check_wa_eligible,
              wa_below: c.check_wa_below,
              note: c.check_note,
              ...(low ? { newly: c.check_newly_low, wa_newly: c.check_wa_newly_low } : {}),
            }}
          />
        </section>
      )}

      {/* ------------------------------------------------------- the personal plan (the page's offer, high on the page) */}
      <section className="container-custom pt-10 md:pt-14" id="plan">
        <div className="grid gap-6 rounded-3xl border border-primary/20 bg-primary-soft/40 p-5 md:p-8 lg:grid-cols-[1.35fr_1fr]">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-wide text-primary-strong dark:text-primary">{c.plan_eyebrow}</p>
            <h2 className="font-heading mt-2 text-[clamp(1.35rem,2.4vw,1.85rem)] font-extrabold leading-tight text-foreground">{c.plan_title}</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{c.plan_intro}</p>
            {points.length > 0 && (
              <ul className="mt-5 space-y-3">
                {points.map((x) => (
                  <li key={x.title} className="flex gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                    <div>
                      <p className="text-[15px] font-semibold text-foreground">{x.title}</p>
                      <p className="mt-0.5 text-[14px] leading-relaxed text-muted-foreground">{x.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={wa(c.plan_wa_text)} target="_blank" rel="noopener noreferrer" data-placement="cut_reduction_plan_wa" className={waBtn}>
                <WhatsAppIcon size={18} aria-hidden="true" /> {c.plan_wa}
              </a>
              <a href={`tel:${phone}`} data-placement="cut_reduction_plan_call" className={callBtn}>
                <Phone className="h-4 w-4" aria-hidden="true" /> {c.plan_call}
              </a>
            </div>
            <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground">{c.plan_note}</p>
          </div>
          <div className="self-start rounded-2xl border border-border bg-card p-5">
            <p className="font-heading text-[16px] font-bold text-foreground">{c.plan_form_title}</p>
            <div className="mt-4">
              <QuickPgForm source="Cut off reduction page — personal plan" waHref={wa(c.plan_wa_text)} copy={formCopy} stacked formName="cut_reduction_plan" />
            </div>
            <RefundPromise variant="strip" placement="cut_reduction_plan" className="mt-4" />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------- this year's cut off, as declared */}
      {r && (
        <section className="container-custom pt-10 md:pt-14" id="qualifying">
          <SectionHead icon="chart" title={c.cur_title} intro={c.cur_intro} />
          {/* Once NBEMS lowers this year's cut off (lib/neetPgQualifying.ts, or typed in the admin), its marks stand beside the result's. */}
          {low ? (
            <div className="mt-5">
              <RevisedMarks
                lowered={low}
                result={r}
                reach={(s) => atOrAbove(d.tCur, s)}
                labels={{ category: c.rev_category, now: c.rev_now, before: c.rev_before, reach: c.rev_reach, more: c.rev_more }}
                caption={`NEET PG ${d.year}, marks out of ${low.outOf}`}
              />
            </div>
          ) : (
            <div className="mt-5">{table(r, d.tCur, `NEET PG ${d.year} — ${r.label.replace(/^NEET PG \d{4} — /, "")}, ${r.date}`)}</div>
          )}
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">
            {c.cur_note}{" "}
            {low && (
              <a href={low.source} target="_blank" rel="noopener noreferrer" data-placement="cut_reduction_notice" className="mr-3 inline-block font-semibold text-primary-strong hover:underline dark:text-primary">
                {c.rev_link}
              </a>
            )}
            <a href={r.source} target="_blank" rel="noopener noreferrer" className="inline-block font-semibold text-primary-strong hover:underline dark:text-primary">
              {c.rev_link_result}
            </a>
          </p>
        </section>
      )}

      {/* ------------------------------------------------------- every percentile in marks and rank */}
      {pctCur.length > 0 && (
        <section className="container-custom pt-10 md:pt-14" id="percentile-marks">
          <SectionHead icon="chart" title={c.pct_title} intro={c.pct_intro} />
          <div className={`mt-5 grid gap-5 ${pctPrev.length ? "lg:grid-cols-2" : ""}`}>
            {pctTable(pctCur, d.tCur!, d.cur.result, d.cur.lowered, `NEET PG ${d.year} — NBEMS's result`)}
            {pctPrev.length > 0 && pctTable(pctPrev, d.tPrev!, d.prev.result, d.prev.lowered, `NEET PG ${d.prevYear} — NBEMS's result`)}
          </div>
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">{c.pct_note}</p>
        </section>
      )}

      {/* ------------------------------------------------------- last year's reduction */}
      {d.prev.lowered && d.prev.result && (
        <section className="container-custom pt-10 md:pt-14" id="last-year">
          <SectionHead icon="trend" title={c.prev_title} intro={c.prev_intro} />
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            {table(d.prev.result, d.tPrev, `NEET PG ${d.prevYear} — declared with the result, ${d.prev.result.date}`)}
            {table(d.prev.lowered, d.tPrev, `NEET PG ${d.prevYear} — lowered, ${d.prev.lowered.date}`)}
          </div>
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">
            {c.prev_note}{" "}
            <a href={d.prev.lowered.source} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary-strong hover:underline dark:text-primary">
              NBEMS's notice →
            </a>
          </p>
        </section>
      )}

      {/* ------------------------------------------------------- this year's Round 3 vacancies (MCC's lists) */}
      {t.vac_clear && (
        <section className="container-custom pt-10 md:pt-14" id="round3-vacancy">
          <SectionHead icon="college" title={c.vac_title} intro={c.vac_intro} />
          <RoundVacancy
            data={d.vac}
            placement="cut_reduction_vacancy"
            labels={labels}
            copy={{
              tile_clear: c.vac_tile_clear,
              tile_virtual: c.vac_tile_virtual,
              tile_clinical: c.vac_tile_clinical,
              tile_colleges: c.vac_tile_colleges,
              branch_title: c.vac_branch_title,
              quota_title: c.vac_quota_title,
              state_title: c.vac_state_title,
              cat_title: c.vac_cat_title,
              note: c.vac_note,
            }}
          />
        </section>
      )}

      {/* ------------------------------------------------------- who got a seat after last year's reduction */}
      {a && (
        <section className="container-custom pt-10 md:pt-14" id="seats-after">
          <SectionHead icon="people" title={c.after_title} intro={c.after_intro} />
          <InsightCards
            className="mt-5"
            items={[
              { icon: "people", label: c.after_tile_seats, value: n(a.seats), note: c.after_tile_seats_note },
              { icon: "spark", label: c.after_tile_clinical, value: n(a.clinical), note: c.after_tile_clinical_note },
              { icon: "college", label: c.after_tile_colleges, value: n(a.colleges), note: c.after_tile_colleges_note },
              { icon: "authority", label: c.after_tile_aiq, value: t.after_aiq, note: c.after_tile_aiq_note },
            ]}
          />
          <h3 className="font-heading mt-8 text-[17px] font-bold text-foreground" id="seats-after-branches">
            {c.after_branch_title}
          </h3>
          {a.branches.length >= 8 && (
            <DataTools
              id="after-branches-tools"
              className="mt-3"
              targets={["after-branches"]}
              total={a.branches.length}
              placement="cut_reduction_branches"
              labels={labels}
              chips={[
                {
                  key: "kind",
                  label: "Kind",
                  options: (
                    [
                      ["clinical", "Clinical"],
                      ["para", "Para-clinical"],
                      ["pre", "Pre-clinical"],
                    ] as const
                  )
                    .filter(([k]) => a.branches.some((b) => b.kind === k))
                    .map(([value, label]) => ({ value, label })),
                },
              ]}
              sorts={[
                { key: "seats", label: "Most seats first", dir: "desc" },
                { key: "col", label: "Most colleges first", dir: "desc" },
                { key: "deep", label: "Highest last rank first", dir: "desc" },
                { key: "name", label: "Branch, A–Z", text: true },
              ]}
            />
          )}
          <div className="mt-3 overflow-x-auto rounded-2xl border border-border bg-card">
            <table id="after-branches" className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-border bg-surface-1 text-[11.5px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Branch</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Seats</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Colleges</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Last rank admitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {a.branches.map((b) => (
                  <tr
                    key={b.slug}
                    data-row=""
                    data-f-kind={b.kind}
                    data-s-name={b.name.toLowerCase()}
                    data-s-seats={b.seats}
                    data-s-col={b.colleges}
                    {...(b.deepest != null ? { "data-s-deep": b.deepest } : {})}
                  >
                    <th scope="row" className="px-4 py-2.5 font-medium">
                      <Link href={`/md-ms-india/branches/${b.slug}`} className="text-foreground hover:text-primary hover:underline">
                        {b.name}
                      </Link>
                    </th>
                    <td className="tnum px-4 py-2.5 text-right font-semibold">{n(b.seats)}</td>
                    <td className="tnum px-4 py-2.5 text-right text-muted-foreground">{n(b.colleges)}</td>
                    <td className="tnum px-4 py-2.5 text-right">{b.deepest != null ? n(b.deepest) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">{c.after_branch_note}</p>
          <div className="mt-8 lg:columns-2 lg:gap-5">
            {mini(c.after_family_title, ["Seat type", "Seats"], a.families.map((f) => ({ label: f.label, value: n(f.seats) })))}
            {mini(c.after_category_title, ["Category", "Seats"], a.categories.map((f) => ({ label: f.label, value: n(f.seats) })))}
            {mini(c.after_state_title, ["State", "Seats"], a.states.slice(0, 12).map((f) => ({ label: f.state, value: n(f.seats) })))}
            {a.stateLater.length > 0 &&
              mini(
                c.after_later_title,
                ["State", "Seat options"],
                a.stateLater.slice(0, 12).map((f) => ({ label: f.state, value: n(f.options) })),
                c.after_later_note,
              )}
          </div>
          <p className="text-[12.5px] leading-relaxed text-muted-foreground">{c.after_note}</p>
        </section>
      )}

      {/* ------------------------------------------------------- readiness, alone vs with us, and the closing ask */}
      {readyItems.length > 0 && (
        <section className="container-custom pt-12 md:pt-16" id="ready">
          <ReadinessCheck
            items={readyItems}
            waNumber={waNumber}
            copy={{ title: c.ready_title, intro: c.ready_intro, result: c.ready_result, gaps: c.ready_gaps, all: c.ready_all, cta: c.ready_cta, wa: c.ready_wa }}
          />
        </section>
      )}
      {vsRows.length > 0 && (
        <section className="container-custom pt-12 md:pt-16" id="alone-vs-expert">
          <h2 className="font-heading text-[clamp(1.3rem,2.3vw,1.75rem)] font-extrabold leading-tight text-foreground">{c.vs_title}</h2>
          <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-border bg-surface-1 text-[11.5px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="w-[24%] px-4 py-3 font-semibold">{vsHead[0]}</th>
                  <th scope="col" className="w-[36%] px-4 py-3 font-semibold">{vsHead[1]}</th>
                  <th scope="col" className="w-[40%] bg-accent-soft px-4 py-3 font-semibold text-foreground">{vsHead[2]}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {vsRows.map((x) => (
                  <tr key={x[0]}>
                    <th scope="row" className="px-4 py-3 font-semibold text-foreground">{x[0]}</th>
                    <td className="px-4 py-3 text-muted-foreground">{x[1]}</td>
                    <td className="bg-accent-soft/60 px-4 py-3 font-medium text-foreground">
                      <span className="inline-flex gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                        {x[2]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <section className="container-custom pt-10 md:pt-14" id="get-plan">
        <div className="rounded-3xl bg-primary-strong p-6 text-primary-foreground md:p-9">
          <h2 className="font-heading max-w-[32ch] text-[clamp(1.4rem,2.6vw,2rem)] font-extrabold leading-tight">{c.final_title}</h2>
          <p className="mt-3 max-w-[60ch] text-[15.5px] leading-relaxed opacity-90">{c.final_body}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={wa(c.plan_wa_text)} target="_blank" rel="noopener noreferrer" data-placement="cut_reduction_final_wa" className={waBtn}>
              <WhatsAppIcon size={18} aria-hidden="true" /> {c.final_wa}
            </a>
            <a
              href={`tel:${phone}`}
              data-placement="cut_reduction_final_call"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/40 px-5 text-[15px] font-semibold text-primary-foreground hover:bg-white/10"
            >
              <Phone className="h-4 w-4" aria-hidden="true" /> {c.final_call}
            </a>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------- the record, year by year */}
      {hist.length > 0 && (
        <section className="container-custom pt-10 md:pt-14" id="history">
          <SectionHead icon="route" title={c.hist_title} intro={c.hist_intro} />
          <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="border-b border-border bg-surface-1 text-[11.5px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  {histHead.map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {hist.map((x) => (
                  <tr key={x[0]}>
                    <th scope="row" className="whitespace-nowrap px-4 py-3 font-semibold text-foreground">{x[0]}</th>
                    <td className="px-4 py-3 text-muted-foreground">{x[1]}</td>
                    <td className="px-4 py-3">{x[2]}</td>
                    <td className="px-4 py-3 text-muted-foreground">{x[3] ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ------------------------------------------------------- NEET MDS this year (dental PG) */}
      {d.red.mds && (
        <section className="container-custom pt-10 md:pt-14" id="mds">
          <SectionHead icon="document" title={c.mds_title} intro={c.mds_intro} />
          <ul className="mt-5 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            <NoticeRow x={d.red.mds} />
          </ul>
          <p className="mt-2 text-[13px]">
            <Link href="/neet-mds-cutoff" className="font-semibold text-primary-strong hover:underline dark:text-primary">
              NEET MDS cut off, round by round →
            </Link>
          </p>
        </section>
      )}

      {/* ------------------------------------------------------- earlier NBEMS notices */}
      {d.red.earlier.length > 0 && (
        <section className="container-custom pt-10 md:pt-14" id="earlier">
          <SectionHead icon="route" title={c.earlier_title} intro={c.earlier_intro} />
          <ul className="mt-5 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {d.red.earlier.map((x) => (
              <NoticeRow key={`${x.year}-${x.url}`} x={x} />
            ))}
          </ul>
        </section>
      )}

      <DataPageEnd
        telegram={{ placement: "pg_cut_reduction" }}
        playbook={{ kind: "cutoff", placement: "cut_reduction" }}
        lead={{ level: "pg", source: "Cut off reduction page", title: c.lead_title, body: c.lead_body }}
      />

      {faqs.length > 0 && <FaqList title={c.faq_title} faqs={faqs} />}

      <LinkCards title={c.links_title} links={links} />
    </main>
  );
}

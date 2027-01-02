import type { Metadata } from "next";
import { getRoundVacancy } from "@/lib/mccVacancy";
import { notFound } from "next/navigation";
import { ExternalLink, FileText } from "lucide-react";
import Link from "@/components/ui/Link";
import { fitDescription, fitTitle } from "@/lib/seoTitle";
import { resolveMetadata } from "@/lib/content";
import { pageCopy, pageHeroImage } from "@/lib/pageCopy";
import { istStamp, pageModified } from "@/lib/pageChanged";
import { getPgProcessContent } from "@/lib/pgProcessContent";
import { getBranches } from "@/lib/branchQueries";
import { getPgStates } from "@/lib/pgStateQueries";
import {
  CUT_QUOTAS,
  ROUNDS,
  cueFor,
  getCounsellingYear,
  getRoundResult,
  getRoundState,
  roundBySlug,
  roundPath,
  roundSchedule,
  type CutCat,
  type CutQuota,
  type RoundResult,
  type RoundState,
} from "@/lib/mccResults";
import StructuredData, { breadcrumb, faqPage, webPage } from "@/components/seo/StructuredData";
import DataHero from "@/components/hero/DataHero";
import HeroBars from "@/components/hero/HeroBars";
import HeroFacts from "@/components/hero/HeroFacts";
import { type Insight } from "@/components/ui/InsightCards";
import SectionHead from "@/components/ui/SectionHead";
import CiteThis from "@/components/seo/CiteThis";
import TelegramJoin from "@/components/engage/TelegramJoin";
import TelegramRoundAlert from "@/components/engage/TelegramRoundAlert";
import RoundCuts from "@/components/mcc/RoundCuts";
import RoundWatch from "@/components/mcc/RoundWatch";
import ScheduleRevisionNote from "@/components/mcc/ScheduleRevisionNote";
import CounselCard from "@/components/lead/CounselCard";
import { getSeatMatrixOverview } from "@/lib/pgSeatData";
import { ROUND_RULES, SOURCES } from "@/lib/choiceFillingRules";
import { getStateRoundIndex } from "@/lib/stateRoundPages";
import { getMccRoundNotices } from "@/lib/stateNotices";

/**
 * /neet-pg-counselling/<year>/<round> (2026-10-21) — one round of MCC's NEET PG counselling, built by
 * itself: the mcc-worker container watches MCC's page, reads the result PDF and publishes it here
 * (lib/mccResults.ts). Three states:
 *   - awaited: MCC's dates from the admin's schedule and last year's same round;
 *   - out: MCC's own PDF link at once, while the PDF is read (a few minutes);
 *   - read: seats by branch, quota, category and state, and per branch the last rank admitted —
 *     only where three or more colleges admitted, so no college's own cut is ever printed.
 * The page never says how it gets there — no "we check every two minutes", no "read automatically"
 * (owner's rule, 2026-10-21: visitors see the result, not our methods). The result-day card
 * (CounselCard) sits high, before the long tables, because the decision a result forces is when a
 * counsellor is worth a call. An open tab follows the state by itself (components/mcc/RoundWatch).
 * Words from Admin → Content ("Page: NEET PG round result").
 */

type Params = { year: string; round: string };

const n = (v: number) => v.toLocaleString("en-IN");
const IST = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
const ist = (iso: string | null | undefined) => (iso ? `${IST.format(new Date(iso))} IST` : "");
const DAY = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
const DAY_IST = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" });
const CLOCK = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true });
const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** Has the last date named in a schedule cell ("2 – 7 Jan, till 11:30 AM of 7 Jan") gone by? It is over at midnight IST that night. */
function dayOver(text: string | null | undefined, year: number): boolean {
  const all = [...(text ?? "").matchAll(/(\d{1,2})\s+([A-Za-z]{3})/g)].filter((m) => MON.includes(m[2].toLowerCase()));
  const m = all[all.length - 1];
  if (!m) return false;
  const mon = MON.indexOf(m[2].toLowerCase());
  return Date.now() > Date.UTC(mon < 6 ? year + 1 : year, mon, Number(m[1]), 18, 30); // 24:00 IST
}
/** "2nd round", as searched ("neet pg 2nd round result 2026"). */
const ORDINAL: Record<number, string> = { 1: "1st round", 2: "2nd round", 3: "3rd round" };

async function load(params: Params) {
  if (!/^20\d\d$/.test(params.year)) return null;
  const year = Number(params.year);
  const spec = roundBySlug(params.round);
  if (!spec) return null;
  const current = await getCounsellingYear();
  if (year > current) return null;
  const state = await getRoundState(year, spec.round);
  // An earlier year's round we hold no result for, or a special stray round nobody has announced,
  // is not a page.
  if (state.status === "pending" && !(year === current && spec.order <= 4)) return null;
  const [result, prev, schedule] = await Promise.all([
    state.status === "live" ? getRoundResult(year, spec.round) : Promise.resolve(null),
    getRoundResult(year - 1, spec.round),
    year === current ? getPgProcessContent().then((c) => c.schedule) : Promise.resolve([]),
  ]);
  const when = roundSchedule(spec, year, schedule);
  // The round after this one and its dates, for "when is round 3" on a round 2 page (searched on result day, 2026-11-20).
  const nextSpec = ROUNDS.find((r) => r.order === spec.order + 1 && r.order <= 4) ?? null;
  const nextWhen = nextSpec ? roundSchedule(nextSpec, year, schedule) : null;
  // This counselling's own rules for the round (MCC's 2026 bulletin) — only for the year they were written for.
  const rule = year === current ? ROUND_RULES.find((r) => r.round.toLowerCase() === spec.round.toLowerCase()) ?? null : null;
  // MCC's own steps for the round (registration, choice filling, locking, result, reporting), when the admin's
  // schedule carries them — "neet pg round 2 choice filling date" (2026-11-05).
  const row = spec.schedule ? schedule.find((r) => r.round.trim().toLowerCase() === spec.schedule) : undefined;
  const steps = row && (row.choiceFilling || row.registration) ? row : null;
  // Of the rounds still awaited this year, only the next one is worth a search engine's time.
  let indexable = state.status !== "pending";
  if (!indexable) {
    const states = await Promise.all(ROUNDS.filter((r) => r.order <= 4).map((r) => getRoundState(year, r.round)));
    const next = ROUNDS.find((r, i) => r.order <= 4 && states[i]?.status === "pending");
    indexable = next?.slug === spec.slug;
  }
  return { year, spec, current, state, result: result && result.total ? result : null, prev, when, steps, row, indexable, nextSpec, nextWhen, rule };
}

function kindOf(state: RoundState, body: { status_final: string; status_provisional: string; status_result: string; status_out: string; status_pending: string }) {
  if (state.status === "pending") return { word: "", label: body.status_pending };
  if (state.status !== "live") return { word: state.kind === "result" ? "" : state.kind ?? "", label: body.status_out };
  const k = state.kind ?? "result";
  return { word: k === "result" ? "" : k, label: k === "final" ? body.status_final : k === "provisional" ? body.status_provisional : body.status_result };
}

export async function generateMetadata(props: { params: Promise<Params> }): Promise<Metadata> {
  const params = await props.params;
  const d = await load(params);
  if (!d) return { title: "Not found", robots: { index: false, follow: false } };
  const { year, spec, state, result, prev, when } = d;
  const hold = d.year === d.current ? d.row?.hold ?? null : null;
  const path = roundPath(year, spec.slug);
  const lc = spec.label.toLowerCase();
  const T = spec.round; // "Round 1", "Stray Vacancy Round"
  const nth = ORDINAL[spec.order];
  const keywords = `NEET PG ${year} ${lc} result, NEET PG ${lc} result, NEET PG ${lc} cutoff ${year}, MCC PG ${lc} allotment result, NEET PG ${year} counselling result, NEET PG ${lc} result PDF, NEET PG ${lc} seat allotment${nth ? `, NEET PG ${nth} result ${year}` : ""}`;
  let meta: Metadata;
  if (result) {
    const split = result.upgraded ? ` (${n(result.fresh)} fresh, ${n(result.upgraded)} upgraded)` : "";
    const final = state.kind === "final" ? "final " : "";
    // Searched as "neet pg round 1 result 2026", "neet pg 2026 round 1 result", "neet pg round 1 counselling
    // result 2026", "neet pg cut off rank branch wise" (Search Console, 21–25 Oct 2026) — the result first,
    // then the cut off and closing rank people open it for.
    // Result day of the running counselling (2026-11-20, Search Console + autocomplete): "neet pg round 2 counselling
    // result 2026", "… result pdf", "… seat allotment", "… provisional result", "… result date", "… cut off". The
    // title says it is out and names what people open it for; the description says provisional or final, and when.
    const day = state.detectedAt ? DAY_IST.format(new Date(state.detectedAt)).replace(/\s\d{4}$/, "") : "";
    const kindWord = state.kind === "provisional" ? "provisional" : state.kind === "final" ? "final" : "";
    const running = year === d.current;
    meta = await resolveMetadata(path, {
      title: fitTitle(
        ...(running ? [`NEET PG ${T} Result ${year} Out: Seat Allotment, Cut Off & PDF`, `NEET PG ${T} Result ${year} Out: Seat Allotment & Cut Off`] : []),
        `NEET PG ${T} Result ${year}: Branch Wise Cut Off & Closing Rank`,
        `NEET PG ${T} Result ${year}: Branch Wise Cut Off`,
        `NEET PG ${year} ${T} Result: Branch Wise Last Rank`,
        `NEET PG ${year} ${T} Result`,
      ),
      description: fitDescription(
        ...(running && day
          ? [
              `NEET PG ${year} ${lc} result${kindWord ? ` (${kindWord}, ${day})` : ` (${day})`}: ${n(result.total)} seats allotted. Branch-wise cut off by category, MCC's result PDF and the last date to join.`,
              `NEET PG ${year} ${lc} result${kindWord ? ` (${kindWord})` : ""}: ${n(result.total)} seats allotted. Branch-wise cut off by category, MCC's PDF and the joining date.`,
            ]
          : []),
        `MCC's ${final}NEET PG ${year} ${lc} counselling result: ${n(result.total)} seats allotted${split}. Branch-wise cut off — the last rank admitted — by category, for AIQ, deemed and DNB seats.`,
        `MCC's ${final}NEET PG ${year} ${lc} result: ${n(result.total)} seats allotted. Branch-wise cut off (last rank admitted) by category, for AIQ, deemed and DNB seats.`,
        `MCC's NEET PG ${year} ${lc} result: ${n(result.total)} seats allotted. Branch-wise last rank admitted by category, for AIQ, deemed and DNB seats.`,
      ),
      keywords,
    });
  } else if (state.status !== "pending") {
    meta = await resolveMetadata(path, {
      title: fitTitle(`NEET PG ${year} ${T} Result Out: MCC Allotment PDF`, `NEET PG ${year} ${T} Result Out`),
      description: fitDescription(
        `MCC has published the NEET PG ${year} ${lc} result. MCC's own PDF link here, with seats by branch, quota and category and the branch-wise last rank.`,
      ),
      keywords,
    });
  } else if (hold?.resumed) {
    // The round moves again without new dates (2026-12-20): "neet pg 2026 round 3 result" is answered as it stands.
    const now = hold.resumed.text.replace(/\.$/, "");
    meta = await resolveMetadata(path, {
      title: fitTitle(
        `NEET PG ${T} Result ${year}: Not Out Yet, Date & Choice Filling`,
        `NEET PG ${T} Result ${year}: Not Out Yet, Latest Date`,
        `NEET PG ${year} ${T} Result: Not Out Yet`,
      ),
      description: fitDescription(
        ...(prev ? [`NEET PG ${year} ${lc} result is not out yet. ${now}. ${prev.year}'s cut off here.`] : []),
        `NEET PG ${year} ${lc} result is not out yet. ${now}.`,
        `NEET PG ${year} ${lc} result is not out yet. MCC's latest notice, the choice filling status and the rules of the round are here.`,
      ),
      keywords: `${keywords}, NEET PG ${year} ${lc} result date, NEET PG ${year} ${lc} choice filling last date`,
    });
  } else if (hold) {
    // MCC has put the round on hold (2026-11-17, Round 2: the Madras High Court's interim stay) — said in the title, as it
    // is searched ("neet pg round 2 result on hold"), with MCC's reason in the description.
    meta = await resolveMetadata(path, {
      // "neet pg 3rd round counselling 2026" was the round's biggest search on hold (Search Console, Dec 2026), "result" next.
      title: fitTitle(
        `NEET PG ${T} Counselling ${year} On Hold: Result, Cut Off & Dates`,
        `NEET PG ${T} Counselling ${year} On Hold: Result & Dates`,
        `NEET PG ${T} Result ${year} On Hold: MCC's Latest Notice`,
        `NEET PG ${T} Result ${year} On Hold`,
        `NEET PG ${year} ${T} Result On Hold`,
      ),
      description: fitDescription(
        `NEET PG ${year} ${lc} result is on hold: ${hold.text.replace(/\.$/, "")}. MCC's notice is linked here; the result, seat allotment and branch-wise last rank are here the moment MCC declares it.`,
        `NEET PG ${year} ${lc} result is on hold: ${hold.text.replace(/\.$/, "")}. MCC's notice is linked here.`,
        // MCC's reason to its first clause, said as a reason ("every candidate step is paused while MCC reopens …").
        `NEET PG ${year} ${lc} result is on hold: ${hold.text.split(/\s\(|,|;/)[0].trim()}. MCC's notice, dates and rules here.`,
        `NEET PG ${year} ${lc} result is on hold: ${hold.text.split(/\s\(|,|;/)[0].trim()}. MCC's notice here.`,
        // The reason's first clause ("the Madras High Court's interim stay of 17 Nov 2026"), for a snippet that fits.
        `NEET PG ${year} ${lc} result is on hold after ${hold.text.split(/\s\(|,|;/)[0].trim()}. MCC's notice and the latest update here.`,
        `NEET PG ${year} ${lc} result is on hold — MCC's notice and the latest update here.`,
      ),
      keywords: `${keywords}, NEET PG ${lc} result on hold, NEET PG ${year} ${lc} stay`,
    });
  } else {
    const overdueMeta = !!when?.expected && Date.now() > when.expected.getTime() + 18.5 * 3600 * 1000; // past midnight IST after MCC's day
    const expected = when?.expected && !overdueMeta ? DAY.format(when.expected) : null;
    const expectedShort = expected?.replace(/\s\d{4}$/, "") ?? null; // "9 Jan"
    const steps = d.steps;
    meta = await resolveMetadata(path, {
      // "neet pg round 2 result 2026", "neet pg round 2 date", "neet pg round 2 cut off 2025" (autocomplete,
      // Oct 2026): before the result, the page shows MCC's dates and last year's same round — its cut off.
      // "… result date" and "… result time" are among the round's biggest searches (Search Console, Dec 2026 – Jan 2027):
      // the day itself is in the title while MCC's schedule prints it; choice filling leaves it once it has closed.
      title: fitTitle(
        ...(steps?.result && expectedShort
          ? dayOver(steps.choiceFilling, year)
            ? [`NEET PG ${T} Result ${year}: Date ${expectedShort}, Seat Allotment & Cut Off`, `NEET PG ${T} Result ${year}: Date ${expectedShort} & Seat Allotment`]
            : [`NEET PG ${T} Result ${year}: Date ${expectedShort}, Choice Filling & Cut Off`, `NEET PG ${T} Result ${year}: Date ${expectedShort} & Choice Filling`]
          : []),
        ...(steps?.choiceFilling ? [`NEET PG ${T} Result ${year}: Dates, Choice Filling & Cut Off`, `NEET PG ${year} ${T}: Choice Filling Dates & Result`] : []),
        ...(d.rule ? [`NEET PG ${T} Counselling ${year}: Date, Result, Rules & Cut Off`, `NEET PG ${T} ${year}: Date, Result, Rules & Cut Off`] : []),
        ...(prev ? [`NEET PG ${T} Result ${year}: Date, Seat Allotment & Cut Off`] : []),
        `NEET PG ${T} Result ${year}: Date & Seat Allotment`,
        `NEET PG ${year} ${T} Result: Date & Seat Allotment`,
        `NEET PG ${year} ${T} Result`,
      ),
      // The steps as the page prints them can run long ("10 – 15 Nov, from 1 PM of 10 Nov till 11:55 PM of 15 Nov");
      // a snippet takes the dates alone ("10 – 15 Nov", "16 Nov"), or it never fits and the dates never reach Google.
      description: fitDescription(
        ...(steps?.choiceFilling && steps.result
          ? (() => {
              const cf = steps.choiceFilling.split(",")[0].trim();
              // "16 Nov (provisional), 17 Nov (final)" → "17 Nov (final)": the day the result is due (owner, 2026-11-17).
              const res = steps.result.includes(",") ? steps.result.split(",").pop()!.trim() : steps.result.split("(")[0].trim();
              const reg = steps.registration?.split(",")[0].trim();
              return [
                ...(overdueMeta
                  ? [`NEET PG ${year} ${lc} result: MCC's schedule said ${res}; not out yet. MCC's PDF, seat allotment and branch-wise last rank here the moment it is out.`]
                  : []),
                ...(dayOver(steps.choiceFilling, year)
                  ? [`NEET PG ${year} ${lc} result date: ${res}, as per MCC's schedule${steps.reporting ? `; joining ${steps.reporting.split(",")[0].trim()}` : ""}. MCC's PDF, seat allotment and branch-wise last rank here the moment it is out.`]
                  : []),
                `NEET PG ${year} ${lc} result date: ${res}, as per MCC's schedule. Choice filling ${cf}. MCC's PDF, seat allotment and branch-wise cut off here once it is out.`,
                `NEET PG ${year} ${lc}: ${reg ? `registration ${reg}, ` : ""}choice filling ${cf}, result ${res} as per MCC's schedule. MCC's PDF, seat allotment and branch-wise last rank here the moment it is out.`,
                `NEET PG ${year} ${lc}: choice filling ${cf}, result ${res} as per MCC's schedule. Seat allotment and branch-wise last rank here the moment it is out.`,
                `NEET PG ${year} ${lc}: choice filling ${cf}, result ${res} (MCC). Seat allotment and branch-wise last rank here when it is out.`,
              ];
            })()
          : []),
        ...(d.rule && when?.joinBy && !overdueMeta
          ? [
              `NEET PG ${year} ${lc}: ${when.window} as per MCC, joining by ${when.joinBy}. Who can take part, registration, the rules${prev ? ` and ${prev.year}'s ${lc} cut off, branch wise` : ""}.`,
              `NEET PG ${year} ${lc}: ${when.window} (MCC), joining by ${when.joinBy}. Who can take part, the rules${prev ? ` and ${prev.year}'s cut off` : ""}.`,
            ]
          : []),
        `NEET PG ${year} ${lc} result${expected ? `, expected around ${expected} as per MCC's schedule` : ""}: MCC's PDF, seat allotment and branch-wise last rank, here the moment it is out${prev ? `. ${prev.year}'s figures meanwhile` : ""}.`,
      ),
      keywords: d.rule
        ? `${keywords}, NEET PG ${lc} date ${year}, NEET PG ${lc} rules, NEET PG ${lc} registration, NEET PG ${lc} eligibility${d.rule.alias ? ", NEET PG mop up round" : ""}`
        : keywords,
    });
  }
  return d.indexable ? meta : { ...meta, robots: { index: false, follow: true } };
}

/** Last year's ranks by family and course, for the line under each rank. */
function prevCuts(r: RoundResult | null) {
  if (!r) return null;
  const out: Partial<Record<CutQuota, Record<string, Partial<Record<CutCat, number>>>>> = {};
  for (const q of CUT_QUOTAS) out[q.key] = Object.fromEntries(r.cuts[q.key].map((b) => [b.course, b.last]));
  return out;
}

export default async function RoundResultPage(props: { params: Promise<Params> }) {
  const params = await props.params;
  const d = await load(params);
  if (!d) notFound();
  const { year, spec, current, state, result, prev, when, steps, row, nextWhen, rule } = d;
  const path = roundPath(year, spec.slug);
  const [branchPages, pgStates, matrix, stateIndex] = await Promise.all([
    getBranches(),
    getPgStates(),
    year === current ? getSeatMatrixOverview() : Promise.resolve(null),
    // The same round in each state's own counselling (lib/stateRoundPages.ts): the running year only.
    year === current ? getStateRoundIndex().catch(() => null) : Promise.resolve(null),
  ]);
  const running = year === current;
  // MCC's own notices on this round, newest first ("neet pg round 3 latest news"); the rounds already out this year, for
  // "what time will the result come"; and on an earlier year's page, the running year's same round.
  const [notices, earlier, nowState, nowSchedule] = await Promise.all([
    running ? getMccRoundNotices(spec.order) : Promise.resolve([]),
    running ? Promise.all(ROUNDS.filter((r) => r.order < spec.order).map(async (r) => ({ r, s: await getRoundState(year, r.round) }))) : Promise.resolve([]),
    running ? Promise.resolve(null) : getRoundState(current, spec.round),
    running ? Promise.resolve([]) : getPgProcessContent().then((c) => c.schedule),
  ]);
  const nowWhen = nowState && nowState.status === "pending" ? roundSchedule(spec, current, nowSchedule) : null;
  const nowDue = nowWhen?.expected && Date.now() < nowWhen.expected.getTime() + 18.5 * 3600 * 1000 ? DAY.format(nowWhen.expected) : null;
  const pastTimes = earlier
    .filter(({ s }) => s.status === "live" && s.detectedAt)
    .map(({ r, s }) => `${r.label}'s by ${CLOCK.format(new Date(s.detectedAt!)).toUpperCase()} on ${DAY_IST.format(new Date(s.detectedAt!))}`);
  const stateRounds = (stateIndex?.entries ?? []).filter((e) => e.order === spec.order).sort((a, b) => a.state.localeCompare(b.state));
  const stateCopy = stateRounds.length ? await pageCopy("page.pg_state_round", { round: spec.label, year }) : null;
  const stateSlug = new Map(pgStates.map((s) => [s.name, s.slug]));
  const branchSlugs = branchPages.map((b) => b.slug);
  const hasBranch = new Set(branchSlugs);

  // The year before, for "last year" lines — and the one before that, for its own comparison line.
  const prevPrev = !result && prev ? await getRoundResult(year - 2, spec.round) : null;
  const shown = result ?? prev; // what the branch table shows: this year's result, else last year's
  const shownPrev = result ? prev : prevPrev;

  // The round after this one — what a seat holder can still try for — and how many moved up in it last year.
  const nextSpec = ROUNDS.find((r) => r.order === spec.order + 1 && r.order <= 4) ?? null;
  const nextLastYear = nextSpec ? await getRoundResult(year - 1, nextSpec.round) : null;

  const body0 = await pageCopy("page.pg_round.body", {});
  const kind = kindOf(state, body0);
  const expected = when?.expected ? DAY.format(when.expected) : null;
  const lc = spec.label.toLowerCase();
  const tokens = {
    year,
    round: spec.label,
    round_lc: lc,
    kind: kind.word,
    kind_label: kind.label,
    total: result ? n(result.total) : undefined,
    fresh: result ? n(result.fresh) : undefined,
    upgraded: result ? n(result.upgraded) : undefined,
    aiq_colleges_all: result ? n(result.colleges.aiq) : undefined,
    split: result && result.upgraded ? ` (${n(result.fresh)} fresh, ${n(result.upgraded)} upgraded)` : "",
    aiq_open_last: result?.aiqOpenLast ? n(result.aiqOpenLast) : undefined,
    aiq_colleges: result ? n(result.aiqOpenColleges) : undefined,
    prev_year: prev ? prev.year : year - 1,
    prev_total: prev ? n(prev.total) : undefined,
    expected: expected ?? undefined,
    window: when?.window,
    join_by: when?.joinBy ?? undefined,
    detected: ist(state.detectedAt),
    detected_day: state.detectedAt ? DAY_IST.format(new Date(state.detectedAt)) : undefined,
    published: ist(state.publishedAt ?? state.detectedAt),
    source_title: (result?.sourceTitle ?? state.sourceTitle ?? "").trim(),
    next_round: nextSpec ? nextSpec.label.toLowerCase() : "the next round",
    next_upgrades: nextLastYear?.upgraded ? n(nextLastYear.upgraded) : undefined,
    registration: steps?.registration,
    choice_filling: steps?.choiceFilling,
    choice_locking: steps?.choiceLocking,
    result_date: steps?.result,
    reporting: steps?.reporting,
    hold: year === current ? row?.hold?.text?.replace(/\.$/, "") : undefined,
    resumed: year === current ? row?.hold?.resumed?.text?.replace(/\.$/, "") : undefined,
    round_nth: ORDINAL[spec.order] ?? lc,
    next_window: nextWhen?.window,
    next_join_by: nextWhen?.joinBy ?? undefined,
    upgrade_rule: rule?.upgrade,
    leave_rule: rule?.leaving,
    who_rule: rule?.who,
    register_rule: rule?.register,
    seats_rule: rule?.seats,
    alias: rule?.alias,
    state_window: row?.state && row.state !== "—" ? row.state : undefined,
    state_join_by: row?.stateJoinBy && row.stateJoinBy !== "—" ? row.stateJoinBy : undefined,
    prev_aiq_open_last: prev?.aiqOpenLast ? n(prev.aiqOpenLast) : undefined,
    prev_aiq_colleges: prev ? n(prev.aiqOpenColleges) : undefined,
    past_times: pastTimes.length > 1 ? `${pastTimes.slice(0, -1).join(", ")} and ${pastTimes[pastTimes.length - 1]}` : pastTimes[0],
    current,
    current_due: nowDue ?? undefined,
  };
  const [copy, body, heroImage, shownBody] = await Promise.all([
    pageCopy("page.pg_round.hero", tokens),
    pageCopy("page.pg_round.body", tokens),
    pageHeroImage(`page.pg_round.${spec.slug}.hero`, "page.pg_round.hero"),
    // The branch table's comparison line names the year it compares with, which is two back while
    // this year's result is awaited and last year's is shown.
    pageCopy("page.pg_round.body", { ...tokens, prev_year: shownPrev?.year }),
  ]);

  const live = !!result;
  const out = !live && (state.status === "detected" || state.status === "failed");
  // A reporting date that has passed is history (2026-11-05: Round 1's page still said "closes 2 Nov" on 5 Nov).
  // "2 Nov" is the counselling year's (a January date the next year's); it is over at midnight IST that night.
  const joinPassed = dayOver(when?.joinBy, year);
  // MCC's day has passed (the window's last date, from midnight IST after it) and nothing
  // is out: say so, never "expected around" a past date (owner, 2026-11-17).
  const overdue = !live && !out && !!when?.expected && Date.now() > when.expected.getTime() + 18.5 * 3600 * 1000;
  // MCC has put the round on hold (the admin's schedule row carries MCC's reason): that, before any date.
  const held = !live && !out && year === current && !!row?.hold;
  const resumed = held && !!row?.hold?.resumed;
  const accent = live ? copy.accent_live : out ? copy.accent_out : resumed ? copy.accent_resumed : held ? copy.accent_hold : overdue ? copy.accent_overdue : expected && steps?.result ? copy.accent_due : expected ? copy.accent_pending : copy.accent_pending_nodate;
  const subtitle = live
    ? copy.subtitle_live
    : state.status === "failed"
      ? copy.subtitle_failed
      : out
        ? copy.subtitle_out
        : resumed
          ? copy.subtitle_resumed
        : held
          ? copy.subtitle_hold
        : overdue && steps?.result
          ? copy.subtitle_overdue
          : when
            ? copy.subtitle_pending
            : copy.subtitle_pending_nodate;
  const source = live ? (state.publishedAt ? copy.source_live : copy.source_archive) : copy.source_pending;

  // With a result, its figures are the insight cards under the words (2026-10-21) — the tiles repeated
  // three of them; before one, last year's figures are tiles.
  const stats = result
    ? []
    : prev
      ? [
          { label: body.stat_prev_total, value: n(prev.total), note: `${spec.label}, MCC` },
          ...(prev.upgraded ? [{ label: body.stat_prev_upgrades, value: n(prev.upgraded) }] : []),
          ...(prev.aiqOpenLast ? [{ label: body.stat_prev_aiq, value: n(prev.aiqOpenLast) }] : []),
        ]
      : [];

  const visual = result ? (
    <HeroBars
      title={copy.visual_title}
      caption={copy.visual_caption}
      rows={result.branches.slice(0, 7).map((b) => ({
        label: b.course,
        value: b.seats,
        display: n(b.seats),
        href: hasBranch.has(b.slug) ? `/md-ms-india/branches/${b.slug}` : undefined,
        note: `${n(b.colleges)} colleges`,
      }))}
    />
  ) : (
    <HeroFacts
      title={copy.visual_title_waiting}
      facts={[
        ...(out
          ? [
              { label: body.fact_published, value: ist(state.detectedAt), wide: true },
              { label: body.fact_reading, value: state.status === "failed" ? body.fact_reading_failed : body.fact_reading_now, wide: true },
            ]
          : []),
        ...(!out && !held && !overdue && expected && steps?.result ? [{ label: body.fact_result_date, value: expected, wide: true }] : []),
        ...(when ? [{ label: body.fact_window, value: when.window }] : []),
        ...(when?.joinBy ? [{ label: body.fact_join, value: when.joinBy }] : []),
        ...(matrix && matrix.year === year ? [{ label: body.fact_matrix, value: n(matrix.total), wide: true }] : []),
      ]}
    />
  );

  const insights: Insight[] = result
    ? [
        { icon: "people", label: body.insight_total, value: n(result.total), note: body.insight_total_note },
        result.upgraded
          ? { icon: "college" as const, label: body.insight_fresh, value: n(result.fresh), note: `MCC, ${year}` }
          : { icon: "college" as const, label: body.stat_colleges, value: n(result.colleges.aiq), note: `MCC, ${year}` },
        ...(result.upgraded ? [{ icon: "spark" as const, label: body.insight_upgraded, value: n(result.upgraded), note: body.insight_upgraded_note }] : []),
        ...(result.aiqOpenLast ? [{ icon: "authority" as const, label: body.insight_aiq, value: n(result.aiqOpenLast), note: body.insight_aiq_note }] : []),
        ...(prev ? [{ icon: "compare" as const, label: body.insight_prev, value: n(prev.total), note: body.insight_prev_note }] : []),
      ]
    : [];

  const dueAnswered = !result && !out && !held && !overdue && !!expected && !!steps?.result && !!steps.reporting;
  const faqs = [
    // A round that was on hold and moves again: the result, its date, choice filling and the hold, as searched.
    ...(resumed
      ? [
          { question: body.faq_h_out_q, answer: body.faq_h_out_a },
          { question: body.faq_h_when_q, answer: body.faq_h_when_a },
          { question: body.faq_h_choice_q, answer: body.faq_h_choice_a },
          { question: body.faq_h_why_q, answer: body.faq_h_why_a },
        ]
      : []),
    // The awaited round's biggest questions first (Search Console, 26 Dec 2026 – 1 Jan 2027): its date, whether it is out,
    // and the time of day, which MCC never gives — so the times of this year's earlier rounds.
    ...(dueAnswered
      ? [
          { question: body.faq_due_q, answer: body.faq_due_a },
          ...(pastTimes.length ? [{ question: body.faq_time_q, answer: body.faq_time_a }] : []),
          { question: body.faq_isout_q, answer: body.faq_isout_a },
        ]
      : []),
    ...(!result && steps?.choiceFilling && steps.choiceLocking && steps.registration && steps.result && steps.reporting
      ? [{ question: body.faq_dates_q, answer: body.faq_dates_a }]
      : []),
    ...(result ? [{ question: body.faq1_q, answer: body.faq1_a }] : []),
    ...(result?.aiqOpenLast ? [{ question: body.faq2_q, answer: body.faq2_a }] : []),
    ...(result && state.detectedAt ? [{ question: body.faq3_live_q, answer: body.faq3_live_a }] : []),
    // Result day's own questions (2026-11-20): provisional or final, the last date to join, what an upgrade does,
    // and when the next round is — each only where this counselling's facts answer it.
    ...(result && year === current && state.kind === "provisional" ? [{ question: body.faq_prov_q, answer: body.faq_prov_a }] : []),
    ...(result && year === current && when?.joinBy && rule ? [{ question: body.faq_join_q, answer: body.faq_join_a }] : []),
    ...(result && year === current && result.upgraded && rule ? [{ question: body.faq_upgrade_q, answer: body.faq_upgrade_a }] : []),
    // "Can I resign a round 2 seat?" once the result is out too (2026-11-23: MCC's resignation window of 23–25 Nov
    // is in the round's rule) — the awaited round's question, asked of a round whose seats are now held.
    ...(result && year === current && rule ? [{ question: body.faq_r_leave_q, answer: body.faq_r_leave_a }] : []),
    ...(result && year === current && nextSpec && nextWhen?.window && nextWhen.joinBy ? [{ question: body.faq_next_q, answer: body.faq_next_a }] : []),
    ...(!result && when?.joinBy && !dueAnswered ? [{ question: body.faq3_q, answer: body.faq3_a }] : []),
    // The awaited round's own questions (2026-11-20, Round 3): dates for both counsellings, who can take part,
    // registration, seats, resigning, upgrading, last year's cut off and the round's other name — from the bulletin.
    ...(!result && !held && rule && when?.window && row?.state && row.state !== "—" ? [{ question: body.faq_r_when_q, answer: body.faq_r_when_a }] : []),
    ...(!result && rule?.who ? [{ question: body.faq_r_who_q, answer: body.faq_r_who_a }] : []),
    ...(!result && rule?.register ? [{ question: body.faq_r_register_q, answer: body.faq_r_register_a }] : []),
    ...(!result && rule?.seats ? [{ question: body.faq_r_seats_q, answer: body.faq_r_seats_a }] : []),
    ...(!result && rule ? [{ question: body.faq_r_leave_q, answer: body.faq_r_leave_a }] : []),
    ...(!result && rule ? [{ question: body.faq_r_upgrade_q, answer: body.faq_r_upgrade_a }] : []),
    ...(!result && prev?.aiqOpenLast ? [{ question: body.faq_r_prev_q, answer: body.faq_r_prev_a }] : []),
    ...(!result && rule?.alias ? [{ question: body.faq_r_alias_q, answer: body.faq_r_alias_a }] : []),
    { question: body.faq4_q, answer: body.faq4_a },
    ...(result && prev ? [{ question: body.faq5_q, answer: body.faq5_a }] : []),
  ];
  const nextSteps = (when?.joinBy ? (joinPassed ? body.next_items_closed : body.next_items) : body.next_items_nodate)
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const otherRounds = await Promise.all(
    ROUNDS.filter((r) => r.slug !== spec.slug).map(async (r) => ({ r, s: await getRoundState(year, r.round) })),
  );
  const roundLinks = otherRounds.filter(({ r, s }) => s.status !== "pending" || (year === current && r.order <= 4));

  // The result alert on Telegram (2026-10-22): this round's while its result is awaited — the first thing to
  // do then, so before the counsellor card — and the next round's once it is out, after the card. An earlier
  // year's page invites to the counselling's next result (the shell's cue); the last round invites to nothing.
  const awaited = year === current && state.status === "pending";
  const alertRound = year === current ? (awaited ? cueFor(year, spec) : nextSpec ? cueFor(year, nextSpec) : null) : undefined;
  const topGap = state.sourceUrl ? "pt-8" : "pt-10";
  const roundAlert = (first: boolean) => (
    <TelegramRoundAlert
      round={alertRound}
      withYear={year !== current}
      placement={`round_alert_${spec.slug}`}
      className={first ? topGap : year === current ? "pt-6" : topGap}
    />
  );
  const modified = await pageModified(path, state.updatedAt);

  return (
    <main className="min-h-screen bg-background">
      <StructuredData
        data={[
          breadcrumb([
            { name: "Home", path: "/" },
            { name: `NEET PG counselling ${year}`, path: `/neet-pg-counselling/${year}` },
            { name: `${spec.label} result`, path },
          ]),
          webPage({
            name: `NEET PG ${year} ${spec.label} result`,
            description: subtitle,
            path,
            ...(state.publishedAt ? { datePublished: istStamp(state.publishedAt) } : {}),
            ...(modified ? { dateModified: modified } : {}),
          }),
          faqPage(faqs),
        ]}
      />
      <RoundWatch year={year} round={spec.round} status={live ? "live" : state.status} updating={state.updating} label={body.watch_reload} />

      <DataHero
        crumbs={[
          { label: "Home", href: "/" },
          { label: `NEET PG counselling ${year}`, href: `/neet-pg-counselling/${year}` },
          { label: `${spec.label} result` },
        ]}
        eyebrow={copy.eyebrow}
        title={copy.title}
        accent={accent}
        subtitle={subtitle}
        image={heroImage}
        topic="document"
        stats={stats}
        cta={{ label: live && nextSpec ? copy.cta_live : copy.cta, href: "/neet-college-predictor?course=pg" }}
        telegram="hero_pg_round"
        source={source}
        visual={visual}
        insights={insights}
      />

      {/* MCC's own PDF — the first thing anybody wants on result day. */}
      {state.sourceUrl && (
        <section className="container-custom relative z-10 -mt-8">
          <div className="flex flex-col gap-4 rounded-2xl border border-primary/30 bg-card p-5 shadow-lift sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-strong dark:text-primary" aria-hidden="true">
                <FileText className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">{copy.mcc_box_title}</p>
                <p className="mt-0.5 font-semibold leading-snug text-foreground [overflow-wrap:anywhere]">{state.sourceTitle}</p>
                {state.detectedAt && <p className="mt-0.5 text-[13px] text-muted-foreground">{ist(state.detectedAt)}</p>}
              </div>
            </div>
            <a
              href={state.sourceUrl}
              target="_blank"
              rel="noopener"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              {copy.mcc_link} <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
          {state.updating && (
            <p className="mt-3 rounded-2xl border border-border bg-surface-2 px-5 py-3 text-[14px] text-muted-foreground">{body.updating_note}</p>
          )}
        </section>
      )}

      {/* An earlier year's result is often what a search for this year's opens: the way to the running round, first thing. */}
      {nowState && body.now_link && (
        <section className={`container-custom ${topGap}`}>
          <Link
            href={roundPath(current, spec.slug)}
            data-placement="round_past_to_current"
            className="flex flex-col gap-1 rounded-2xl border border-primary/30 bg-primary-soft px-5 py-4 transition-colors hover:border-primary sm:flex-row sm:items-center sm:justify-between sm:gap-6"
          >
            <span className="font-heading text-[17px] font-bold leading-snug text-primary-strong dark:text-primary">{body.now_link} →</span>
            <span className="text-[14px] leading-snug text-foreground/80">
              {nowState.status !== "pending" ? body.now_note_out : nowDue ? body.now_note_due : body.now_note}
            </span>
          </Link>
        </section>
      )}

      {awaited && roundAlert(true)}

      {/* MCC posted a notice moving this round's dates that is not read in yet: the dates below may change. */}
      {year === current && row?.revision && (
        <section className="container-custom pt-6">
          <ScheduleRevisionNote rows={[row]} />
        </section>
      )}

      {/* ------------------------------ the round's dates, MCC's own steps ------------------------------ */}
      {year === current && (steps || when) && (
        <section className={`container-custom ${awaited ? "pt-6" : "pt-10"}`} id="dates">
          <SectionHead icon="route" title={body.dates_title} intro={body.dates_intro} />
          <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="dt w-full min-w-[420px] text-left text-sm">
              <tbody className="divide-y divide-border">
                {(
                  [
                    [body.dates_registration, steps?.registration],
                    [body.dates_choice_filling, steps?.choiceFilling],
                    [body.dates_choice_locking, steps?.choiceLocking],
                    [body.dates_result, steps?.result],
                    [body.dates_reporting, steps?.reporting],
                    [body.dates_aiq_window, when?.window],
                    [body.dates_aiq_join, when?.joinBy],
                    [body.dates_state_window, row?.state],
                    [body.dates_state_join, row?.stateJoinBy],
                  ] as const
                )
                  .filter(([label, v]) => label && v && v !== "—")
                  .map(([label, v]) => (
                    <tr key={label}>
                      <th scope="row" className="w-[40%] px-4 py-3 font-medium text-foreground">{label}</th>
                      <td className="px-4 py-3">{v}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          {(steps ?? row)?.sourceUrl && (
            <p className="mt-2 text-[13px] text-muted-foreground">
              <a href={(steps ?? row)!.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary-strong hover:underline">
                {body.dates_source}
              </a>
              {(steps ?? row)?.source ? ` — ${(steps ?? row)!.source}` : ""}
            </p>
          )}
        </section>
      )}

      {/* ------------------------------ MCC's own notices on this round, newest first ------------------------------ */}
      {notices.length > 0 && !joinPassed && (
        <section className="container-custom pt-8" id="latest">
          <SectionHead icon="list" title={body.news_title} intro={body.news_intro} />
          <ul className="mt-5 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {notices.map((x) => (
              <li key={`${x.url}-${x.title}`} className="grid gap-x-5 gap-y-0.5 px-4 py-3 sm:grid-cols-[6.5rem_1fr]">
                <time dateTime={x.on.slice(0, 10)} className="tnum text-[13px] font-semibold leading-6 text-muted-foreground">
                  {DAY_IST.format(new Date(x.on))}
                </time>
                {x.url ? (
                  <a
                    href={x.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-placement="round_mcc_notice"
                    className="text-[14.5px] font-semibold leading-snug text-foreground [overflow-wrap:anywhere] hover:text-primary hover:underline"
                  >
                    {x.title}
                    <ExternalLink className="ml-1 inline h-3.5 w-3.5 align-[-2px] text-muted-foreground" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="text-[14.5px] font-semibold leading-snug text-foreground">{x.title}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ------------------------------ the round's rules, MCC's bulletin (this year's counselling) ------------------------------ */}
      {rule && (
        <section className="container-custom pt-8" id="rules">
          <SectionHead icon="authority" eyebrow={body.rules_eyebrow} title={body.rules_title} intro={body.rules_intro} />
          <div className="mt-5 gap-3 md:columns-2 [&>div]:mb-3 [&>div]:break-inside-avoid">
            {(
              [
                [body.rules_who, rule.who],
                [body.rules_register, rule.register],
                [body.rules_seats, rule.seats],
                [body.rules_choices, rule.choices],
                [body.rules_after, rule.after],
                [body.rules_upgrade, rule.upgrade],
                [body.rules_leaving, rule.leaving],
              ] as const
            )
              .filter(([label, v]) => label && v)
              .map(([label, v]) => (
                <div key={label} className="rounded-2xl border border-border bg-card p-4">
                  <p className="text-[12px] font-bold uppercase tracking-wide text-primary-strong dark:text-primary">{label}</p>
                  <p className="mt-1.5 text-[14.5px] leading-relaxed text-foreground">{v}</p>
                </div>
              ))}
          </div>
          <p className="text-[13px] text-muted-foreground">
            <a href={SOURCES.bulletin.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary-strong hover:underline">
              {SOURCES.bulletin.title}
            </a>
            {` — ${SOURCES.bulletin.by}, ${SOURCES.bulletin.date}`}
            {/* A rule that also rests on a later MCC notice (a resignation window) names that notice too. */}
            {rule.sources
              .filter((k) => k !== "bulletin")
              .map((k) => (
                <span key={k}>
                  {"; "}
                  <a href={SOURCES[k].url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary-strong hover:underline">
                    {SOURCES[k].title}
                  </a>
                  {` — ${SOURCES[k].date}`}
                </span>
              ))}
          </p>
          {/* Newly eligible candidates join from round 3 and the stray round, so those pages point to the reduction page. */}
          {/round 3|stray/i.test(spec.round) && body.reduction_link && (
            <p className="mt-2 text-[13.5px]">
              <Link href="/neet-pg-cut-off-reduction" data-placement="round_rules_reduction" className="font-semibold text-primary-strong hover:underline dark:text-primary">
                {body.reduction_link} →
              </Link>
            </p>
          )}
          {/* MCC's Round 3 vacancy lists, counted branch by branch on the reduction page (lib/mccVacancy.ts). */}
          {/round 3/i.test(spec.round) && year === (await getRoundVacancy()).year && body.vacancy_link && (
            <p className="mt-2 text-[13.5px]">
              <Link href="/neet-pg-cut-off-reduction#round3-vacancy" data-placement="round_rules_vacancy" className="font-semibold text-primary-strong hover:underline dark:text-primary">
                {body.vacancy_link} →
              </Link>
            </p>
          )}
        </section>
      )}

      {/* ------------------------------ what to do now (this year's counselling) ------------------------------ */}
      {year === current && (
        <section className={`container-custom ${awaited ? "pt-6" : topGap}`}>
          <CounselCard
            id="round-decision"
            eyebrow={body.decide_eyebrow}
            title={joinPassed ? body.decide_title_closed : live || out ? body.decide_title_live : body.decide_title_pending}
            body={joinPassed ? body.decide_body_closed : live || out ? body.decide_body_live : body.decide_body_pending}
            fact={nextSpec && nextLastYear?.upgraded ? body.decide_fact : undefined}
            join={when?.joinBy ? (joinPassed ? body.decide_join_past : body.decide_join) : undefined}
            waLabel={body.decide_wa}
            waText={body.decide_wa_text}
            callLabel={body.decide_call}
            predictorLabel={body.decide_predictor}
            predictorHref="/neet-college-predictor?course=pg"
            placement={`round_decision_${spec.slug}`}
          />
        </section>
      )}

      {!awaited && roundAlert(false)}

      {/* ------------------------------ branch table ------------------------------ */}
      {shown && (
        <section className="container-custom py-10 md:py-14">
          <SectionHead
            icon="branch"
            eyebrow={`MCC · ${shown.year} · ${spec.label}`}
            title={live ? body.cuts_title : body.prev_title}
            intro={live ? body.cuts_intro : `${body.prev_intro} ${body.cuts_intro}`}
          />
          <RoundCuts
            cuts={shown.cuts}
            prev={prevCuts(shownPrev)}
            prevYear={shownPrev?.year ?? null}
            branchPages={branchSlugs}
            labels={{
              search: body.cuts_search,
              none: body.cuts_none,
              note: shownPrev ? `${body.cuts_note} ${shownBody.cuts_note_prev}` : body.cuts_note,
              more: body.cuts_more,
            }}
          />
        </section>
      )}

      {/* ------------------------------ quota, category, programme, state ------------------------------ */}
      {shown && (
        <section className="border-t border-border bg-surface-1 py-10 md:py-14">
          {/* Columns, not a 2×2 grid (2026-10-21): the browser balances the four tables between two columns,
              where the grid sat the five-row programme table beside the long state table and left the
              difference empty. */}
          <div className="container-custom gap-8 lg:columns-2 [&>div]:mb-8 [&>div]:break-inside-avoid [&>div:last-child]:mb-0">
            <div>
              <SectionHead icon="list" eyebrow={`${shown.year}`} title={body.quota_title} intro={body.quota_intro} />
              <CountTable rows={shown.byQuota.map((q) => ({ label: q.quota, seats: q.seats }))} total={shown.total} head="Quota" />
            </div>
            <div>
              <SectionHead icon="people" eyebrow={`${shown.year}`} title={body.category_title} intro={body.category_intro} />
              <CountTable rows={shown.byCategory.map((c) => ({ label: c.category, seats: c.seats }))} total={shown.total} head="Allotted category" />
            </div>
            <div>
              <SectionHead icon="course" eyebrow={`${shown.year}`} title={body.programme_title} />
              <CountTable rows={shown.byProgramme.map((p) => ({ label: p.programme, seats: p.seats }))} total={shown.total} head="Programme" />
            </div>
            <div>
              <SectionHead icon="map" eyebrow={`${shown.byState.length} states`} title={body.state_title} intro={body.state_intro} />
              <CountTable
                rows={shown.byState.map((s) => ({ label: s.state, seats: s.seats, href: stateSlug.get(s.state) ? `/md-ms-india/states/${stateSlug.get(s.state)}` : undefined }))}
                total={shown.total}
                head="State"
                scroll
              />
            </div>
          </div>
        </section>
      )}

      {/* ------------------------------ next steps (this year's counselling only) ------------------------------ */}
      {year === current && (live || out) && nextSteps.length > 0 && (
        <section className="container-custom py-10 md:py-14">
          <SectionHead icon="route" eyebrow={`${spec.label}, ${year}`} title={body.next_title} />
          <ol className="mt-6 grid gap-3 md:grid-cols-2">
            {nextSteps.map((s, i) => (
              <li key={i} className="flex gap-3 rounded-2xl border border-border bg-card p-5">
                <span className="tnum grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary-soft text-[13px] font-bold text-primary-strong dark:text-primary">
                  {i + 1}
                </span>
                <span className="text-[15px] leading-relaxed text-foreground">{s}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-muted-foreground">
            <Link href="/neet-pg-process" className="font-semibold text-primary-strong hover:underline dark:text-primary">
              {body.process_link}
            </Link>{" "}
            ·{" "}
            <Link href="/neet-pg-choice-filling" className="font-semibold text-primary-strong hover:underline dark:text-primary">
              Choice filling, upgradation and free exit rules
            </Link>{" "}
            ·{" "}
            <Link href="/neet-pg-counselling-kaise-hoti-hai" className="font-semibold text-primary-strong hover:underline dark:text-primary">
              Counselling kaise hoti hai (Hinglish)
            </Link>{" "}
            ·{" "}
            <Link href="/neet-college-predictor?course=pg" className="font-semibold text-primary-strong hover:underline dark:text-primary">
              {copy.cta}
            </Link>
          </p>
        </section>
      )}

      {/* ------------------------------ the same round, state by state ------------------------------ */}
      {stateCopy && stateRounds.length > 0 && (
        <section className="container-custom pb-10 md:pb-14" id="states">
          <SectionHead icon="map" title={stateCopy.hub_title} intro={stateCopy.hub_intro} />
          <p className="mt-5 text-[14.5px] leading-relaxed">
            {stateRounds.map((e, i) => (
              <span key={e.path}>
                {i > 0 && <span className="text-muted-foreground"> · </span>}
                <Link href={e.path} className="text-primary-strong hover:underline dark:text-primary">
                  {e.state} {spec.label.toLowerCase()}
                </Link>
              </span>
            ))}
          </p>
        </section>
      )}

      {/* ------------------------------ FAQ ------------------------------ */}
      <section className="border-t border-border bg-surface-1 py-10 md:py-14">
        <div className="container-custom">
          <SectionHead icon="help" eyebrow="FAQ" title={copy.faq_title} />
          <div className="mt-6 space-y-3">
            {faqs.map((f) => (
              <details key={f.question} className="rounded-2xl border border-border bg-card p-5">
                <summary className="cursor-pointer font-semibold text-foreground">{f.question}</summary>
                <p className="mt-3 leading-relaxed text-muted-foreground">{f.answer}</p>
              </details>
            ))}
          </div>
          <nav aria-label="Other rounds" className="mt-8">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">NEET PG {year}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Link href={`/neet-pg-counselling/${year}`} className="rounded-full border border-border bg-card px-3.5 py-2 text-sm font-semibold text-foreground hover:border-primary/40 hover:text-primary">
                {body.nav_all}
              </Link>
              {roundLinks.map(({ r }) => (
                <Link key={r.slug} href={roundPath(year, r.slug)} className="rounded-full border border-border bg-card px-3.5 py-2 text-sm font-semibold text-foreground hover:border-primary/40 hover:text-primary">
                  {r.label}
                </Link>
              ))}
              {prev && (
                <Link href={roundPath(prev.year, spec.slug)} className="rounded-full border border-border bg-card px-3.5 py-2 text-sm font-semibold text-foreground hover:border-primary/40 hover:text-primary">
                  {spec.label}, {prev.year}
                </Link>
              )}
            </div>
            <p className="mt-5 text-sm text-muted-foreground">
              Also:{" "}
              <Link href="/neet-pg-seat-matrix" className="font-semibold text-primary-strong hover:underline">NEET PG seat matrix</Link> ·{" "}
              <Link href="/neet-pg-cutoff" className="font-semibold text-primary-strong hover:underline">NEET PG cutoff, branch wise</Link> ·{" "}
              <Link href="/neet-pg-marks-vs-rank" className="font-semibold text-primary-strong hover:underline">NEET PG marks vs rank</Link> ·{" "}
              <Link href="/md-ms-india/branches" className="font-semibold text-primary-strong hover:underline">every PG branch</Link>
            </p>
          </nav>
        </div>
      </section>

      {live && (
        <section className="container-custom py-10">
          <CiteThis title={`NEET PG ${year} ${spec.label} result`} path={path} source="MCC's published NEET PG result" openData={false} />
        </section>
      )}

      <TelegramJoin placement="pg_round_result" unlessRound={alertRound !== null} />
    </main>
  );
}

function CountTable({
  rows,
  total,
  head,
  scroll = false,
}: {
  rows: { label: string; seats: number; href?: string }[];
  total: number;
  head: string;
  scroll?: boolean;
}) {
  return (
    <div className={`mt-5 overflow-x-auto rounded-2xl border border-border bg-card ${scroll ? "max-h-[28rem] overflow-y-auto" : ""}`}>
      <table className="dt w-full min-w-[420px] text-left text-sm">
        <thead className="sticky top-0 border-b border-border bg-surface-1 text-[12px] uppercase tracking-wide text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">{head}</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">Seats</th>
            <th scope="col" className="w-2/5 px-4 py-3 font-semibold">Share</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((r) => {
            const pct = total ? (r.seats / total) * 100 : 0;
            return (
              <tr key={r.label}>
                <th scope="row" className="px-4 py-2.5 font-medium">
                  {r.href ? (
                    <Link href={r.href} className="text-foreground hover:text-primary hover:underline">
                      {r.label}
                    </Link>
                  ) : (
                    <span className="text-foreground">{r.label}</span>
                  )}
                </th>
                <td className="tnum px-4 py-2.5 text-right font-semibold">{n(r.seats)}</td>
                <td className="px-4 py-2.5">
                  <span className="flex items-center gap-3">
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
                      <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.max(1, pct)}%` }} />
                    </span>
                    <span className="tnum w-12 shrink-0 text-right text-[13px] text-muted-foreground">{pct.toFixed(1)}%</span>
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

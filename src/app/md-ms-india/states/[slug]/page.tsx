import { pageOgImage } from "@/lib/ogImage";
import { getNmcPgForState } from "@/lib/nmcData";
import StateNotices from "@/components/states/StateNotices";
import StateRoundLinks from "@/components/states/StateRoundLinks";
import { fitTitle, fitDescription, count } from "@/lib/seoTitle";
import { getPgAuthority } from "@/lib/pgAuthority";
import StateAuthority from "@/components/states/StateAuthority";
import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { notFound } from "next/navigation";
import { getPgStatePage, getPgStates } from "@/lib/pgStateQueries";
import { getFeeStates } from "@/lib/pgFeeMatrix";
import { getStipends } from "@/lib/cutoffHubQueries";
import { stipendBasis } from "@/lib/collegeStipend";
import { resolveMetadata } from "@/lib/content";
import StructuredData, { breadcrumb, faqPage, webPage } from "@/components/seo/StructuredData";
import TelegramJoin from "@/components/engage/TelegramJoin";
import DataPageCounsel from "@/components/lead/DataPageCounsel";
import DataHero from "@/components/hero/DataHero";
import CollegeLinkGroups, { type LinkGroup } from "@/components/colleges/CollegeLinkGroups";
import HeroFacts from "@/components/hero/HeroFacts";
import { pageCopy, pageHeroImage } from "@/lib/pageCopy";
import { getStateSeatMatrix, MATRIX_LABEL } from "@/lib/pgSeatData";
import { getBranches } from "@/lib/branchQueries";
import { getBranchStateCombos } from "@/lib/branchStateQueries";
import { getStateRound, CATEGORY_LABEL } from "@/lib/stateRoundQueries";

import SectionHead from "@/components/ui/SectionHead";
import ExpertPlaybook from "@/components/lead/ExpertPlaybook";
import { COUNSEL_PG_MIN_COLLEGES } from "@/lib/counselStates";
import { getCityIndex } from "@/lib/cityQueries";
import FeePdfCta from "@/components/lead/FeePdfCta";
import TopCue from "@/components/top/TopCue";
/** One state's PG picture. See lib/pgStateQueries.ts for what it will and will not state. */

type Props = { params: Promise<{ slug: string }> };
const SITE = "https://www.admissionhands.com";
const n = (v: number | null | undefined) => (v == null ? "—" : v.toLocaleString("en-IN"));
const money = (v: number | null) => {
  if (v == null) return "—";
  if (v >= 10_000_000) return `₹${(v / 10_000_000).toFixed(2)} Cr`;
  if (v >= 100_000) return `₹${(v / 100_000).toFixed(2)} L`;
  return `₹${v.toLocaleString("en-IN")}`;
};
const span = (a: number | null, b: number | null, f: (v: number | null) => string) =>
  a == null && b == null ? "—" : a === b || b == null ? f(a) : a == null ? f(b) : `${f(a)} – ${f(b)}`;
const OWN: Record<string, string> = { government: "Government", private: "Private", deemed: "Deemed", other: "Other" };
const OWN_SHORT: Record<string, string> = { government: "Govt", private: "Private", deemed: "Deemed", other: "Other" };

/** MD/MS colleges by type, then DNB hospitals (their type as a note) — the 2026-11-13 grouped list. */
function collegeGroups(list: { name: string; slug: string; ownership: string; dnb: boolean }[]): LinkGroup[] {
  const groups: LinkGroup[] = [];
  for (const c of list) {
    const key = c.dnb ? "dnb" : c.ownership;
    let g = groups.find((x) => x.key === key);
    if (!g) groups.push((g = { key, label: c.dnb ? "DNB hospitals" : `${OWN[c.ownership] ?? c.ownership} MD/MS colleges`, items: [] }));
    g.items.push({ href: `/md-ms-india/colleges/${c.slug}`, name: c.name, note: c.dnb ? OWN_SHORT[c.ownership] ?? c.ownership : undefined });
  }
  return groups.sort((a, b) => Number(a.key === "dnb") - Number(b.key === "dnb"));
}

/**
 * Colleges and hospitals in MCC's seat matrix that our results do not hold yet, as one more group under the lists above.
 * Worded as what it is (MCC lists them this year), not as "new": some are hospitals we simply had no entry for.
 */
function newCollegeGroup(list: { name: string; slug: string; dnb: boolean; year: number }[]): LinkGroup[] {
  if (!list.length) return [];
  const year = Math.max(...list.map((c) => c.year));
  return [
    {
      key: "mcc-only",
      label: `Also in MCC's ${year} seat matrix`,
      items: list.map((c) => ({ href: `/md-ms-india/colleges/${c.slug}`, name: c.name, note: c.dnb ? "DNB" : undefined })),
    },
  ];
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const [p, stipends, live] = await Promise.all([getPgStatePage(params.slug), getStipends(), getStateRound(params.slug).catch(() => null)]);
  if (!p) return { title: "State not found", robots: { index: false } };
  // The state's own round of the year in progress leads the title once it is out ("up neet pg 2026",
  // "rajasthan neet pg counselling 2026 round 1 cutoff"); the complete year stays beside it.
  const round = live && (p.year == null || live.year > p.year) ? live : null;
  const roundTitles = round
    ? [
        `${p.name} NEET PG Cutoff ${round.year} ${round.round} & ${p.year ?? ""} Branch Wise, Fees`,
        `${p.name} NEET PG Cutoff ${round.year} ${round.round} & ${p.year ?? ""} Branch Wise`,
        `${p.name} NEET PG ${round.year} ${round.round} Cutoff, Seats & Fees`,
      ].map((t) => t.replace(/ & (?= Branch)/, " "))
    : [];
  // Searched as "neet pg cut off branch wise maharashtra", "md fees in
  // maharashtra", "pg medical colleges in maharashtra", "md ms stipend in …".
  const y = p.year ? ` ${p.year}` : "";
  const dnbPart = p.dnbCount ? ` and ${count(p.dnbCount, "DNB hospital", "DNB hospitals")}` : "";
  const govt = p.ownership.government ?? 0;
  const pvt = (p.ownership.private ?? 0) + (p.ownership.deemed ?? 0);
  const split = govt || pvt ? ` (${govt} government, ${pvt} private or deemed)` : "";
  const st = stipends.states.find((x) => x.state === p.name);
  const stipend = st?.govtMedian ? `, stipend (government ₹${st.govtMedian.toLocaleString("en-IN")} a month)` : st ? `, stipend (median ₹${st.median.toLocaleString("en-IN")} a month)` : ", stipend";
  const roundGen = round?.byCategory.find((c) => c.category === "GEN");
  return resolveMetadata(`/md-ms-india/states/${p.slug}`, {
    image: pageOgImage(`/md-ms-india/states/${p.slug}`, `NEET PG in ${p.name}: MD/MS colleges, seats, MCC seats and stipend`),
    // "Seats" since 2026-11-04: "neet pg seats in maharashtra branch wise", "md medicine
    // seats in maharashtra", "pg seats in tamilnadu" reach these pages without the word.
    title: fitTitle(
      ...roundTitles,
      `${p.name} NEET PG Cutoff${y} Branch Wise, Seats & Fees`,
      `NEET PG Cutoff ${p.name}${y}: Branch Wise, Fees & ${count(p.mdmsCount, "MD/MS College", "MD/MS Colleges")}`,
      `${p.name} NEET PG Cutoff${y} Branch Wise & Fees`,
      `MD/MS in ${p.name}: NEET PG Cutoff & Fees`,
      `PG Seats in ${p.name}`,
    ),
    description: fitDescription(
      // "rajasthan neet pg counselling 2026", "up pg allotment result": the round of the running year leads, in the
      // words searched, once it is on the page (a group figure over 3+ colleges, never one college's).
      ...(round && roundGen && round.mainQuota
        ? [
            `${p.name} NEET PG counselling ${round.year}: ${round.round.toLowerCase()} allotment out — last general seat in ${round.mainQuota} at AIR ${n(roundGen.last)} across ${roundGen.colleges} colleges. ${p.year ?? ""} cut off branch wise, seats and fees.`,
            `${p.name} NEET PG counselling ${round.year}: ${round.round.toLowerCase()} allotment, last general seat at AIR ${n(roundGen.last)}. ${p.year ?? ""} cut off branch wise, seats and fees.`,
          ]
        : []),
      `${count(p.mdmsCount, "MD/MS college", "MD/MS colleges")}${split}${dnbPart} in ${p.name}: NEET PG${y} closing ranks branch wise and by quota, fees${stipend}, and the counselling for each seat.`,
      `${count(p.mdmsCount, "MD/MS college", "MD/MS colleges")}${dnbPart} in ${p.name}: NEET PG${y} closing ranks branch wise and by quota, fees${stipend}.`,
      `${p.mdmsCount} MD/MS colleges in ${p.name} — NEET PG closing ranks and fees by quota, counsellings, branches and stipend.`,
    ),
    keywords: `PG seats in ${p.name}, NEET PG cutoff ${p.name}, MD MS colleges in ${p.name}, ${p.name} PG counselling, ${p.name} NEET PG fees`,
  });
}

/** A state's MCC seats, course by course: seat counts only, never a rank. */
function SeatsTable({
  list,
  hasBranch,
}: {
  list: { course: string; slug: string; total: number; aiq: number; deemed: number; dnb: number }[];
  hasBranch: Set<string>;
}) {
  const dash = (v: number) => (v ? n(v) : "–");
  return (
    <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-card">
      <table className="dt w-full min-w-[560px] text-left text-sm">
        <thead className="border-b border-border bg-surface-1 text-[12px] uppercase tracking-wide text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">Course</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">AIQ</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">Deemed</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">DNB</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">All MCC seats</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {list.map((c) => (
            <tr key={c.course}>
              <th scope="row" className="px-4 py-2.5 font-medium">
                {hasBranch.has(c.slug) ? (
                  <Link href={`/md-ms-india/branches/${c.slug}`} className="text-foreground hover:text-primary hover:underline">
                    {c.course}
                  </Link>
                ) : (
                  <span className="text-foreground">{c.course}</span>
                )}
              </th>
              <td className="tnum px-4 py-2.5 text-right">{dash(c.aiq)}</td>
              <td className="tnum px-4 py-2.5 text-right">{dash(c.deemed)}</td>
              <td className="tnum px-4 py-2.5 text-right">{dash(c.dnb)}</td>
              <td className="tnum px-4 py-2.5 text-right font-semibold">{n(c.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function PgStatePage(props: Props) {
  const params = await props.params;
  const [p, stipends, all, feeStates] = await Promise.all([getPgStatePage(params.slug), getStipends(), getPgStates(), getFeeStates()]);
  if (!p) notFound();
  const path = `/md-ms-india/states/${p.slug}`;
  const stipend = stipends.states.find((s) => s.state === p.name);
  // The state's PG fee matrix (2026-11-09) exists for states with three or more colleges publishing a yearly fee.
  const feePage = feeStates.states.some((s) => s.slug === p.slug);
  const own = Object.entries(p.ownership).sort((a, b) => b[1] - a[1]);
  // The state's own government quota — the one most of its candidates are in. Not in-service,
  // sponsored, DNB, management, NRI or institutional seats, which close at different ranks
  // (Rajasthan's first match used to be "Rajasthan DNB Inservice Seat").
  const stateQuota = p.quotas
    .filter(
      (q) =>
        !/all india/i.test(q.counselling) &&
        !/^(AIQ|DNB|NBE|MNG|MM|AFMS|NRI)/i.test(q.quota) &&
        !/dnb|in-?service|sponsor|management|mgmt|mgt\b|nri|institut|private|paid|minority|esi/i.test(q.quota),
    )
    .sort((a, b) => Number(/state|govt|government|open|general/i.test(b.quota)) - Number(/state|govt|government|open|general/i.test(a.quota)) || b.colleges - a.colleges)[0];
  // Words from Admin → Content → Text & numbers ("Page: PG state pages"); photo from Admin → Media.
  const [copy, heroImage, authority, mcc, branchPages, combos, live, nmcPg] = await Promise.all([
    pageCopy("page.pg_state.hero", { state: p.name, year: p.year ?? "the latest" }),
    pageHeroImage(`page.pg_state.${p.slug}.hero`, "page.pg_state.hero"),
    getPgAuthority(p.name),
    // MCC's 2026 seat matrix for the state — "md medicine seats in <state>" (lib/pgSeatData.ts).
    getStateSeatMatrix(p.name),
    getBranches(),
    getBranchStateCombos(),
    // The state's own round of the year in progress (lib/stateRoundQueries.ts) — never read by the predictor.
    getStateRound(p.slug).catch(() => null),
    // NMC's MD/MS/Diploma seats in the state — "how many pg seats in <state>" (2026-11-10).
    getNmcPgForState(p.name),
  ]);
  const round = live && (p.year == null || live.year > p.year) ? live : null;
  const roundCopy = round
    ? await pageCopy("page.pg_state.round", {
        state: p.name,
        year: round.year,
        round: round.round,
        counselling: round.counselling,
        colleges: n(round.colleges),
        quota: round.mainQuota ?? "",
        round_printed: round.roundPrinted,
        prev: p.year ?? "",
      })
    : null;
  // Branches with their own page for this state ("MD Radiology in Rajasthan") link there, not to all India.
  const inState = new Set(combos.filter((c) => c.stateSlug === p.slug).map((c) => c.courseSlug));
  const MCC_SHOWN = 12;
  const mccCopy = await pageCopy("page.pg_state.mcc", {
    state: p.name,
    year: mcc?.year,
    total: mcc ? n(mcc.total) : undefined,
    count: mcc ? Math.max(0, mcc.courses.length - MCC_SHOWN) : 0,
    // Government and private apart: a middle of the two together is nobody's pay.
    median: stipend
      ? stipend.govtMedian && stipend.privateMedian && stipend.govtMedian !== stipend.privateMedian
        ? `₹${stipend.govtMedian.toLocaleString("en-IN")} a month at government colleges, ₹${stipend.privateMedian.toLocaleString("en-IN")} at private ones`
        : `₹${(stipend.govtMedian ?? stipend.median).toLocaleString("en-IN")} a month`
      : undefined,
  });
  const hasBranch = new Set(branchPages.map((b) => b.slug));

  const roundGen = round?.byCategory.find((c) => c.category === "GEN");
  const faqs = [
    ...(round && roundGen && round.mainQuota
      ? [
          {
            question: `What is the ${p.name} NEET PG ${round.year} ${round.round.toLowerCase()} cutoff?`,
            answer: `In ${round.counselling}'s ${round.round.toLowerCase()} allotment, the last general-category seat in ${round.mainQuota} went to AIR ${n(roundGen.last)}, across ${roundGen.colleges} colleges (open merit, in-service seats left out).${round.note ? ` ${round.note}` : ""} Each category and branch is in the table on this page.`,
          },
        ]
      : []),
    ...(nmcPg && nmcPg.md + nmcPg.ms > 0
      ? [
          {
            question: `How many PG seats are there in ${p.name}?`,
            answer: `NMC's register lists ${n(nmcPg.md + nmcPg.ms)} MD/MS seats in ${p.name} (${n(nmcPg.md)} MD and ${n(nmcPg.ms)} MS)${nmcPg.diploma ? ` and ${n(nmcPg.diploma)} PG diploma seats` : ""}, at ${n(nmcPg.colleges)} colleges — ${n(nmcPg.govt)} of the seats at ${n(nmcPg.govtColleges)} government colleges. DNB seats in hospitals are counted separately by NBEMS.${mcc ? ` MCC's ${mcc.year} seat matrix lists ${n(mcc.total)} seats in ${p.name}, DNB included.` : ""}`,
          },
        ]
      : []),
    {
      question: `How many PG medical colleges are there in ${p.name}?`,
      answer: `${count(p.mdmsCount, "MD/MS college", "MD/MS colleges")} in ${p.name} have published NEET PG closing ranks${own.length ? `: ${own.map(([k, v]) => `${v} ${OWN[k]?.toLowerCase() ?? k}`).join(", ")}` : ""}.${p.dnbCount ? ` ${count(p.dnbCount, "DNB hospital", "DNB hospitals")} also offer National Board seats.` : ""}`,
    },
    {
      question: `Which counselling fills PG seats in ${p.name}?`,
      answer: `In the published results: ${p.counsellings.slice(0, 5).map((c) => `${c.name} (${c.colleges} colleges)`).join(", ")}. MCC fills the All India Quota, deemed and central seats; the state fills its own quota and its private colleges.`,
    },
    ...(stateQuota && p.year
      ? [
          {
            question: `What was the NEET PG ${p.year} cutoff for ${p.name} state quota?`,
            answer: `For ${stateQuota.quota}, open / general merit, seats closed from ${stateQuota.stateRank ? "state rank" : "AIR"} ${n(stateQuota.bestR1)} in round 1 to ${n(stateQuota.widest)} at the furthest, across ${stateQuota.colleges} colleges${stateQuota.stateRank ? ` — ranks in ${p.name}'s own merit list, not All India Ranks` : ""}. Each college and branch closed somewhere in between — sign in to see your own chance at each.`,
          },
        ]
      : []),
    ...(stipend
      ? [
          {
            question: `What is the PG stipend in ${p.name}?`,
            answer:
              stipend.govtMedian && stipend.privateMedian
                ? `In the first year, government colleges in ${p.name} pay a median ₹${stipend.govtMedian.toLocaleString("en-IN")} a month and private and deemed colleges ₹${stipend.privateMedian.toLocaleString("en-IN")} (${stipendBasis(stipend.colleges, stipend.official)}).`
                : `The median first-year stipend across ${stipend.colleges} MD/MS colleges in ${p.name} is ₹${stipend.median.toLocaleString("en-IN")} a month (${stipendBasis(stipend.colleges, stipend.official)}).`,
          },
        ]
      : []),
  ];

  // The state's cities with a page of their own (lib/cityQueries.ts).
  const stateCities = (await getCityIndex().catch((): Awaited<ReturnType<typeof getCityIndex>> => [])).filter((c) => c.indexable && c.state === p.name);
  return (
    <main className="min-h-screen bg-background">
      <StructuredData
        data={[
          breadcrumb([
            { name: "Home", path: "/" },
            { name: "MD/MS in India", path: "/md-ms-india" },
            { name: "PG by state", path: "/md-ms-india/states" },
            { name: p.name, path },
          ]),
          webPage({ name: `MD/MS in ${p.name}`, description: `PG medical colleges, cutoffs and fees in ${p.name}.`, path }),
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: `PG medical colleges in ${p.name}`,
            numberOfItems: p.colleges.length,
            itemListElement: p.colleges.map((c, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: c.name,
              url: `${SITE}/md-ms-india/colleges/${c.slug}`,
            })),
          },
          faqPage(faqs),
        ]}
      />

      <DataHero
        crumbs={[{ label: "Home", href: "/" }, { label: "PG by state", href: "/md-ms-india/states" }, { label: p.name }]}
        eyebrow={copy.eyebrow}
        title={copy.title}
        accent={copy.accent}
        subtitle={copy.subtitle}
        stats={[
          { label: "MD/MS colleges", value: n(p.mdmsCount) },
          ...(p.dnbCount ? [{ label: "DNB hospitals", value: n(p.dnbCount) }] : []),
          ...own.slice(0, p.dnbCount ? 1 : 2).map(([k, v]) => ({ label: OWN[k] ?? k, value: n(v), note: "MD/MS colleges" })),
          // Government and private colleges pay on different scales: a middle of the two together is nobody's stipend.
          stipend?.govtMedian
            ? { label: "Govt stipend / month", value: `₹${stipend.govtMedian.toLocaleString("en-IN")}`, note: `year 1${stipend.privateMedian ? `; private ₹${stipend.privateMedian.toLocaleString("en-IN")}` : ""}` }
            : { label: "Stipend / month", value: stipend ? `₹${stipend.median.toLocaleString("en-IN")}` : "—", note: stipend ? "median, first year" : undefined },
        ]}
        cta={{ label: copy.cta, href: "/neet-college-predictor?course=pg" }}
        telegram="hero_pg_state"
        source={copy.source}
        image={heroImage}
        topic="map"
        visual={
          <HeroFacts
            title={`${p.name} at a glance`}
            facts={[
              ...own.map(([k, v]) => ({ label: `${OWN_SHORT[k] ?? k} colleges`, value: n(v), sub: "MD/MS" })),
              // DNB hospitals are a tile beside the heading already.
              ...(stipend?.govtMedian ? [{ label: "Govt stipend", value: `₹${stipend.govtMedian.toLocaleString("en-IN")}`, sub: "median a month, year 1" }] : []),
              ...(stipend?.privateMedian ? [{ label: "Private stipend", value: `₹${stipend.privateMedian.toLocaleString("en-IN")}`, sub: "median a month, year 1" }] : []),
              ...(stateQuota && p.year
                ? [{ label: `${stateQuota.quota.slice(0, 28)}, ${p.year}`, value: `${n(stateQuota.bestR1)} – ${n(stateQuota.widest)}`, sub: `open merit, ${stateQuota.stateRank ? "state rank" : "AIR"}, round 1 close to furthest`, wide: true }]
                : []),
              {
                label: "Counsellings",
                value: p.counsellings.slice(0, 2).map((c) => c.name.replace(/\s*\(.*\)\s*$/, "")).join(" · ") || "—",
                sub: `${p.counsellings.length > 2 ? `+${p.counsellings.length - 2} more · ` : ""}${p.branchCount} courses offered`,
                wide: true,
              },
            ]}
            footnote={`From ${p.year ?? "the latest"} published counselling results${stipend ? `; stipend: ${stipendBasis(stipend.colleges, stipend.official)}` : ""}.`}
          />
        }
        // The state's counselling authority sits under the words, in the space the taller column left.
        aside={authority?.scope === "UG and PG" ? <StateAuthority a={authority} state={p.name} level="pg" /> : undefined}
      />
      <FeePdfCta state={p.name} placement="pdf_pg_state" />

      {/* ------------- the counselling authority's latest notices (owner-approved Zyn notices + the state board feed) ------------- */}
      <StateNotices state={p.name} level="pg" />
      {/* The state's own rounds, each a page: its notices, result and last year's same round (2026-11-24). */}
      <StateRoundLinks state={p.name} />

      {/* ------------- the state's own round of the year in progress (not read by the predictor) ------------- */}
      {round && roundCopy && (round.byQuota.length > 0 || round.byBranch.length > 0) && (
        <section id="state-round" className="container-custom pt-10 md:pt-14 scroll-mt-[calc(var(--site-top,112px)_+_1rem)]">
          <SectionHead icon="chart" eyebrow={roundCopy.eyebrow} title={roundCopy.title} intro={roundCopy.intro} />
          {round.note && (
            <p className="mt-4 rounded-xl border border-primary/30 bg-primary-soft px-4 py-3 text-[14px] leading-relaxed text-foreground">
              {round.note}{" "}
              {round.noteUrl && (
                <a href={round.noteUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary-strong hover:underline">
                  The notice →
                </a>
              )}
            </p>
          )}
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            {round.byQuota.length > 0 && (
              <div className="overflow-x-auto rounded-2xl border border-border bg-card">
                <table className="w-full min-w-[420px] text-left text-sm">
                  <caption className="px-4 pt-3 text-left text-[13px] font-semibold text-foreground">{roundCopy.quota_title}</caption>
                  <thead className="border-b border-border bg-surface-1 text-[12px] uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">Quota</th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">Colleges</th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">Tightest close</th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">Last admitted</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {round.byQuota.map((q) => (
                      <tr key={q.quota}>
                        <th scope="row" className="px-4 py-3 font-medium text-foreground">{q.quota}</th>
                        <td className="tnum px-4 py-3 text-right text-muted-foreground">{n(q.colleges)}</td>
                        <td className="tnum px-4 py-3 text-right">{n(q.tightest)}</td>
                        <td className="tnum px-4 py-3 text-right font-semibold">{n(q.last)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {round.byCategory.length > 0 && (
              <div className="overflow-x-auto rounded-2xl border border-border bg-card">
                <table className="w-full min-w-[320px] text-left text-sm">
                  <caption className="px-4 pt-3 text-left text-[13px] font-semibold text-foreground">{roundCopy.category_title}</caption>
                  <thead className="border-b border-border bg-surface-1 text-[12px] uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">Category</th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">Colleges</th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">Last admitted</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {round.byCategory.map((c) => (
                      <tr key={c.category}>
                        <th scope="row" className="px-4 py-3 font-medium text-foreground">{CATEGORY_LABEL[c.category] ?? c.category}</th>
                        <td className="tnum px-4 py-3 text-right text-muted-foreground">{n(c.colleges)}</td>
                        <td className="tnum px-4 py-3 text-right font-semibold">{n(c.last)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          {round.byBranch.length > 0 && (
            <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full min-w-[420px] text-left text-sm">
                <caption className="px-4 pt-3 text-left text-[13px] font-semibold text-foreground">{roundCopy.branch_title}</caption>
                <thead className="border-b border-border bg-surface-1 text-[12px] uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Branch</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Colleges</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Last admitted (AIR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {round.byBranch.map((b) => (
                    <tr key={b.course}>
                      <th scope="row" className="px-4 py-2.5 font-medium">
                        {b.slug && hasBranch.has(b.slug) ? (
                          <Link
                            href={inState.has(b.slug) ? `/md-ms-india/branches/${b.slug}/${p.slug}` : `/md-ms-india/branches/${b.slug}`}
                            className="text-foreground hover:text-primary hover:underline"
                          >
                            {b.course}
                          </Link>
                        ) : (
                          b.course
                        )}
                      </th>
                      <td className="tnum px-4 py-2.5 text-right text-muted-foreground">{n(b.colleges)}</td>
                      <td className="tnum px-4 py-2.5 text-right font-semibold">{n(b.last)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">
            {round.sourceUrl ? (
              <a href={round.sourceUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
                {roundCopy.source}
              </a>
            ) : (
              roundCopy.source
            )}{" "}
            {p.year ? roundCopy.prev_note : ""}
          </p>
        </section>
      )}

      {/* -------------------- MCC's seats in the state, 2026 -------------------- */}
      {mcc && (
        <section id="mcc-seats" className="container-custom pt-10 md:pt-14 scroll-mt-[calc(var(--site-top,112px)_+_1rem)]">
          <SectionHead icon="list" eyebrow={`MCC · ${mcc.year}`} title={mccCopy.title} intro={mccCopy.intro} />
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Seats by seat matrix">
            {mcc.byMatrix.map((m) => (
              <li key={m.seatMatrix} className="inline-flex items-baseline gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-[13px] text-muted-foreground">
                {MATRIX_LABEL[m.seatMatrix] ?? m.seatMatrix}
                <b className="tnum text-[14px] text-foreground">{n(m.seats)}</b>
              </li>
            ))}
          </ul>
          {[mcc.courses.slice(0, MCC_SHOWN), mcc.courses.slice(MCC_SHOWN)].map((list, part) =>
            list.length === 0 ? null : (
              <div key={part} className={part === 0 ? "" : "mt-0"}>
                {part === 1 ? (
                  <details className="mt-4">
                    <summary className="cursor-pointer list-none rounded-xl border border-border bg-card px-4 py-3 text-[14px] font-semibold text-primary-strong hover:border-primary/40 dark:text-primary">
                      {mccCopy.more}
                    </summary>
                    <SeatsTable list={list} hasBranch={hasBranch} />
                  </details>
                ) : (
                  <SeatsTable list={list} hasBranch={hasBranch} />
                )}
              </div>
            ),
          )}
          <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">{mccCopy.source}</p>
          {stipend && (
            <Link
              href={`/md-ms-india/stipend/${p.slug}`}
              className="mt-4 inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-[14px] font-semibold text-primary-strong hover:border-primary/40 dark:text-primary"
            >
              {mccCopy.stipend_link} →
            </Link>
          )}
          {feePage && (
            <Link
              href={`/md-ms-india/fees/${p.slug}`}
              className="ml-0 mt-4 inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-[14px] font-semibold text-primary-strong hover:border-primary/40 sm:ml-3 dark:text-primary"
            >
              {p.name} PG fees, college by college →
            </Link>
          )}
          {/* The state's cities with a page of their own (lib/cityQueries.ts). */}
          {stateCities.length > 0 && (
            <p className="mt-4 text-[14px] text-muted-foreground">
              By city:{" "}
              {stateCities.map((c, i) => (
                  <span key={c.slug}>
                    {i > 0 && " · "}
                    <Link href={`/medical-colleges/${c.slug}`} className="font-semibold text-primary-strong hover:underline dark:text-primary">
                      medical colleges in {c.name}
                    </Link>
                  </span>
                ))}
            </p>
          )}
        </section>
      )}

      {p.quotas.length > 0 && (
        <section id="cutoff-by-quota" className="container-custom py-10 md:py-14 scroll-mt-[calc(var(--site-top,112px)_+_1rem)]">
          <SectionHead
            icon="chart"
            title={<>NEET PG {p.year} cutoff in {p.name}, by quota</>}
            intro={<>Open / general merit, in each counselling&apos;s own category code. The rank range and the fee range are separate: each is the lowest and highest across the quota&apos;s colleges, so the cheapest fee is not the seat with the furthest rank.{" "}
              {p.quotas.some((q) => q.stateRank)
                ? "“State rank” is a place in the state's own merit list, not an All India Rank."
                : "For the state's own quotas the rank is the All India Rank of the last candidate the state admitted."}</>}
          />
          <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-border bg-surface-1 text-[12px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Quota</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Colleges</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Round 1 close</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Last admitted</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Fee a year, range</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {p.quotas.map((q) => (
                  <tr key={q.quota}>
                    <th scope="row" className="px-4 py-3 font-medium text-foreground">
                      {q.quota}
                      <span className="block text-[12px] font-normal text-muted-foreground">{q.counselling}</span>
                    </th>
                    <td className="tnum px-4 py-3 text-right text-muted-foreground">{n(q.colleges)}</td>
                    <td className="tnum px-4 py-3 text-right">
                      {n(q.bestR1)}
                      {q.stateRank && q.bestR1 != null && <span className="block text-[11px] text-muted-foreground">state rank</span>}
                    </td>
                    <td className="tnum px-4 py-3 text-right font-semibold">
                      {n(q.widest)}
                      {q.stateRank && q.widest != null && <span className="block text-[11px] font-normal text-muted-foreground">state rank</span>}
                    </td>
                    <td className="tnum px-4 py-3 text-right text-muted-foreground">{span(q.feeFrom, q.feeTo, money)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[13px] text-muted-foreground">
            Each college&apos;s own page has its seats, fees and cutoff band.{" "}
            <Link href="/neet-pg-cutoff" className="font-semibold text-primary-strong hover:underline">All-India cutoff, branch wise →</Link>
          </p>
        </section>
      )}

      {/* "neet pg cut off branch wise <state>" — the state's main merit quota, general category, per branch over 3+
          colleges (lib/pgStateQueries.ts branchCut). A group figure, never one college's cut. */}
      {p.branchCut && p.year && (
        <section id="cutoff-branch-wise" className="container-custom pb-10 md:pb-14 scroll-mt-[calc(var(--site-top,112px)_+_1rem)]">
          <SectionHead
            icon="list"
            title={<>{p.name} NEET PG cut off {p.year}, branch wise</>}
            intro={
              <>
                {p.branchCut.quota}, general category: the All India Rank of the last candidate the state admitted to each
                branch across every round of {p.year}. A branch is listed only where three or more colleges admitted.
              </>
            }
          />
          <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full min-w-[460px] text-left text-sm">
              <thead className="border-b border-border bg-surface-1 text-[12px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Branch</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Colleges</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Last admitted (AIR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {p.branchCut.rows.map((r) => (
                  <tr key={r.name}>
                    <th scope="row" className="px-4 py-2.5 font-medium">
                      {hasBranch.has(r.slug) ? (
                        <Link
                          href={inState.has(r.slug) ? `/md-ms-india/branches/${r.slug}/${p.slug}` : `/md-ms-india/branches/${r.slug}`}
                          className="text-foreground hover:text-primary hover:underline"
                        >
                          {r.name}
                        </Link>
                      ) : (
                        r.name
                      )}
                    </th>
                    <td className="tnum px-4 py-2.5 text-right text-muted-foreground">{n(r.colleges)}</td>
                    <td className="tnum px-4 py-2.5 text-right font-semibold">{n(r.last)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}


      <section className="border-t border-border bg-surface-1 py-10 md:py-14">
        <div className="container-custom">
          <SectionHead
            icon="branch"
            title={<>PG branches in {p.name}</>}
          />
          <ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {p.branches.map((b) => (
              <li key={b.name}>
                <Link
                  href={inState.has(b.slug) ? `/md-ms-india/branches/${b.slug}/${p.slug}` : `/md-ms-india/branches/${b.slug}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3 py-2 text-sm transition-colors hover:border-primary"
                >
                  <span className="font-medium text-foreground">{b.name}</span>
                  <span className="tnum shrink-0 text-[12px] text-muted-foreground">{b.colleges} colleges</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-custom py-10 md:py-14">
        <SectionHead
          icon="college"
          title={<>PG medical colleges in {p.name}</>}
        />
        <CollegeLinkGroups className="mt-5" groups={[...collegeGroups(p.colleges), ...newCollegeGroup(p.newColleges ?? [])]} />
        <TopCue slug={p.slug} className="mt-6" />
      </section>

      <TelegramJoin placement="pg_state" />

      <section className="container-custom pb-10 md:pb-14">
        <ExpertPlaybook bare kind="state" name={p.name} placement="pg_state" />
        <DataPageCounsel kind="state" name={p.name} placement="counsel_pg_state" />
        {/* The service page for the same state (2026-11-11): how a counsellor plans NEET PG counselling here. */}
        {p.mdmsCount >= COUNSEL_PG_MIN_COLLEGES && (
          <p className="mt-5">
            <Link href={`/counselling/neet-pg/${p.slug}`} className="font-semibold text-primary-strong hover:underline">
              NEET PG counselling in {p.name}: how our counsellors plan the state and MCC rounds with you →
            </Link>
          </p>
        )}
        {/* Who may sit this state's counselling (2026-11-12): other-state candidates and in-service doctors. */}
        <p className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[14.5px]">
          <Link href={`/neet-pg-open-states#${p.name.toLowerCase().replace(/&/g, "and").replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "")}`} className="font-semibold text-primary-strong hover:underline">
            Can other-state candidates take {p.name}&apos;s PG seats? →
          </Link>
          <Link href={`/neet-pg-in-service-quota#${p.name.toLowerCase().replace(/&/g, "and").replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "")}`} className="font-semibold text-primary-strong hover:underline">
            In-service quota in {p.name} →
          </Link>
        </p>
      </section>

      <section className="border-t border-border bg-surface-1 py-10 md:py-14">
        <div className="container-custom">
          <SectionHead
            icon="help"
            title={<>MD/MS in {p.name}: common questions</>}
          />
          <div className="mt-6 space-y-3">
            {faqs.map((f) => (
              <details key={f.question} className="rounded-2xl border border-border bg-card p-5">
                <summary className="cursor-pointer font-semibold text-foreground">{f.question}</summary>
                <p className="mt-3 leading-relaxed text-muted-foreground">{f.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>


      <section className="container-custom border-t border-border py-10">
        <h2 className="font-heading text-xl font-bold text-foreground">PG in other states</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {all
            .filter((s) => s.slug !== p.slug)
            .map((s) => (
              <li key={s.slug}>
                <Link
                  href={`/md-ms-india/states/${s.slug}`}
                  className="inline-flex min-h-10 items-center rounded-full border border-border px-4 text-sm text-foreground transition-colors hover:border-primary hover:text-primary"
                >
                  {s.name}
                </Link>
              </li>
            ))}
        </ul>
      </section>
    </main>
  );
}

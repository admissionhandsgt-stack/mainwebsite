import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Info } from "lucide-react";
import { fitDescription, fitTitle } from "@/lib/seoTitle";
import { resolveMetadata } from "@/lib/content";
import { FEE_KINDS, feePath, getFeeState, getFeeStatesUg, type FeeKindSlug, type FeeStatePage } from "@/lib/mbbsFeeTables";
import { nationalFees, oneFee, stateShort, stateTokens } from "@/lib/mbbsFeeWords";
import FeeStateView from "@/components/fees/FeeStateView";
import FeeKindView from "@/components/fees/FeeKindView";

/**
 * MBBS fees in one state, or for one kind of seat (2027-01-01): "mbbs private college fees in up", "government medical
 * college fees in rajasthan", "low fees private medical colleges for mbbs", "management quota mbbs fees", "nri quota mbbs
 * fees". One address each; a state has the slug of its /mbbs-india page. Figures: lib/mbbsFeeTables.ts. Words: Admin →
 * Content → "Page: MBBS fees in one state" and "Pages: MBBS fees by kind of seat".
 */
type Props = { params: Promise<{ slug: string }> };
/** "₹1.54 L a year" → "₹1.54 L", where the sentence says once that the figures are a year's. */
const bare = (v: string | number | undefined) => (v == null ? undefined : String(v).replace(/ a year$/, ""));
const isKind = (s: string): s is FeeKindSlug => (FEE_KINDS as readonly string[]).includes(s);

export async function generateStaticParams() {
  const states = await getFeeStatesUg().catch(() => []);
  return [...FEE_KINDS, ...states.map((s) => s.slug)].map((slug) => ({ slug: slug as string }));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug } = await props.params;
  if (isKind(slug)) {
    const { tokens: t } = await nationalFees();
    const y = t.session;
    const meta: Record<FeeKindSlug, { title: string[]; description: string[]; keywords: string }> = {
      "government-colleges": {
        title: [`Government Medical College Fees for MBBS ${y}, State Wise`],
        description: [
          `Government medical college MBBS fees ${y}: from ${t.cheap_govt} to ${t.dear_govt}, with a middle fee of ${bare(t.govt_fee)}. Every state's official fee.`,
          `Government medical college MBBS fees ${y}, state by state: the middle fee is ${t.govt_fee}, from the official figures of ${t.govt_n} colleges.`,
        ],
        keywords: "government medical college fees, government medical college fees for MBBS, MBBS fees in government colleges, sarkari medical college fees, MBBS government college fees state wise",
      },
      "low-fee-private-colleges": {
        title: [`Low Fee Private Medical Colleges in India ${y}: MBBS Fees List`],
        description: [
          `Private MBBS colleges with the lowest fees in ${y}, starting at ${t.low_open}. ${t.under15} colleges under ₹15 lakh a year, and the lowest fee in each state.`,
          `Private MBBS colleges with the lowest fees in ${y}: ${t.under15} under ₹15 lakh a year, and the lowest fee in each state.`,
        ],
        keywords: "low fees private medical colleges in India, private medical colleges with low fees for MBBS, cheapest private MBBS college in India, lowest MBBS fees private college, low budget private medical colleges",
      },
      "management-quota": {
        title: [`Management Quota MBBS Fees ${y}: State & College Wise`],
        description: [
          `Management quota MBBS fees ${y}, state by state and college by college: the middle fee is ${bare(t.mgmt_fee)} a year at private colleges and ${bare(t.deemed_fee)} at deemed.`,
        ],
        keywords: "management quota MBBS fees, MBBS management quota fees in India, management quota fees for MBBS state wise, MBBS through management quota",
      },
      "nri-quota": {
        title: [`NRI Quota MBBS Fees in India ${y}: State & College Wise`],
        description: [
          `NRI quota MBBS fees ${y}: the middle fee is ${bare(t.nri_fee)} a year at private colleges and ${bare(t.nri_deemed)} at deemed universities. State and college wise.`,
        ],
        keywords: "NRI quota MBBS fees, MBBS NRI quota fees in India, NRI quota medical college fees, NRI MBBS fees state wise",
      },
    };
    const m = meta[slug];
    return resolveMetadata(feePath(slug), { title: fitTitle(...m.title), description: fitDescription(...m.description), keywords: m.keywords });
  }
  const p = await getFeeState(slug);
  if (!p) return { title: "Not found", robots: { index: false } };
  const t = stateTokens(p);
  const short = stateShort(p.state);
  const y = p.session;
  const govOnly = !p.sections.some((s) => s.type !== "government");
  const paid = t.one_lo ? `private ${t.one_lo} to ${t.one_hi}` : t.merit_fee && t.merit_fee === t.mgmt_fee ? `private ${bare(t.merit_fee)}` : t.merit_fee ? `private ${bare(t.merit_fee)} (state quota) and ${bare(t.mgmt_fee)} (management)` : t.merit_only ? `private ${bare(t.merit_only)}` : null;
  const names = [...new Set([short, p.state])];
  return resolveMetadata(feePath(slug), {
    title: fitTitle(
      ...(govOnly
        ? names.map((s) => `MBBS Fees in ${s} ${y}: Government Medical Colleges`)
        : names.flatMap((s) => [`MBBS Fees in ${s} ${y}: Private & Govt Medical College List`, `MBBS Fees in ${s} ${y}: Private & Govt Colleges`])),
      `MBBS Fees in ${short} ${y}, College Wise`,
    ),
    description: fitDescription(
      ...[
        [t.govt_fee && `government ${bare(t.govt_fee)}`, paid].filter(Boolean).join(", "),
      ].flatMap((x) => {
        // West Bengal's order prints a semester's fee: the period is then in the figure itself.
        const say = `MBBS fees in ${p.state} ${y}: ${x}${/semester|course/.test(x) ? "" : " a year"}.`;
        const extra = [p.management && !t.mgmt_fee && "management", p.nri && "NRI"].filter(Boolean).join(" and ");
        return x
          ? [
              `${say} Official fees of ${p.official} colleges, with seats${extra ? ` and ${extra} quota fees` : ""}.`,
              `${say} Official fees of ${p.official} colleges.`,
              say,
            ]
          : [];
      }),
      `Official ${y} MBBS fees of ${p.official} medical colleges in ${p.state}, government and private, seat by seat.`,
    ),
    keywords: stateKeywords(p, short, govOnly),
  });
}

function stateKeywords(p: FeeStatePage, short: string, govOnly: boolean) {
  const s = short.toLowerCase();
  const pvt = p.sections.find((x) => x.type === "private");
  return [
    `mbbs fees in ${s}`,
    ...(govOnly ? [] : [`mbbs private college fees in ${s}`, `private medical college fees in ${s}`, `low fees private medical colleges in ${s}`]),
    `government medical college fees in ${s}`,
    ...(pvt && !oneFee(pvt.colleges) && p.management ? [`management quota mbbs fees in ${s}`] : []),
    ...(p.nri ? [`nri quota mbbs fees in ${s}`] : []),
    ...(s !== p.state.toLowerCase() ? [`mbbs fees in ${p.state.toLowerCase()}`] : []),
  ].join(", ");
}

/** The line every page of the family prints under its tables. */
function Source({ text }: { text: string }) {
  return (
    <p className="mt-8 flex gap-3 rounded-2xl border border-border bg-card px-5 py-4 text-[13.5px] leading-relaxed text-muted-foreground">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      <span>{text}</span>
    </p>
  );
}

export default async function MbbsFeesSlugPage(props: Props) {
  const { slug } = await props.params;
  if (isKind(slug)) return <FeeKindView kind={slug} Source={Source} />;
  const p = await getFeeState(slug);
  if (!p) notFound();
  return <FeeStateView p={p} Source={Source} />;
}

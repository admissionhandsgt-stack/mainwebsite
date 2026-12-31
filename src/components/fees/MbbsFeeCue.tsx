import Link from "@/components/ui/Link";
import { pageCopy } from "@/lib/pageCopy";
import { bandText, feePath, solid, type FeeKindSlug } from "@/lib/mbbsFeeTables";
import { nationalFees, stateShort } from "@/lib/mbbsFeeWords";

/**
 * Another page's link to the MBBS fees of its subject — a state's page, a kind of seat's, or the hub — with the figures
 * under it, so the line answers before the click. A state without a fee page falls back to the hub. Words: "Page: MBBS
 * fees in India (hub)" → Links from other pages. Server component.
 */
export default async function MbbsFeeCue({ slug, kind, className = "" }: { slug?: string | null; kind?: FeeKindSlug; className?: string }) {
  const n = await nationalFees().catch(() => null);
  if (!n) return null;
  const s = slug ? n.states.find((x) => x.slug === slug) : undefined;
  const c = await pageCopy("page.ug_fees", { ...n.tokens, state: s ? stateShort(s.state) : "" });
  const text = s ? c.cue_state : kind === "management-quota" ? c.cue_management : kind === "nri-quota" ? c.cue_nri : c.cue_hub;
  const bands = s
    ? ([["Government", s.government], ["Private, state quota", s.management ? s.merit : null], ["Private", s.management ? null : s.merit], ["Management", s.management], ["Deemed", s.deemed]] as const)
        .flatMap(([label, b]) => (solid(b) ? [`${label} ${bandText(b, true)}`] : []))
    : kind
      ? []
      : ([["Government", n.bands.government], ["Private, merit", n.bands.merit], ["Management", n.bands.management], ["Deemed", n.bands.deemed]] as const).flatMap(([label, b]) => (b ? [`${label} ${bandText(b, true)}`] : []));
  return (
    <div className={`rounded-2xl border border-primary/25 bg-card px-4 py-3.5 md:px-5 ${className}`}>
      <Link href={feePath(s?.slug ?? kind)} className="font-heading text-[15.5px] font-bold text-primary-strong hover:underline dark:text-primary">
        {text}
      </Link>
      {bands.length > 0 && <p className="tnum mt-1 text-[13.5px] leading-relaxed text-muted-foreground">{bands.join(" · ")} <span className="whitespace-nowrap">(middle figures)</span></p>}
    </div>
  );
}

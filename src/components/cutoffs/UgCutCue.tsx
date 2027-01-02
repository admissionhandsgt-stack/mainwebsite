import Link from "@/components/ui/Link";
import { pageCopy } from "@/lib/pageCopy";
import { getUgStateCuts, hasCutPage, ugCutPath } from "@/lib/ugStateCuts";
import { cutTokens } from "@/lib/ugCutWords";

/**
 * A state page's link to that state's NEET cut off, with the figure under it. Nothing for a state without a page of its own.
 * Words: "Page: NEET cut off in one state" → Link from other pages. Server component.
 */
export default async function UgCutCue({ slug, className = "" }: { slug: string; className?: string }) {
  const s = (await getUgStateCuts()).find((x) => x.slug === slug && hasCutPage(x));
  if (!s) return null;
  const c = await pageCopy("page.ug_cut_state", cutTokens(s));
  return (
    <div className={`rounded-2xl border border-primary/25 bg-card px-4 py-3.5 md:px-5 ${className}`}>
      <Link href={ugCutPath(s.slug)} className="font-heading text-[15.5px] font-bold text-primary-strong hover:underline dark:text-primary">
        {c.cue}
      </Link>
      <p className="tnum mt-1 text-[13.5px] leading-relaxed text-muted-foreground">{c.cue_note}</p>
    </div>
  );
}

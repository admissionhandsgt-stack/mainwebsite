import Link from "@/components/ui/Link";
import { pageCopy } from "@/lib/pageCopy";
import { getTopCue, type TopType } from "@/lib/topColleges";

const TYPE: Record<TopType, string> = { government: "Government", private: "Private", deemed: "Deemed" };
const KIND = { government: "cue_government", private: "cue_private", "deemed-universities": "cue_deemed", "dnb-hospitals": "cue_dnb" } as const;

/**
 * A data page's link to its "best / top colleges" page, with the first college of each type under it, so the line is
 * worth reading by itself. Renders nothing for a state or a branch without such a page. Words: "Pages: top colleges —
 * shared words". Server component.
 */
export default async function TopCue({ slug, className = "" }: { slug?: string; className?: string }) {
  const cue = await getTopCue(slug).catch(() => null);
  if (!cue) return null;
  const c = await pageCopy("page.top", { branch: cue.name, state: cue.name });
  const text = cue.kind === "hub" ? c.cue_hub : cue.kind === "branch" ? c.cue_branch : cue.kind === "state" ? c.cue_state : c[KIND[cue.name as keyof typeof KIND]];
  return (
    <div className={`rounded-2xl border border-primary/25 bg-card px-4 py-3.5 md:px-5 ${className}`}>
      <Link href={cue.path} className="font-heading text-[15.5px] font-bold text-primary-strong hover:underline dark:text-primary">
        {text}
      </Link>
      {cue.first.length > 0 && (
        <p className="mt-1 text-[13.5px] leading-relaxed text-muted-foreground">
          {cue.first.map((f, i) => (
            <span key={f.type}>
              {i > 0 && " · "}
              {TYPE[f.type]}: <span className="text-foreground">{f.short}</span> ({f.mark})
            </span>
          ))}
        </p>
      )}
    </div>
  );
}

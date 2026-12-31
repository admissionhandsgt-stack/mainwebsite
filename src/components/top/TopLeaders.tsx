import { Fragment } from "react";
import Link from "@/components/ui/Link";
import type { TopStep } from "@/lib/topColleges";

/** "Best by what matters to you": the lowest fee, the best stipend, the most seats, the oldest — each figure with every college that shares it. */
export default function TopLeaders({ cards }: { cards: { title: string; note?: string; steps: TopStep[]; show: (v: number) => string }[] }) {
  const shown = cards.filter((c) => c.steps.length);
  if (!shown.length) return null;
  return (
    <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {shown.map((c) => (
        <div key={c.title} className="rounded-2xl border border-border bg-card p-5">
          <h3 className="font-heading text-[16px] font-bold leading-snug text-foreground">{c.title}</h3>
          <ol className="mt-3 space-y-2.5 text-[14px] leading-snug">
            {c.steps.map((s) => (
              <li key={s.value} className="flex gap-3">
                <span className="tnum w-[6.4rem] shrink-0 font-bold text-primary-strong dark:text-primary">
                  {c.show(s.value)}
                  {!s.official && "*"}
                </span>
                <span className="min-w-0 text-foreground">
                  {s.colleges.map((x, i) => (
                    <Fragment key={`${x.short}-${i}`}>
                      {i > 0 && ", "}
                      {x.href ? (
                        <Link href={x.href} className="hover:text-primary hover:underline">
                          {x.short}
                        </Link>
                      ) : (
                        x.short
                      )}
                    </Fragment>
                  ))}
                  {s.more > 0 && <span className="text-muted-foreground"> and {s.more} more</span>}
                </span>
              </li>
            ))}
          </ol>
          {c.note && <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground">{c.note}</p>}
        </div>
      ))}
    </div>
  );
}

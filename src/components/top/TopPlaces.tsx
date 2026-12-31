import { Fragment } from "react";
import Link from "@/components/ui/Link";
import { TOP_TYPES, type TopPlace, type TopType } from "@/lib/topColleges";

const TYPE: Record<TopType, string> = { government: "Government", private: "Private", deemed: "Deemed" };

/**
 * State by state (a branch's page) or branch by branch (a state's): the leading colleges of each type, a few names a
 * line with their seats. Each has its own anchor (`#uttar-pradesh`), so "best radiology college in UP" has an address.
 */
export default function TopPlaces({
  items,
}: {
  items: { id: string; heading: string; href: string | null; more: string; note: string; top: TopPlace["top"] }[];
}) {
  return (
    <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {items.map((p) => (
        <section key={p.id} id={p.id} className="scroll-mt-24 rounded-2xl border border-border bg-card p-4 md:p-5">
          <h3 className="font-heading text-[16px] font-bold leading-snug text-foreground">{p.heading}</h3>
          <p className="tnum mt-0.5 text-[12.5px] text-muted-foreground">{p.note}</p>
          <dl className="mt-3 space-y-2 text-[14px] leading-relaxed">
            {TOP_TYPES.filter((t) => p.top[t].length).map((t) => (
              <div key={t}>
                <dt className="inline text-[12px] font-bold uppercase tracking-wide text-muted-foreground">{TYPE[t]}: </dt>
                <dd className="inline">
                  {p.top[t].map((c, i) => (
                    <Fragment key={`${c.short}-${i}`}>
                      {i > 0 && " · "}
                      {c.href ? (
                        <Link href={c.href} className="font-medium text-foreground hover:text-primary hover:underline">
                          {c.short}
                        </Link>
                      ) : (
                        <span className="font-medium text-foreground">{c.short}</span>
                      )}{" "}
                      {c.nirf && <span className="tnum whitespace-nowrap text-[12px] font-semibold text-primary-strong dark:text-primary">NIRF #{c.nirf} </span>}
                      {c.seats > 0 && <span className="tnum text-[12.5px] text-muted-foreground">({c.seats})</span>}
                    </Fragment>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
          {p.href && (
            <p className="mt-3 text-[13.5px]">
              <Link href={p.href} className="font-semibold text-primary-strong hover:underline dark:text-primary">
                {p.more}
              </Link>
            </p>
          )}
        </section>
      ))}
    </div>
  );
}

import Link from "@/components/ui/Link";
import { TOP_TYPES, topPath, type TopBranch, type TopLargest, type TopType } from "@/lib/topColleges";
import { n } from "@/components/top/TopTable";

const HEAD: Record<TopType, string> = { government: "Most seats, government", private: "Most seats, private", deemed: "Most seats, deemed" };

/**
 * Every branch on one line, for the hub (2026-12-31): the link to its page, NMC's count, and the largest department of
 * each kind. It replaced a card a branch, which named the same six NIRF colleges twenty-two times over 8,000 phone pixels.
 */
export default function TopBranches({ rows, caption }: { rows: { branch: TopBranch; largest: Record<TopType, TopLargest | null> }[]; caption: string }) {
  return (
    <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
      <table className="dt w-full min-w-[920px] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-border bg-surface-1 text-[12px] uppercase tracking-wide text-muted-foreground">
          <tr>
            <th scope="col" className="min-w-[10.5rem] px-4 py-3 font-semibold">Branch</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">Colleges</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">Seats</th>
            {TOP_TYPES.map((t) => (
              <th key={t} scope="col" className="w-[22%] px-4 py-3 font-semibold">{HEAD[t]}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border align-top">
          {rows.map(({ branch, largest }) => (
            <tr key={branch.slug}>
              <th scope="row" className="px-4 py-3 text-left font-semibold">
                <Link href={topPath(branch.slug)} className="text-primary-strong hover:underline dark:text-primary">
                  Best {branch.name} colleges
                </Link>
              </th>
              <td className="tnum px-4 py-3 text-right">{n(branch.colleges)}</td>
              <td className="tnum px-4 py-3 text-right">{n(branch.seats)}</td>
              {TOP_TYPES.map((t) => {
                const c = largest[t];
                return (
                  <td key={t} className="px-4 py-3">
                    {c ? (
                      <>
                        {c.href ? (
                          <Link href={c.href} className="text-foreground hover:text-primary hover:underline">{c.short}</Link>
                        ) : (
                          c.short
                        )}{" "}
                        <span className="tnum whitespace-nowrap text-[12.5px] text-muted-foreground">
                          ({n(c.seats)}{c.tied > 0 ? `, tied with ${c.tied} other${c.tied > 1 ? "s" : ""}` : ""})
                        </span>
                      </>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

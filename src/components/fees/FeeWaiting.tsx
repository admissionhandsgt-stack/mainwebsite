import Link from "@/components/ui/Link";
import type { FeeCollege } from "@/lib/mbbsFeeTables";

const TYPE = { government: "Government", private: "Private", deemed: "Deemed" } as const;

/** The colleges with no official fee read yet, each with the listing's bracket, marked *. */
export default function FeeWaiting({ colleges, caption, showState = false }: { colleges: FeeCollege[]; caption: string; showState?: boolean }) {
  return (
    <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
      <table className="dt dt-stack w-full min-w-[480px] [--stack:3] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-border bg-surface-1 text-[12px] uppercase tracking-wide text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">College</th>
            <th scope="col" className="px-4 py-3 font-semibold">{showState ? "State" : "Type"}</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">MBBS seats</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">Fee, as listed*</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {colleges.map((w) => (
            <tr key={w.slug ?? w.short}>
              <th scope="row" className="px-4 py-2.5 font-medium">
                {w.slug ? <Link href={`/mbbs-india/colleges/${w.slug}`} className="hover:text-primary hover:underline">{w.short}</Link> : w.short}
                {w.city && !w.short.toLowerCase().includes(w.city.toLowerCase()) && <span className="block text-[12.5px] font-normal text-muted-foreground">{w.city}</span>}
              </th>
              <td className="px-4 py-2.5 text-muted-foreground" data-l={showState ? "State" : "Type"}>{showState ? w.state : TYPE[w.type]}</td>
              <td className="tnum px-4 py-2.5 text-right text-muted-foreground" data-l="MBBS seats">{w.seats ?? "—"}</td>
              <td className="tnum px-4 py-2.5 text-right" data-l="Fee, as listed*">{w.listed ?? <span className="text-muted-foreground">not published</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

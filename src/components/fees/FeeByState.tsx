import Link from "@/components/ui/Link";
import { bandText, lakh, PER_WORDS, type FeeBand } from "@/lib/mbbsFeeTables";

/** One kind of seat, state by state: the range, the middle and how many colleges it covers. */
export default function FeeByState({ rows, caption }: { rows: { label: string; href: string | null; band: FeeBand }[]; caption: string }) {
  const th = "px-4 py-3 font-semibold";
  return (
    <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
      <table className="dt dt-stack w-full min-w-[520px] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-border bg-surface-1 text-[12px] uppercase tracking-wide text-muted-foreground">
          <tr>
            <th scope="col" className={th}>State</th>
            <th scope="col" className={`${th} text-right`}>Colleges</th>
            <th scope="col" className={`${th} text-right`}>Lowest to highest</th>
            <th scope="col" className={`${th} text-right`}>Middle fee</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map(({ label, href, band: b }) => (
            <tr key={label}>
              <th scope="row" className="px-4 py-2.5 font-medium">
                {href ? <Link href={href} className="text-primary-strong hover:underline dark:text-primary">{label}</Link> : label}
                <span className="tnum block text-[12.5px] font-normal text-muted-foreground sm:hidden">{b.colleges} {b.colleges === 1 ? "college" : "colleges"}</span>
              </th>
              <td className="tnum px-4 py-2.5 text-right text-muted-foreground" data-none="">{b.colleges}</td>
              <td className="tnum px-4 py-2.5 text-right" data-l="Lowest to highest">
                {b.lo === b.hi ? "one fee" : <><span className="whitespace-nowrap">{lakh(b.lo)}</span> – <span className="whitespace-nowrap">{lakh(b.hi)}</span></>}
              </td>
              <td className="tnum px-4 py-2.5 text-right" data-l="Middle fee">
                <span className="font-semibold">{bandText({ ...b, per: "year" })}</span> <span className="text-[12.5px] text-muted-foreground">{PER_WORDS[b.per]}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

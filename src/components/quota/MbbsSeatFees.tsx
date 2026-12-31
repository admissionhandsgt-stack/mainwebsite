import Link from "@/components/ui/Link";
import { getMbbsStates } from "@/lib/content";
import type { MbbsFees, MbbsSeat } from "@/lib/mbbsFees";
import { pageCopy } from "@/lib/pageCopy";
import MbbsFeeCue from "@/components/fees/MbbsFeeCue";

/**
 * MBBS NRI or management fees, state by state, from the official 2026-27 rows (2026-12-30). It replaces the paragraph that said
 * we publish no fee for these seats: the listing named no quota, the fee orders do. One figure per college; the deemed
 * universities are a line of their own, because MCC allots their seats and they are priced apart.
 */
const money = (v: number) =>
  v >= 10_000_000 ? `₹${+(v / 10_000_000).toFixed(2)} Cr` : v >= 100_000 ? `₹${+(v / 100_000).toFixed(2)} L` : `₹${Math.round(v).toLocaleString("en-IN")}`;
const norm = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z]/g, "");

export default async function MbbsSeatFees({ fees, seat, family }: { fees: MbbsFees; seat: MbbsSeat; family: string }) {
  const s = fees.all[seat];
  const groups = fees.groups[seat];
  if (!s?.colleges || s.p10Fee == null || s.p90Fee == null || s.medianFee == null || !groups.length) return null;
  const [copy, states] = await Promise.all([
    pageCopy("page.quota.mbbs_fees", {
      family, session: fees.session, colleges: s.colleges.toLocaleString("en-IN"),
      lo: money(s.p10Fee), hi: money(s.p90Fee), median: money(s.medianFee),
    }),
    getMbbsStates(),
  ]);
  const slugOf = new Map(states.map((x) => [norm(x.name), x.slug]));
  const hrefOf = (label: string) =>
    label === "Deemed universities" ? "/mbbs-india/deemed-universities" : slugOf.has(norm(label)) ? `/mbbs-india/${slugOf.get(norm(label))}` : null;
  const th = "px-3 py-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground sm:px-4";
  return (
    <div className="mt-6" id="mbbs-fees">
      <h3 className="font-heading text-lg font-bold text-foreground md:text-xl">{copy.title}</h3>
      <p className="tnum mt-1.5 max-w-[74ch] text-[14.5px] leading-relaxed text-muted-foreground">{copy.intro}</p>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className={`${th} text-left`}>State</th>
              <th scope="col" className={`${th} text-right`}>Colleges</th>
              <th scope="col" className={`${th} text-right`}>Fee a year</th>
              <th scope="col" className={`${th} text-right`}>Middle</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => {
              const href = hrefOf(g.label);
              return (
                <tr key={g.label} className="border-b border-border last:border-0">
                  <th scope="row" className="px-3 py-3 text-left text-[14px] font-medium text-foreground sm:px-4">
                    {href ? <Link href={href} className="hover:text-primary hover:underline">{g.label}</Link> : g.label}
                  </th>
                  <td className="tnum px-3 py-3 text-right text-[14px] text-foreground sm:px-4">{g.colleges}</td>
                  <td className="tnum px-3 py-3 text-right text-[14px] text-foreground sm:px-4">
                    {g.lo === g.hi ? money(g.lo) : <><span className="whitespace-nowrap">{money(g.lo)}</span> – <span className="whitespace-nowrap">{money(g.hi)}</span></>}
                  </td>
                  <td className="tnum px-3 py-3 text-right text-[14px] font-semibold text-foreground sm:px-4">{money(g.median)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 max-w-[90ch] text-[12.5px] leading-relaxed text-muted-foreground">{copy.note}</p>
      <MbbsFeeCue kind={seat === "nri" ? "nri-quota" : "management-quota"} className="mt-4" />
    </div>
  );
}

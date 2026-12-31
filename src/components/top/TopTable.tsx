import Link from "@/components/ui/Link";
import { approxFeeFor } from "@/lib/chance";
import { hrefOf, type TopFee, type TopRow } from "@/lib/topColleges";

/**
 * The colleges of one type, in the page's order (lib/topColleges.ts: NIRF's rank, then NMC's seats). A row is one
 * college; its fee names the kind of seat it is for, an official figure is exact and a listing figure a bracket with *.
 * No rank a college closed at, here or anywhere. Server component.
 */
export const n = (v: number | null | undefined) => (v == null ? "—" : v.toLocaleString("en-IN"));
export const lakh = (v: number) => {
  const trim = (x: number) => x.toFixed(2).replace(/\.?0+$/, "");
  if (v >= 1e7) return `₹${trim(v / 1e7)} Cr`;
  if (v >= 1e5) return `₹${trim(v / 1e5)} L`;
  return `₹${Math.round(v).toLocaleString("en-IN")}`;
};
const feeText = (f: TopFee) => (f.official ? lakh(f.inr) : (approxFeeFor(f.inr, "per year") ?? "—").replace(" /yr*", "*"));

function Fees({ r, branch }: { r: TopRow; branch: boolean }) {
  const lines: [string, string][] = branch
    ? [...(r.pgFee.merit ? [["State", feeText(r.pgFee.merit)] as [string, string]] : []), ...(r.pgFee.paid ? [[r.type === "deemed" ? "Paid" : "Mgmt", feeText(r.pgFee.paid)] as [string, string]] : [])]
    : [
        ...(r.mbbsFee.state ? [["State", lakh(r.mbbsFee.state)] as [string, string]] : []),
        ...(r.mbbsFee.management && r.mbbsFee.management !== r.mbbsFee.state ? [[r.type === "deemed" ? "Paid" : "Mgmt", lakh(r.mbbsFee.management)] as [string, string]] : []),
      ];
  if (!lines.length) return <span className="text-muted-foreground">—</span>;
  return (
    <>
      {lines.map(([label, text]) => (
        <span key={label} className="block whitespace-nowrap">
          <span className="text-muted-foreground">{r.type === "government" ? "" : `${label}: `}</span>
          <span className="tnum font-medium text-foreground">{text}</span>
        </span>
      ))}
    </>
  );
}

export default function TopTable({ rows, branch, showState, caption }: { rows: TopRow[]; /** The branch's short name on a branch page. */ branch?: string; showState: boolean; caption: string }) {
  return (
    <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
      <table className="dt w-full min-w-[860px] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-border bg-surface-1 text-[12px] uppercase tracking-wide text-muted-foreground">
          <tr>
            <th scope="col" className="w-[34%] min-w-[13.5rem] px-4 py-3 font-semibold">College</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">NIRF rank</th>
            {branch ? <th scope="col" className="px-4 py-3 text-right font-semibold">{branch} seats</th> : <th scope="col" className="px-4 py-3 text-right font-semibold">MBBS seats</th>}
            <th scope="col" className="px-4 py-3 text-right font-semibold">{branch ? "All MD/MS seats" : "MD/MS seats"}</th>
            <th scope="col" className="px-4 py-3 font-semibold">{branch ? `${branch} fee, a year` : "MBBS fee, a year"}</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">PG stipend, year 1</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border align-top">
          {rows.map((r) => {
            const href = hrefOf(r, branch ? "pg" : "ug");
            const since = branch ? r.branchSince : r.since;
            const place = [r.city && !r.short.includes(r.city) ? r.city : null, showState && r.state !== r.city ? r.state : null].filter(Boolean).join(", ");
            return (
              <tr key={r.code}>
                <th scope="row" className="px-4 py-2.5 font-medium">
                  {href ? (
                    <Link href={href} className="text-foreground hover:text-primary hover:underline">
                      {r.short}
                    </Link>
                  ) : (
                    <span className="text-foreground">{r.short}</span>
                  )}
                  <span className="block text-[12px] font-normal text-muted-foreground">
                    {[place, since ? `${branch ?? "teaching"} since ${since}` : null, r.ss ? `${n(r.ss)} DM/MCh ${r.ss === 1 ? "seat" : "seats"}` : null].filter(Boolean).join(" · ")}
                  </span>
                </th>
                <td className="tnum px-4 py-2.5 text-right font-semibold">{r.nirf ? `#${r.nirf}` : <span className="font-normal text-muted-foreground">—</span>}</td>
                <td className="tnum px-4 py-2.5 text-right font-semibold">{n(branch ? r.branchSeats : r.mbbs)}</td>
                <td className="tnum px-4 py-2.5 text-right">{r.mdms ? n(r.mdms) : "—"}</td>
                <td className="px-4 py-2.5 text-[13px]">
                  <Fees r={r} branch={!!branch} />
                </td>
                <td className="tnum px-4 py-2.5 text-right">
                  {r.stipend ? (
                    <>
                      ₹{n(r.stipend.y1)}
                      {r.stipend.source !== "official" && r.stipend.source !== "state" && "*"}
                    </>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

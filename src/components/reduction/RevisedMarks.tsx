import type { QualifyingNotice } from "@/lib/neetPgQualifying";

/**
 * NEET PG qualifying marks after NBEMS lowers them: the revised marks beside the ones declared with the result, category
 * by category, with how many candidates scored at or above each. One table for the reduction page and the qualifying-marks
 * page, so the two can never disagree. Counts are read from NBEMS's published scores; every category's ranks together.
 */
export default function RevisedMarks({
  lowered,
  result,
  reach,
  labels,
  caption,
}: {
  lowered: QualifyingNotice;
  result: QualifyingNotice;
  /** Candidates at or above a score, or null when the result list is not loaded. */
  reach: (score: number) => number | null;
  labels: { category: string; now: string; before: string; reach: string; more: string };
  caption: string;
}) {
  const n = (v: number) => v.toLocaleString("en-IN");
  const rows = lowered.rows.map((x, i) => {
    const was = result.rows[i];
    const a = reach(x.score);
    const b = was ? reach(was.score) : null;
    return { ...x, was, at: a, more: a != null && b != null ? a - b : null };
  });
  const counted = rows.some((r) => r.at != null);
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-card">
      <table className="w-full text-left text-sm">
        <caption className="px-4 pt-3 text-left text-[13px] font-semibold text-foreground">{caption}</caption>
        <thead className="border-b border-border bg-surface-1 text-[11.5px] uppercase tracking-wide text-muted-foreground sm:text-[12px]">
          <tr>
            <th scope="col" className="px-3 py-3 font-semibold sm:px-4">{labels.category}</th>
            <th scope="col" className="px-3 py-3 text-right font-semibold sm:px-4">{labels.now}</th>
            <th scope="col" className="px-3 py-3 text-right font-semibold sm:px-4">{labels.before}</th>
            {counted && <th scope="col" className="px-3 py-3 text-right font-semibold sm:px-4">{labels.reach}</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((x) => (
            <tr key={x.category}>
              <th scope="row" className="px-3 py-3 font-medium text-foreground sm:px-4">{x.category}</th>
              <td className="tnum px-3 py-3 text-right align-top sm:px-4">
                <span className="text-[17px] font-bold text-foreground">{x.score}</span>
                <span className="block text-[12px] text-muted-foreground">{x.percentile} percentile</span>
              </td>
              <td className="tnum px-3 py-3 text-right align-top sm:px-4">
                <span className="text-[15px] text-foreground">{x.was?.score ?? "—"}</span>
                {x.was && <span className="block text-[12px] text-muted-foreground">{x.was.percentile} percentile</span>}
              </td>
              {counted && (
                <td className="tnum px-3 py-3 text-right align-top sm:px-4">
                  <span className="text-[15px] text-foreground">{x.at != null ? n(x.at) : "—"}</span>
                  {x.more != null && <span className="block text-[12px] text-muted-foreground">{labels.more.replace("{more}", n(x.more))}</span>}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

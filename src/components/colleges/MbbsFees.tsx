import type { CollegeFee } from "@/lib/collegeQueries";
import { exactFeeFor, exactInr, feeKind } from "@/lib/chance";

/**
 * An MBBS college's official 2026-27 fees, one line per seat type (2026-12-30). Until then an MBBS page printed one
 * bracket over figures that named no quota, so a family could not tell a state seat's fee from a management seat's.
 * Drawn only from official rows; a college without one keeps the bracket in the box under its name and gets no table.
 */

const ORDER = [
  "All seats", "Non-NRI quota", "General quota", "State quota", "All India Quota", "Private quota", "Minority quota", "Institutional quota",
  "Management quota", "Deemed/Paid quota", "NRI quota",
];
const rank = (q: string) => {
  const i = ORDER.findIndex((o) => q.startsWith(o));
  return i < 0 ? 6 : i;
};

/** "G.O.Rt.No.786 … (https://…)" → its words and its address. */
function sourceOf(text: string): { title: string; url: string | null } {
  const url = text.match(/https?:\/\/[^\s)]+/)?.[0] ?? null;
  const title = text.replace(/\s*\(?https?:\/\/[^\s)]+\)?/, "").trim();
  return { title, url };
}

export default function MbbsFees({ fees, name, course }: { fees: CollegeFee[]; name: string; course: string }) {
  const rows = fees
    .filter((f) => f.official && ((f.feeInr ?? 0) > 0 || (f.feeUsd ?? 0) > 0))
    .sort((a, b) => rank(a.quota) - rank(b.quota) || (a.feeInr ?? 0) - (b.feeInr ?? 0));
  if (!rows.length) return null;
  const sources = Array.from(new Set(rows.map((r) => r.source).filter((s): s is string => !!s))).map(sourceOf);
  const th = "px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground";
  return (
    <section id="fees" className="mt-8 scroll-mt-[calc(var(--site-top,112px)_+_1rem)]">
      <h2 className="font-heading text-xl font-bold text-foreground md:text-2xl">
        {course} fees at {name}, 2026-27
      </h2>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-surface-2">
              <th scope="col" className={`${th} text-left`}>Seat</th>
              <th scope="col" className={`${th} text-right`}>Fee</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((f, i) => {
              const { short, detail } = feeKind(f.feeLabel);
              const dollars = f.feeCurrency === "USD" && (f.feeUsd ?? 0) > 0;
              return (
                <tr key={i} className="border-t border-border align-top">
                  <th scope="row" className="px-4 py-3 text-left text-[14.5px] font-semibold text-foreground">
                    {f.quota}
                    {detail && <span className="mt-0.5 block text-[12.5px] font-normal leading-snug text-muted-foreground">{detail}</span>}
                  </th>
                  <td className="tnum px-4 py-3 text-right text-[15px] font-semibold text-foreground">
                    {exactFeeFor(f.feeInr, f.feePeriodicity, f.feeUsd, f.feeCurrency)}
                    <span className="mt-0.5 block text-[12px] font-normal text-muted-foreground">
                      {[
                        short,
                        f.feePeriodicity === "not stated" ? "per year or whole course not stated" : null,
                        dollars && f.feeInr ? `≈ ${exactInr(f.feeInr)}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 max-w-[90ch] text-[12.5px] leading-relaxed text-muted-foreground">
        &ldquo;Tuition fee&rdquo; is the tuition alone; hostel, deposit, university and other charges are extra. For a seat
        type not listed here, ask the college for its 2026-27 fee, and confirm the fee for your seat before you pay.
      </p>
      {sources.length > 0 && (
        <p className="mt-1 max-w-[90ch] text-[12.5px] leading-relaxed text-muted-foreground">
          Source:{" "}
          {sources.map((s, i) => (
            <span key={i}>
              {i > 0 && "; "}
              {s.url ? (
                <a href={s.url} target="_blank" rel="nofollow noopener noreferrer" className="underline hover:text-foreground">{s.title}</a>
              ) : (
                s.title
              )}
            </span>
          ))}
        </p>
      )}
    </section>
  );
}

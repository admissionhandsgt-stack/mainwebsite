import Link from "@/components/ui/Link";
import { FEE_COLS, yearlyOf, type FeeCol, type FeeLine, type FeeSection } from "@/lib/mbbsFeeTables";

/**
 * MBBS fees, a row a college and a column a kind of seat (2027-01-01): the state pages, the pages by kind of seat and the
 * deemed universities page. Official 2026-27 figures only. What a figure covers is a lettered note under the table when
 * several share it, and printed in its cell when it is the college's own. Rows carry the data tools' marks
 * (components/ui/DataTools). Server component.
 */
const cityKey = (v: string | null) => (v ?? "").toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
export const feeKey = cityKey;

/** The seat's own name, where the column's heading does not already say it. */
function seatOf(l: FeeLine, head: string): string | null {
  if (head === "Fee, every seat" || (head === "Fee, every Indian seat" && !/^All seats/i.test(l.seat))) return null;
  if (/^every seat except NRI/i.test(l.note)) return null; // the note says it
  if (/^All seats/i.test(l.seat)) return "every seat";
  if (/^Non-NRI/i.test(l.seat)) return "every Indian seat";
  if (/^Minority/i.test(l.seat)) return head === "Minority seat" ? null : "minority seat";
  if (/^All India/i.test(l.seat)) return "All India quota";
  if (/^General/i.test(l.seat)) return "general seat";
  if (/^Institutional/i.test(l.seat)) return l.col === "merit" ? "ESIC ward seat" : null;
  return null;
}

/** One heading a column: "Every seat" where the college charges one fee, "State quota" where the state's seats have their own. */
function headOf(s: FeeSection, col: FeeCol): string {
  if (col === "nri") return "NRI quota";
  if (col === "private") return "Private merit seat";
  if (col === "management") return s.type === "deemed" ? "Paid seat" : "Management quota";
  const seats = s.colleges.flatMap((c) => c.lines.filter((l) => l.col === "merit").map((l) => l.seat));
  if (seats.every((x) => /^All seats/i.test(x))) return "Fee, every seat";
  if (seats.every((x) => /^(All seats|Non-NRI)/i.test(x))) return "Fee, every Indian seat";
  if (seats.length && seats.every((x) => /^Minority/i.test(x))) return "Minority seat";
  return seats.every((x) => /^(State quota|General|Minority)/i.test(x)) ? "State quota" : "Merit seat";
}

const TYPE = { government: "Government", private: "Private", deemed: "Deemed" } as const;

export default function MbbsFeeTable({
  section,
  id,
  caption,
  showState = false,
  showType = false,
  cols = section.cols,
}: {
  section: FeeSection;
  id: string;
  caption: string;
  showState?: boolean;
  showType?: boolean;
  cols?: FeeCol[];
}) {
  const shown = FEE_COLS.filter((c) => cols.includes(c) && section.cols.includes(c));
  // The notes of the columns on show, lettered in their own order.
  const used = section.notes.filter((n) => section.colleges.some((c) => c.lines.some((l) => shown.includes(l.col) && l.note === n.text)));
  const notes = used.map((n, i) => ({ ...n, mark: n.mark ? String.fromCharCode(97 + i) : "" }));
  const mark = new Map(notes.map((n) => [n.text, n.mark]));
  const heads = Object.fromEntries(shown.map((c) => [c, headOf(section, c)])) as Record<FeeCol, string>;
  const one = notes.length === 1 && !notes[0].mark;
  return (
    <>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
        <table id={id} className={`dt dt-stack w-full text-left text-sm ${shown.length === 1 ? "dt-stack-1 " : ""}${shown.length > 2 ? "min-w-[820px]" : shown.length > 1 ? "min-w-[640px]" : "min-w-[480px]"}`}>
          <caption className="sr-only">{caption}</caption>
          <thead className="border-b border-border bg-surface-1 text-[12px] uppercase tracking-wide text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">College</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">MBBS seats</th>
              {shown.map((c) => (
                <th key={c} scope="col" className="px-4 py-3 text-right font-semibold">{heads[c]}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {section.colleges.map((c) => {
              const where = [
                c.city && !c.short.toLowerCase().includes(c.city.toLowerCase()) && !(showState && c.city === c.state) ? c.city : null,
                showState ? c.state : null,
                showType ? TYPE[c.type] : null,
              ]
                .filter(Boolean)
                .join(" · ");
              // On a phone (`dt-stack`) an empty cell is left out, and a college's only figure takes the full width.
              const filled = shown.filter((k) => c.lines.some((l) => l.col === k)).length;
              const phone = (k: FeeCol) =>
                shown.length === 1 ? {} : !c.lines.some((l) => l.col === k) ? { "data-none": "" } : filled === 1 ? { "data-wide": "" } : {};
              return (
              <tr
                key={c.slug ?? `${c.short}-${c.state}`}
                id={c.slug ? `c-${c.slug}` : undefined}
                className="align-top"
                data-row=""
                data-f-city={cityKey(c.city) || undefined}
                data-f-state={cityKey(c.state)}
                data-f-type={c.type}
                data-s-name={c.short.toLowerCase()}
                {...(c.seats ? { "data-s-seats": c.seats } : {})}
                {...Object.fromEntries(shown.map((k) => [`data-s-${k}`, yearlyOf(c, k) ?? undefined]))}
              >
                <th scope="row" className="w-[34%] px-4 py-3 font-medium">
                  {c.slug ? (
                    <Link href={`/mbbs-india/colleges/${c.slug}`} className="text-foreground hover:text-primary hover:underline">{c.short}</Link>
                  ) : (
                    c.short
                  )}
                  <span className="mt-0.5 block text-[12.5px] font-normal text-muted-foreground">
                    {where}
                    {c.seats ? <span className="tnum sm:hidden">{where ? " · " : ""}{c.seats} seats</span> : null}
                  </span>
                </th>
                <td className="tnum px-4 py-3 text-right text-muted-foreground" data-none="">{c.seats ?? "—"}</td>
                {shown.map((k) => {
                  const lines = c.lines.filter((l) => l.col === k);
                  return (
                    <td key={k} className="px-4 py-3 text-right" data-l={heads[k]} {...phone(k)}>
                      {lines.length === 0 && <span className="text-muted-foreground">—</span>}
                      {lines.map((l, i) => {
                        const m = mark.get(l.note);
                        const small = [seatOf(l, heads[k]), l.approx, m == null ? l.note : null].filter(Boolean).join(" · ");
                        return (
                          <span key={i} className={`block ${i ? "mt-1.5" : ""}`}>
                            <span className="tnum font-semibold text-foreground sm:whitespace-nowrap">{l.text}</span>
                            {m && <sup className="ml-0.5 text-[11px] font-semibold text-primary-strong">{m}</sup>}
                            {small && <span className="ml-auto block max-w-[30ch] text-[12px] leading-snug text-muted-foreground">{small}</span>}
                          </span>
                        );
                      })}
                    </td>
                  );
                })}
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {notes.length > 0 && (
        <p className="mt-2.5 max-w-[110ch] text-[12.5px] leading-relaxed text-muted-foreground">
          {one ? (
            <>Every figure here: {notes[0].text.charAt(0).toLowerCase() + notes[0].text.slice(1)}.</>
          ) : (
            notes.map((n, i) => (
              <span key={n.mark}>
                {i > 0 && " · "}
                <span className="font-semibold text-primary-strong">{n.mark}</span> {n.text}
              </span>
            ))
          )}
        </p>
      )}
    </>
  );
}

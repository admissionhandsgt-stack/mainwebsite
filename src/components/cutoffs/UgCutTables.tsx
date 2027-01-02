import Link from "@/components/ui/Link";
import { BAND_COLS, catOf, type CutBlock, type CutCategory, type CutCollege } from "@/lib/ugStateCuts";
import { quotaName, topOf } from "@/lib/ugCutWords";

const n = (v: number | null) => (v == null ? "—" : v.toLocaleString("en-IN"));
const HEAD = "border-b border-border bg-surface-1 text-[12px] uppercase tracking-wide text-muted-foreground";

/** One seat type's cut off, category by category; the state's special lists (women, defence, sports…) fold under it. */
export function CutCategoryTable({ categories, caption, more }: { categories: CutCategory[]; caption: string; more?: string }) {
  const main = categories.filter((c) => c.main);
  const rest = categories.filter((c) => !c.main);
  const middle = main.some((c) => c.middle);
  const first = main.some((c) => c.r1);
  return (
    <>
      <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="dt dt-stack w-full min-w-[560px] text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className={HEAD}>
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">Category</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">Last rank, all rounds</th>
              {first && <th scope="col" className="px-4 py-3 text-right font-semibold">Last rank, round 1</th>}
              {middle && <th scope="col" className="px-4 py-3 text-right font-semibold">Middle college*</th>}
              <th scope="col" className="px-4 py-3 text-right font-semibold">Colleges</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {main.map((c) => (
              <tr key={c.code}>
                <th scope="row" className="px-4 py-3 font-semibold text-foreground">
                  {c.label}
                  {c.label === "General" || c.label.startsWith(c.code) ? null : <span className="ml-1.5 text-[12px] font-normal text-muted-foreground">{c.code}</span>}
                </th>
                <td data-l="Last rank, all rounds" className="tnum px-4 py-3 text-right text-[15px] font-bold text-foreground">{n(c.last)}</td>
                {first && <td data-l="Last rank, round 1" {...(c.r1 ? {} : { "data-none": "" })} className="tnum px-4 py-3 text-right text-foreground">{n(c.r1)}</td>}
                {middle && <td data-l="Middle college*" {...(c.middle ? {} : { "data-none": "" })} className="tnum px-4 py-3 text-right text-muted-foreground">{c.middle ?? "—"}</td>}
                <td data-l="Colleges" className="tnum px-4 py-3 text-right text-muted-foreground">{c.colleges}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rest.length > 0 && more && (
        <details className="mt-3 rounded-2xl border border-border bg-card">
          <summary className="cursor-pointer px-4 py-3 text-[14px] font-semibold text-primary-strong dark:text-primary">{more.replace("{count}", String(rest.length))}</summary>
          <ul className="tnum grid gap-x-6 gap-y-1 border-t border-border px-4 py-3 text-[13.5px] sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((c) => (
              <li key={c.code} className="flex items-baseline justify-between gap-3">
                <span className="text-foreground">{c.code}</span>
                <span className="text-right text-muted-foreground">
                  <span className="font-semibold text-foreground">{n(c.last)}</span> · {c.colleges} colleges
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

/** Management, NRI and the other paid seats: one row a quota. */
export function PaidSeatTable({ blocks, caption }: { blocks: CutBlock[]; caption: string }) {
  return (
    <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-card">
      <table className="dt dt-stack w-full min-w-[520px] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className={HEAD}>
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">Seat</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">Last rank, all rounds</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">Colleges</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {blocks.map((b) => {
            const top = topOf(b);
            return (
              <tr key={b.key}>
                <th scope="row" className="px-4 py-3 font-semibold text-foreground">
                  {quotaName(b.quota)}
                  <span className="ml-1.5 text-[12.5px] font-normal text-muted-foreground">{b.owner === "government" ? "government colleges" : "private colleges"}</span>
                </th>
                <td data-l="Last rank, all rounds" className="tnum px-4 py-3 text-right text-[15px] font-bold text-foreground">{n(top.last)}</td>
                <td data-l="Colleges" className="tnum px-4 py-3 text-right text-muted-foreground">{top.colleges}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Every college's bands, by name: the state's own lists and the All India Quota's general list. */
export function CollegeBandTable({ colleges, caption }: { colleges: CutCollege[]; caption: string }) {
  const cols = BAND_COLS.filter((c) => colleges.some((k) => k.state[c]));
  const aiq = colleges.some((k) => k.aiq);
  const Cell = ({ label, v }: { label: string; v: string | null | undefined }) => (
    <td data-l={label} {...(v ? {} : { "data-none": "" })} className="tnum whitespace-nowrap px-3 py-2.5 text-right text-foreground">{v ? v.replace(/^≈\s*/, "") : "—"}</td>
  );
  return (
    <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-card">
      <table className={`dt dt-stack w-full text-left text-sm [--stack:3] ${cols.length > 2 ? "min-w-[760px]" : "min-w-[480px]"}`}>
        <caption className="sr-only">{caption}</caption>
        <thead className={HEAD}>
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">College</th>
            {cols.map((c) => <th key={c} scope="col" className="px-3 py-3 text-right font-semibold">{c}</th>)}
            {aiq && <th scope="col" className="px-3 py-3 text-right font-semibold">All India Quota, General</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {colleges.map((k) => (
            <tr key={k.slug}>
              <th scope="row" className="px-4 py-2.5 font-medium">
                <Link href={`/mbbs-india/colleges/${k.slug}`} className="text-foreground hover:text-primary hover:underline">{k.name}</Link>
                {k.place && <span className="text-[12.5px] font-normal text-muted-foreground">, {k.place}</span>}
              </th>
              {cols.map((c) => <Cell key={c} label={c} v={k.state[c]} />)}
              {aiq && <Cell label="AIQ General" v={k.aiq} />}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A list under its candidate's name for it: a state without an OBC list shows the one that stands in for it, named. */
const OBC_LISTS = ["OBC", "SEBC", "BC"];
const cellOf = (cats: CutCategory[] | undefined, col: string) => {
  const c = (col === "OBC" ? OBC_LISTS : [col]).map((l) => catOf(cats, l)).find(Boolean);
  return c ? { v: n(c.last), tag: c.label === col ? null : c.label } : null;
};

/** State by state, one seat type: the last rank in each main category. `rows` decides the order and what each is called. */
export function StateRankTable({ rows, caption, first = "State", unit }: {
  rows: { key: string; href: string; name: string; tag?: string; categories: CutCategory[]; colleges: number }[];
  caption: string;
  first?: string;
  unit: string;
}) {
  const cols = BAND_COLS.filter((c) => rows.some((r) => cellOf(r.categories, c)));
  return (
    <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-card">
      <table className="dt dt-stack w-full min-w-[720px] text-left text-sm [--stack:3]">
        <caption className="sr-only">{caption}</caption>
        <thead className={HEAD}>
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">{first}</th>
            {cols.map((c) => <th key={c} scope="col" className="px-3 py-3 text-right font-semibold">{c}</th>)}
            <th scope="col" className="px-4 py-3 text-right font-semibold">{unit}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((r) => (
            <tr key={r.key}>
              <th scope="row" className="px-4 py-3 font-semibold">
                <Link href={r.href} className="text-primary-strong hover:underline dark:text-primary">{r.name}</Link>
                {r.tag && <span className="ml-1.5 text-[12.5px] font-normal text-muted-foreground">{r.tag}</span>}
              </th>
              {cols.map((c) => {
                const x = cellOf(r.categories, c);
                return (
                  <td key={c} data-l={c} {...(x ? {} : { "data-none": "" })} className={`tnum whitespace-nowrap px-3 py-3 text-right text-foreground ${c === "General" ? "text-[15px] font-bold" : ""}`}>
                    {x ? <>{x.tag && <span className="mr-1 text-[11.5px] text-muted-foreground">{x.tag}</span>}{x.v}</> : "—"}
                  </td>
                );
              })}
              <td data-l={unit} className="tnum px-4 py-3 text-right text-muted-foreground">{r.colleges}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

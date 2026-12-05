import InsightCards from "@/components/ui/InsightCards";
import DataTools, { type ToolLabels } from "@/components/ui/DataTools";
import { branchAliases, branchKind } from "@/lib/branchKinds";
import vacancy from "@/data/mccVacancy2026Round3.json";

/**
 * MCC's Round 3 clear and virtual vacancy lists as group counts — branch, seat type, state, category (2026-12-05).
 * Built by scripts/mcc/vacancy_summary.py from MCC's own PDFs, which refuses to write unless the rows add up to the total
 * MCC prints. No college is named: a college's vacant seats are counselling work. "Searched as "neet pg round 3 vacant
 * seats branch wise" — the competitors print the two totals only.
 *
 * When MCC posts a revised list, re-run the script and replace src/data/mccVacancy2026Round3.json.
 */

interface Part {
  total: number;
  colleges: number;
  quotas: Record<string, number>;
  categories: Record<string, number>;
}
interface Data {
  year: number;
  round: string;
  on: string;
  clear_url: string;
  virtual_url?: string;
  clear: Part & { states: Record<string, number>; branches: { code: string; name: string; seats: number; quotas: Record<string, number> }[] };
  virtual?: Part & { branches: Record<string, number> };
}
export const ROUND_VACANCY = vacancy as unknown as Data;

const QUOTA_LABEL: Record<string, string> = {
  "All India": "All India Quota",
  "Self-Financed Merit Seat": "Deemed universities — paid seats",
  "DNB Quota": "DNB (NBEMS)",
  "Non-Resident Indian": "NRI (deemed universities)",
  "Delhi University Quota": "Delhi University quota",
  "Armed Forces Medical": "Armed Forces Medical Services",
  "Banaras Hindu University": "BHU internal quota",
  "IP University Quota": "IP University quota",
  "Aligarh Muslim University": "AMU internal quota",
  "Jain Minority Quota": "Jain minority quota",
  "Muslim Minority Quota": "Muslim minority quota",
};

const title = (s: string) =>
  s
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase())
    .replace(/\b(And|Of|In|The)\b/g, (m) => m.toLowerCase())
    .replace(/\bEnt\b/g, "ENT")
    .replace(/\bObg\b/g, "OBG");

export type VacancyType = "mdms" | "nbems" | "diploma";

/**
 * "M.D. General Medicine" → MD General Medicine; "(NBEMS) GENERAL MEDICINE" → DNB General Medicine;
 * "(NBEMS-DIPLOMA) PAEDIATRICS" → Diploma Paediatrics (NBEMS); "Diploma in Anaesthesiology (D.A.)" stays a college diploma.
 */
export function vacancyBranch(name: string): { label: string; type: VacancyType } {
  const n = name.replace(/\s+/g, " ").trim();
  const caps = (x: string) => (x === x.toUpperCase() ? title(x) : x);
  const nb = n.match(/^\(NBEMS(-DIPLOMA)?\)\s*(.+)$/i);
  if (nb) {
    const rest = title(nb[2]).replace(/\(Direct 6 Years Course\)/i, "(direct 6-year)");
    return nb[1] ? { label: `Diploma ${rest} (NBEMS)`, type: "nbems" } : { label: `DNB ${rest}`, type: "nbems" };
  }
  const md = n.match(/^M\.\s?([DS])\.\s*(.+)$/i);
  if (md) return { label: `M${md[1].toUpperCase()} ${caps(md[2]).replace(/\s*\/\s*/g, "/").replace(/^\((.*)\)$/, "$1")}`, type: "mdms" };
  if (/^m\.?ch/i.test(n)) return { label: n.replace(/^M\.Ch\.\s*\((.*)\)$/i, "MCh $1"), type: "mdms" };
  return { label: caps(n), type: "diploma" };
}

export interface VacancyFigures {
  on: string;
  clear: number;
  virtual: number;
  colleges: number;
  clinical: number;
  aiq: number;
  paid: number;
  dnb: number;
  /** "MD Anaesthesiology (837), MS General Surgery (664), …" */
  top: string;
}

const fmtOn = (iso: string) => {
  const d = new Date(`${iso}T00:00:00+05:30`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
};

export function vacancyFigures(d: Data = ROUND_VACANCY): VacancyFigures {
  const n = (v: number) => v.toLocaleString("en-IN");
  const rows = d.clear.branches.map((b) => ({ ...b, ...vacancyBranch(b.name) }));
  return {
    on: fmtOn(d.on),
    clear: d.clear.total,
    virtual: d.virtual?.total ?? 0,
    colleges: d.clear.colleges,
    clinical: rows.filter((b) => b.type === "mdms" && branchKind(b.label) === "clinical").reduce((s, b) => s + b.seats, 0),
    aiq: d.clear.quotas["All India"] ?? 0,
    paid: d.clear.quotas["Self-Financed Merit Seat"] ?? 0,
    dnb: d.clear.quotas["DNB Quota"] ?? 0,
    top: rows
      .slice(0, 5)
      .map((b) => `${b.label} (${n(b.seats)})`)
      .join(", "),
  };
}

export interface VacancyCopy {
  tile_clear: string;
  tile_virtual: string;
  tile_clinical: string;
  tile_colleges: string;
  branch_title: string;
  quota_title: string;
  state_title: string;
  cat_title: string;
  note: string;
}

export default function RoundVacancy({ copy, labels, placement }: { copy: VacancyCopy; labels: ToolLabels; placement: string }) {
  const d = ROUND_VACANCY;
  const f = vacancyFigures(d);
  const n = (v: number) => v.toLocaleString("en-IN");
  const virtualBy = d.virtual?.branches ?? {};
  const rows = d.clear.branches.map((b) => {
    const v = vacancyBranch(b.name);
    const q = b.quotas;
    return {
      code: b.code,
      ...v,
      kind: branchKind(v.label),
      seats: b.seats,
      aiq: q["All India"] ?? 0,
      paid: (q["Self-Financed Merit Seat"] ?? 0) + (q["Non-Resident Indian"] ?? 0),
      virtual: virtualBy[b.code] ?? 0,
    };
  });
  const mini = (heading: string, head: string, list: [string, number][]) => (
    <div className="mb-5 break-inside-avoid overflow-hidden rounded-2xl border border-border bg-card">
      <table className="w-full text-left text-sm">
        <caption className="px-4 pt-3 text-left text-[13.5px] font-semibold text-foreground">{heading}</caption>
        <thead className="border-b border-border text-[11.5px] uppercase tracking-wide text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-2 font-semibold">{head}</th>
            <th scope="col" className="px-4 py-2 text-right font-semibold">Clear vacancies</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {list.map(([label, v]) => (
            <tr key={label}>
              <th scope="row" className="px-4 py-2 font-medium text-foreground">{label}</th>
              <td className="tnum px-4 py-2 text-right">{n(v)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  return (
    <>
      <InsightCards
        className="mt-5"
        items={[
          { icon: "spark", label: copy.tile_clear, value: n(f.clear), note: `MCC, ${f.on}` },
          { icon: "compare", label: copy.tile_virtual, value: n(f.virtual), note: "open only if a holder upgrades or leaves" },
          { icon: "up", label: copy.tile_clinical, value: n(f.clinical), note: `of ${n(f.clear)} clear` },
          { icon: "college", label: copy.tile_colleges, value: n(f.colleges), note: "MD/MS colleges and DNB hospitals" },
        ]}
      />
      <h3 className="font-heading mt-8 text-[17px] font-bold text-foreground" id="round3-vacancy-branches">
        {copy.branch_title}
      </h3>
      <DataTools
        id="round3-vacancy-tools"
        className="mt-3"
        targets={["round3-vacancy-table"]}
        total={rows.length}
        placement={placement}
        labels={labels}
        chips={[
          {
            key: "type",
            label: "Course",
            options: [
              { value: "mdms", label: "MD/MS" },
              { value: "nbems", label: "DNB & NBEMS diploma" },
              { value: "diploma", label: "College diploma" },
            ].filter((o) => rows.some((r) => r.type === o.value)),
          },
          {
            key: "kind",
            label: "Kind",
            options: [
              { value: "clinical", label: "Clinical" },
              { value: "para", label: "Para-clinical" },
              { value: "pre", label: "Pre-clinical" },
            ],
          },
        ]}
        sorts={[
          { key: "seats", label: "Most clear vacancies first", dir: "desc" },
          { key: "virtual", label: "Most virtual vacancies first", dir: "desc" },
          { key: "aiq", label: "Most All India Quota first", dir: "desc" },
          { key: "name", label: "Branch, A–Z", text: true },
        ]}
      />
      <div className="mt-3 max-h-[36rem] overflow-auto rounded-2xl border border-border bg-card">
        <table id="round3-vacancy-table" className="w-full min-w-[620px] text-left text-sm">
          <thead className="sticky top-0 border-b border-border bg-surface-1 text-[11.5px] uppercase tracking-wide text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">Branch</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">Clear</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">All India Quota</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">Deemed paid &amp; NRI</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">Virtual</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => (
              <tr
                key={r.code}
                data-row=""
                data-f-type={r.type}
                data-f-kind={r.kind}
                data-q={branchAliases(r.label)}
                data-s-name={r.label.toLowerCase()}
                data-s-seats={r.seats}
                data-s-virtual={r.virtual}
                data-s-aiq={r.aiq}
              >
                <th scope="row" className="px-4 py-2.5 font-medium text-foreground">{r.label}</th>
                <td className="tnum px-4 py-2.5 text-right font-semibold">{n(r.seats)}</td>
                <td className="tnum px-4 py-2.5 text-right">{r.aiq ? n(r.aiq) : "—"}</td>
                <td className="tnum px-4 py-2.5 text-right">{r.paid ? n(r.paid) : "—"}</td>
                <td className="tnum px-4 py-2.5 text-right text-muted-foreground">{r.virtual ? n(r.virtual) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-8 lg:columns-3 lg:gap-5">
        {mini(copy.quota_title, "Seat type", Object.entries(d.clear.quotas).map(([k, v]) => [QUOTA_LABEL[k] ?? k, v]))}
        {mini(copy.cat_title, "Category", Object.entries(d.clear.categories))}
        {mini(copy.state_title, "State", Object.entries(d.clear.states).slice(0, 12))}
      </div>
      <p className="text-[12.5px] leading-relaxed text-muted-foreground">
        {copy.note}{" "}
        <a href={d.clear_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary-strong hover:underline dark:text-primary">
          MCC's clear vacancy list →
        </a>{" "}
        {d.virtual_url && (
          <a href={d.virtual_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary-strong hover:underline dark:text-primary">
            Virtual vacancy list →
          </a>
        )}
      </p>
    </>
  );
}

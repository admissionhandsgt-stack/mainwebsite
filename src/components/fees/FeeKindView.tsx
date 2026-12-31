import type { ReactElement } from "react";
import Link from "@/components/ui/Link";
import { pageCopy, pageHeroImage } from "@/lib/pageCopy";
import { faqLines, filledLines } from "@/lib/hinglishFaq";
import { pageModified } from "@/lib/pageChanged";
import { exactInr } from "@/lib/chance";
import { bandOf, feePath, lakh, sectionOf, solid, yearlyOf, type FeeCollege, type FeeKindSlug, type FeeState } from "@/lib/mbbsFeeTables";
import { nationalFees } from "@/lib/mbbsFeeWords";
import { toolLabels } from "@/lib/dataToolLabels";
import StructuredData, { breadcrumb, faqPage, webPage } from "@/components/seo/StructuredData";
import DataHero from "@/components/hero/DataHero";
import HeroBars from "@/components/hero/HeroBars";
import SectionHead from "@/components/ui/SectionHead";
import DataTools from "@/components/ui/DataTools";
import DataPageEnd from "@/components/lead/DataPageEnd";
import TopCue from "@/components/top/TopCue";
import MbbsFeeTable, { feeKey } from "@/components/fees/MbbsFeeTable";
import FeeByState from "@/components/fees/FeeByState";
import FeeFaq from "@/components/fees/FeeFaq";
import FeeLinks from "@/components/fees/FeeLinks";

/** The pages by kind of seat: government colleges, low-fee private colleges, the management quota and the NRI quota. */
const PREFIX: Record<FeeKindSlug, "govt" | "low" | "mgmt" | "nri"> = {
  "government-colleges": "govt",
  "low-fee-private-colleges": "low",
  "management-quota": "mgmt",
  "nri-quota": "nri",
};
const CRUMB: Record<FeeKindSlug, string> = {
  "government-colleges": "Government colleges",
  "low-fee-private-colleges": "Low-fee private colleges",
  "management-quota": "Management quota",
  "nri-quota": "NRI quota",
};
/** Rows in a national list; a state's page holds all of its own. */
const SHOWN = 60;
const DEEMED = "/mbbs-india/deemed-universities";
const RELATED: Record<FeeKindSlug, { href: string; label: string }[]> = {
  "government-colleges": [{ href: "/top-medical-colleges/government", label: "Top government medical colleges" }, { href: "/neet-ug-cutoff", label: "NEET UG cut off by category" }],
  "low-fee-private-colleges": [{ href: "/top-medical-colleges/private", label: "Top private medical colleges" }, { href: "/bds-india", label: "BDS colleges and fees" }],
  "management-quota": [{ href: "/management-quota", label: "Management quota seats: MD/MS and MBBS" }, { href: DEEMED, label: "Deemed university MBBS fees" }],
  "nri-quota": [{ href: "/nri-quota", label: "NRI quota: who can apply and the papers needed" }, { href: "/nri-quota/fees", label: "NRI quota MD/MS seats and fees" }, { href: DEEMED, label: "Deemed university MBBS fees" }],
};

export default async function FeeKindView({ kind, Source }: { kind: FeeKindSlug; Source: (x: { text: string }) => ReactElement }) {
  const k = PREFIX[kind];
  const path = feePath(kind);
  const N = await nationalFees();
  const { states, pvt, dmd, gov, lowest, updated } = N;
  const byFee = (col: "management" | "nri", list: FeeCollege[]) =>
    list.filter((c) => yearlyOf(c, col)).sort((a, b) => yearlyOf(a, col)! - yearlyOf(b, col)! || a.short.localeCompare(b.short));
  const list = k === "low" ? lowest : k === "mgmt" ? byFee("management", pvt) : k === "nri" ? byFee("nri", [...pvt, ...dmd]) : [];
  const shown = list.slice(0, SHOWN);
  const tokens = { ...N.tokens, shown: shown.length || undefined };
  const [c, raw, image, labels, modified] = await Promise.all([
    pageCopy("page.ug_fees_kind", tokens),
    pageCopy("page.ug_fees_kind"),
    pageHeroImage(`page.ug_fees.${kind}.hero`, "page.ug_fees.hero", "page.nri_fees.hero", "page.ug_state.hero"),
    toolLabels("fees_search"),
    pageModified(path, updated),
  ]);
  const w = c as unknown as Record<string, string>;
  const r = raw as unknown as Record<string, string>;
  const answer = filledLines(r[`${k}_answer`], tokens).join(" ");
  const faqs = faqLines(r[`${k}_faq`], tokens);
  const slugOf = new Map(states.map((s) => [s.state, s.slug]));

  // State by state: the management and the NRI pages, dearest-to-read order is the middle fee, a year's figures first.
  const col = k === "nri" ? "nri" : "management";
  const byState = [...new Set(pvt.map((x) => x.state))]
    .flatMap((state) => { const band = bandOf(pvt.filter((x) => x.state === state), col); return band ? [{ label: state, href: slugOf.has(state) ? feePath(slugOf.get(state)!) : null, band }] : []; })
    .sort((a, b) => Number(a.band.per !== "year") - Number(b.band.per !== "year") || a.band.median - b.band.median);
  const deemedBand = bandOf(dmd, col);
  const bars = k === "govt"
    ? states.filter((s): s is FeeState & { government: NonNullable<FeeState["government"]> } => Boolean(solid(s.government) && s.government.per === "year" && !s.government.slab && s.government.colleges >= 3))
        .map((s) => ({ label: s.state, value: s.government.median, href: feePath(s.slug) }))
    : k === "low"
      ? lowest.slice(0, 7).map((x) => ({ label: x.short, value: yearlyOf(x, "management") ?? yearlyOf(x, "merit")!, href: x.slug ? `/mbbs-india/colleges/${x.slug}` : undefined }))
      : byState.filter((x) => x.band.per === "year" && x.band.colleges >= 3).map((x) => ({ label: x.label, value: x.band.median, href: x.href ?? undefined }));
  const listStates = [...new Set(shown.map((x) => x.state))].sort();

  return (
    <main className="min-h-screen bg-background">
      <StructuredData
        data={[
          breadcrumb([{ name: "Home", path: "/" }, { name: "MBBS in India", path: "/mbbs-india" }, { name: "MBBS fees", path: feePath() }, { name: CRUMB[kind], path }]),
          webPage({ name: `${w[`${k}_title`]} ${w[`${k}_accent`]}`, description: answer, path, dateModified: modified }),
          faqPage(faqs),
        ]}
      />
      <DataHero
        crumbs={[{ label: "Home", href: "/" }, { label: "MBBS in India", href: "/mbbs-india" }, { label: "MBBS fees", href: feePath() }, { label: CRUMB[kind] }]}
        eyebrow={c.eyebrow}
        title={w[`${k}_title`]}
        accent={w[`${k}_accent`]}
        subtitle={answer}
        image={image}
        topic="money"
        cta={{ label: c.cta, href: "/neet-college-predictor?course=mbbs" }}
        telegram="hero_ug_fees_kind"
        source={c.source}
        visual={
          <HeroBars
            title={k === "low" ? "Lowest private fees" : `${CRUMB[kind]}, by state`}
            caption={k === "low" ? "A year, official figures" : "Middle fee a year, lowest states first"}
            rows={[...bars].sort((a, b) => a.value - b.value).slice(0, 7).map((b) => ({ ...b, display: lakh(b.value) }))}
          />
        }
      />

      {k === "govt" && (
        <section className="container-custom py-10 md:py-12" id="states">
          <SectionHead icon="map" title={c.govt_table} intro={c.govt_intro} />
          <GovernmentTable colleges={gov} slugOf={slugOf} caption={c.govt_table} />
          <Source text={c.source} />
          <TopCue slug="government" className="mt-6" />
        </section>
      )}

      {k !== "govt" && k !== "low" && (
        <section className="container-custom py-10 md:py-12" id="states">
          <SectionHead icon="map" title={w[`${k}_states`]} intro={w[`${k}_states_intro`]} />
          <FeeByState
            caption={w[`${k}_states`]}
            rows={[...byState, ...(deemedBand ? [{ label: "Deemed universities, all states", href: DEEMED, band: deemedBand }] : [])]}
          />
        </section>
      )}

      {k !== "govt" && (
        <section className={k === "low" ? "container-custom py-10 md:py-12" : "border-t border-border bg-surface-1 py-10 md:py-12"} id="colleges" data-dt-section="">
          <div className={k === "low" ? "" : "container-custom"}>
            <SectionHead icon="list" title={w[`${k}_table`]} intro={w[`${k}_intro`]} />
            <div className="mt-6">
              <DataTools
                id="fee-tools"
                targets={["fees-list"]}
                total={shown.length}
                placement={`ug_fees_${k}`}
                labels={labels}
                chips={[{ key: "state", label: "State", select: true, options: listStates.map((s) => ({ value: feeKey(s), label: `${s} (${shown.filter((x) => x.state === s).length})` })) }]}
                sorts={[
                  ...(k === "nri" ? [{ key: "nri", label: "NRI fee, highest first", dir: "desc" as const }] : [{ key: "merit", label: "State quota or one fee, lowest first" }]),
                  { key: "seats", label: "MBBS seats, most first", dir: "desc" as const },
                  { key: "name", label: "College name, A–Z", text: true },
                ]}
              />
            </div>
            <MbbsFeeTable
              section={sectionOf("private", shown, null)}
              id="fees-list"
              caption={w[`${k}_table`]}
              showState
              showType={k !== "mgmt"}
              cols={k === "nri" ? ["management", "nri"] : k === "low" ? ["merit", "private", "management"] : ["merit", "private", "management", "nri"]}
            />
          </div>
        </section>
      )}

      {k === "low" && (
        <section className="border-t border-border bg-surface-1 py-10 md:py-12" id="states">
          <div className="container-custom">
            <SectionHead icon="map" title={c.low_states} intro={c.low_states_intro} />
            <LowestByState pvt={pvt} slugOf={slugOf} caption={c.low_states} />
          </div>
        </section>
      )}

      {k !== "govt" && (
        <section className="container-custom pb-4">
          <Source text={c.source} />
          {k === "low" && <TopCue slug="private" className="mt-6" />}
        </section>
      )}

      <DataPageEnd
        telegram={{ placement: `ug_fees_${k}`, round: false, ug: true }}
        playbook={{ kind: "mbbs_fees", placement: `ug_fees_${k}` }}
        lead={{ level: "ug", source: `MBBS fees — ${CRUMB[kind]}`, title: "Which of these seats can your rank reach?", body: "Tell us your rank, state and yearly budget. A counsellor names the seats that fit and what each one costs in full." }}
      />

      <section className="container-custom py-10 md:py-14">
        <FeeFaq title={`${CRUMB[kind]}: common questions`} faqs={faqs} />
        <FeeLinks
          groups={[
            { title: "More on MBBS fees", links: [{ href: feePath(), label: "MBBS fees in India, all kinds of seat" }, ...(Object.keys(CRUMB) as FeeKindSlug[]).filter((x) => x !== kind).map((x) => ({ href: feePath(x), label: `${CRUMB[x]}: MBBS fees` })), ...RELATED[kind]] },
            { title: c.more_title, links: states.map((s) => ({ href: feePath(s.slug), label: s.state })) },
          ]}
        />
      </section>
    </main>
  );
}

const TH = "px-4 py-3 font-semibold";
const HEAD = "border-b border-border bg-surface-1 text-[12px] uppercase tracking-wide text-muted-foreground";
const stateCell = (state: string, slug?: string) => (slug ? <Link href={feePath(slug)} className="text-primary-strong hover:underline dark:text-primary">{state}</Link> : state);

/** Every fee a state's government colleges print, and how many colleges print it. */
function GovernmentTable({ colleges, slugOf, caption }: { colleges: FeeCollege[]; slugOf: Map<string, string>; caption: string }) {
  const by = new Map<string, FeeCollege[]>();
  for (const c of colleges) by.set(c.state, [...(by.get(c.state) ?? []), c]);
  const rows = [...by]
    .map(([state, list]) => {
      const levels = new Map<string, { text: string; approx: string | null; col: string; seat: string; note: string; n: number; v: number }>();
      for (const c of list) for (const l of c.lines) {
        const key = [l.col, l.text, l.note].join("|");
        const x = levels.get(key);
        if (x) x.n++;
        else levels.set(key, { text: l.text, approx: l.approx, col: l.col, seat: l.seat, note: l.note, n: 1, v: l.amount ?? 0 });
      }
      const all = [...levels.values()].sort((a, b) => b.n - a.n || a.v - b.v);
      return { state, of: list.length, n: list.filter((c) => c.lines.length).length, merit: all.filter((l) => l.col === "merit" || l.col === "private"), paid: all.filter((l) => l.col === "management" || l.col === "nri") };
    })
    .filter((x) => x.n)
    .sort((a, b) => a.state.localeCompare(b.state));
  const cell = (xs: (typeof rows)[number]["merit"], paid = false) =>
    xs.length ? (
      <ul className="space-y-1.5">
        {xs.map((l) => (
          <li key={l.text + l.note + l.col}>
            <span className="tnum whitespace-nowrap font-semibold text-foreground">{l.text}</span>{" "}
            <span className="text-[12.5px] text-muted-foreground">
              {[paid ? (l.col === "nri" ? "NRI" : "management") : /^Institutional/i.test(l.seat) ? "ESIC ward seat" : /^All India/i.test(l.seat) ? "All India quota" : null, l.approx, `${l.n} ${l.n === 1 ? "college" : "colleges"}`, /^As printed in the notice$/.test(l.note) ? null : l.note.replace(/^As printed in the notice; /, "")].filter(Boolean).join(" · ")}
            </span>
          </li>
        ))}
      </ul>
    ) : (
      <span className="text-muted-foreground">—</span>
    );
  return (
    <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
      <table className="dt dt-stack w-full min-w-[760px] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className={HEAD}>
          <tr>
            <th scope="col" className={TH}>State</th>
            <th scope="col" className={`${TH} text-right`}>Colleges with a fee</th>
            <th scope="col" className={TH}>Fee on a merit seat</th>
            <th scope="col" className={TH}>Management and NRI seats</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((x) => (
            <tr key={x.state} className="align-top">
              <th scope="row" className="px-4 py-3 font-medium">{stateCell(x.state, slugOf.get(x.state))}
                <span className="tnum block text-[12.5px] font-normal text-muted-foreground sm:hidden">{x.n} of {x.of} colleges with a fee</span>
              </th>
              <td className="tnum px-4 py-3 text-right text-muted-foreground" data-none="">{x.n} of {x.of}</td>
              <td className="px-4 py-3" data-l="Merit seat">{cell(x.merit)}</td>
              <td className="px-4 py-3" data-l="Management and NRI">{cell(x.paid, true)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The lowest yearly fee on a merit seat and on a management seat at a private college, state by state. */
function LowestByState({ pvt, slugOf, caption }: { pvt: FeeCollege[]; slugOf: Map<string, string>; caption: string }) {
  const low = (list: FeeCollege[], col: "merit" | "management") => {
    const xs = list.flatMap((c) => c.lines.filter((l) => l.col === col && l.yearly && !/^(Minority|Institutional)/i.test(l.seat)).map((l) => ({ c, v: l.yearly! })));
    if (!xs.length) return null;
    const v = Math.min(...xs.map((x) => x.v));
    const at = [...new Set(xs.filter((x) => x.v === v).map((x) => x.c))];
    return { v, at };
  };
  const rows = [...new Set(pvt.map((c) => c.state))]
    .map((state) => { const list = pvt.filter((c) => c.state === state); return { state, merit: low(list, "merit"), mgmt: low(list, "management") }; })
    .filter((x) => x.merit || x.mgmt)
    .sort((a, b) => a.state.localeCompare(b.state));
  const cell = (x: ReturnType<typeof low>) =>
    x ? (
      <>
        <span className="tnum font-semibold text-foreground">{exactInr(x.v)}</span>{" "}
        <span className="block text-[12.5px] text-muted-foreground">
          {x.at.length > 2 ? `${x.at.length} colleges` : x.at.map((c, i) => (
            <span key={c.short}>{i > 0 && ", "}{c.slug ? <Link href={`/mbbs-india/colleges/${c.slug}`} className="hover:text-primary hover:underline">{c.short}</Link> : c.short}</span>
          ))}
        </span>
      </>
    ) : (
      <span className="text-muted-foreground">—</span>
    );
  return (
    <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
      <table className="dt dt-stack w-full min-w-[620px] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className={HEAD}>
          <tr>
            <th scope="col" className={TH}>State</th>
            <th scope="col" className={TH}>Lowest, state quota or one fee</th>
            <th scope="col" className={TH}>Lowest, management seat</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((x) => (
            <tr key={x.state} className="align-top">
              <th scope="row" className="px-4 py-3 font-medium">{stateCell(x.state, slugOf.get(x.state))}</th>
              <td className="px-4 py-3" data-l="State quota or one fee">{cell(x.merit)}</td>
              <td className="px-4 py-3" data-l="Management seat">{cell(x.mgmt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

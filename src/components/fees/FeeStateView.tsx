import type { ReactElement } from "react";
import { pageCopy, pageHeroImage } from "@/lib/pageCopy";
import { faqLines, filledLines } from "@/lib/hinglishFaq";
import { pageModified } from "@/lib/pageChanged";
import { counsellingYear, getCounselUgStates, sameState } from "@/lib/counselStates";
import { bandText, feePath, solid, type FeeBand, type FeeStatePage } from "@/lib/mbbsFeeTables";
import { oneFee, stateShort, stateTokens } from "@/lib/mbbsFeeWords";
import { getFeeStates } from "@/lib/pgFeeMatrix";
import { toolLabels } from "@/lib/dataToolLabels";
import StructuredData, { breadcrumb, faqPage, webPage } from "@/components/seo/StructuredData";
import DataHero from "@/components/hero/DataHero";
import HeroFacts from "@/components/hero/HeroFacts";
import SectionHead from "@/components/ui/SectionHead";
import DataTools from "@/components/ui/DataTools";
import DataPageEnd from "@/components/lead/DataPageEnd";
import TopCue from "@/components/top/TopCue";
import MbbsFeeTable, { feeKey } from "@/components/fees/MbbsFeeTable";
import FeeFaq from "@/components/fees/FeeFaq";
import FeeWaiting from "@/components/fees/FeeWaiting";
import FeeLinks from "@/components/fees/FeeLinks";

/** One state's MBBS fees: the government, private and deemed tables, what is still to come, and the notices behind them. */
const TYPE = { government: "Government", private: "Private", deemed: "Deemed" } as const;
/** Sources shown before the rest fold away. */
const SOURCES = 6;

/** "₹1,53,571 /yr; management ₹12,00,117 /yr" for a college under its city. */
const cityFee = (k: FeeStatePage["sections"][number]["colleges"][number]) => {
  const first = (col: string) => k.lines.find((l) => l.col === col)?.text;
  const m = first("management");
  return [first("merit") ?? first("private"), m && (k.type === "deemed" ? m : `management ${m}`)].filter(Boolean).join("; ") || k.lines[0].text;
};

export default async function FeeStateView({ p, Source }: { p: FeeStatePage; Source: (x: { text: string }) => ReactElement }) {
  const path = feePath(p.slug);
  const tokens = stateTokens(p);
  const [c, raw, image, labels, counsel, pg, modified] = await Promise.all([
    pageCopy("page.ug_fees_state", tokens),
    pageCopy("page.ug_fees_state"),
    pageHeroImage(`page.ug_fees.${p.slug}.hero`, `page.ug_state.${p.slug}.hero`, "page.ug_state.hero"),
    toolLabels("fees_search"),
    getCounselUgStates().then((l) => sameState(l, p.state)).catch(() => undefined),
    getFeeStates().then((l) => l.states.find((s) => s.slug === p.slug)).catch(() => undefined),
    pageModified(path, p.updated),
  ]);
  const answer = filledLines(raw.answer, tokens).join(" ");
  const faqs = faqLines(raw.faq, tokens);
  const extra = filledLines(raw.extra, tokens);
  const pvt = p.sections.find((s) => s.type === "private");
  const one = pvt ? oneFee(pvt.colleges) : false;
  const title = { government: c.govt_title, private: c.private_title, deemed: c.deemed_title };
  const intro = { government: c.govt_intro, private: one ? c.private_intro_one : c.private_intro, deemed: c.deemed_intro };
  const all = p.sections.flatMap((s) => s.colleges);
  const cities = p.cities.length > 1 ? p.cities.filter((x) => x.colleges >= 2 && x.city !== p.state) : [];
  const waitingGovt = p.waiting.some((w) => w.type === "government") && tokens.govt_fee ? c.waiting_govt : null;
  const has = (k: "private" | "management" | "nri") => p.sections.some((s) => s.cols.includes(k));
  // Only a band most of the state's colleges stand behind: Gujarat's four municipal colleges are not "a government college".
  const n = (b: FeeBand) => (b.colleges === b.of ? `${b.of} ${b.of === 1 ? "college" : "colleges"}` : `${b.colleges} of ${b.of} colleges`);
  const facts = (
    [
      ["Government college", p.government],
      [one ? "Private college, one fee" : "Private, state quota", p.merit],
      ["Private, private quota", p.privateSeat],
      ["Private, management", p.management],
      ["Private, NRI", p.nri],
      ["Deemed, paid seat", p.deemed],
    ] as [string, FeeBand | null][]
  ).flatMap(([label, b]) => (solid(b) ? [{ label, value: bandText(b), sub: n(b) }] : []));

  return (
    <main className="min-h-screen bg-background">
      <StructuredData
        data={[
          breadcrumb([
            { name: "Home", path: "/" },
            { name: "MBBS in India", path: "/mbbs-india" },
            { name: "MBBS fees", path: feePath() },
            { name: p.state, path },
          ]),
          webPage({ name: `MBBS fees in ${p.state}, ${p.session}`, description: answer, path, dateModified: modified }),
          faqPage(faqs),
        ]}
      />
      <DataHero
        crumbs={[
          { label: "Home", href: "/" },
          { label: "MBBS in India", href: "/mbbs-india" },
          { label: "MBBS fees", href: feePath() },
          { label: p.state },
        ]}
        eyebrow={c.eyebrow}
        title={c.title}
        accent={c.accent}
        subtitle={answer}
        image={image}
        topic="money"
        cta={{ label: c.cta, href: "/neet-college-predictor?course=mbbs" }}
        telegram="hero_ug_fees_state"
        source={c.source}
        visual={
          facts.length ? (
            <HeroFacts title={`${p.state} · fee a year, middle figure`} facts={facts} footnote="One figure a college, then the middle across the colleges. Official figures only." />
          ) : (
            <HeroFacts title={`${p.state} · ${p.session} fees`} facts={all.slice(0, 4).map((k) => ({ label: k.short, value: k.lines[0].text, wide: true }))} />
          )
        }
        insights={[
          { icon: "authority" as const, label: `Official ${p.session} fees`, value: `${p.official} of ${p.colleges}`, note: "MBBS colleges" },
          { icon: "college" as const, label: "MBBS seats", value: p.seats.toLocaleString("en-IN"), note: (["government", "private", "deemed"] as const).filter((t) => p.counts[t]).map((t) => `${p.counts[t]} ${t === "government" ? "govt" : t}`).join(" · ") },
          ...(cities.length && cities[0].city !== p.state ? [{ icon: "people" as const, label: "Most colleges", value: cities[0].city, note: `${cities[0].colleges} with a fee here` }] : []),
        ]}
      />

      {all.length >= 8 && (
        <section className="container-custom pt-8">
          <DataTools
            id="fee-tools"
            targets={p.sections.map((s) => `fees-${s.type}`)}
            total={all.length}
            placement="ug_fees_state"
            labels={labels}
            chips={
              p.cities.length >= 2
                ? [{ key: "city", label: "City", select: true, options: p.cities.map((x) => ({ value: feeKey(x.city), label: `${x.city} (${x.colleges})` })) }]
                : []
            }
            sorts={[
              { key: "merit", label: one ? "Fee, lowest first" : "State quota fee, lowest first" },
              { key: "merit", label: one ? "Fee, highest first" : "State quota fee, highest first", dir: "desc" },
              ...(has("management") ? [{ key: "management", label: "Management fee, lowest first" }] : []),
              ...(has("nri") ? [{ key: "nri", label: "NRI fee, lowest first" }] : []),
              { key: "seats", label: "MBBS seats, most first", dir: "desc" as const },
              { key: "name", label: "College name, A–Z", text: true },
            ]}
          />
          {p.sections.length > 1 && (
            <p className="mt-3 text-[13px] text-muted-foreground">
              Jump to:{" "}
              {p.sections.map((s, i) => (
                <span key={s.type}>
                  {i > 0 && " · "}
                  <a href={`#${s.type}`} className="inline-flex min-h-6 items-center font-semibold text-primary-strong hover:underline dark:text-primary">
                    {title[s.type]}
                  </a>
                </span>
              ))}
            </p>
          )}
        </section>
      )}

      {p.sections.map((s) => (
        <section key={s.type} id={s.type} data-dt-section="" className="container-custom scroll-mt-24 py-8 md:py-10">
          <SectionHead icon={s.type === "government" ? "authority" : "money"} eyebrow={`${s.colleges.length} ${s.colleges.length === 1 ? "college" : "colleges"}`} title={title[s.type]} intro={s.type === "deemed" || s.colleges.length > 2 ? intro[s.type] : undefined} />
          <MbbsFeeTable section={s} id={`fees-${s.type}`} caption={title[s.type]} />
        </section>
      ))}

      {p.waiting.length > 0 && (
        <section className="container-custom pb-8 md:pb-10" id="waiting">
          <SectionHead icon="document" title={c.waiting_title} intro={[c.waiting_intro, waitingGovt].filter(Boolean).join(" ")} />
          <FeeWaiting colleges={p.waiting} caption={c.waiting_title} />
        </section>
      )}

      {extra.length > 0 && (
        <section className="border-t border-border bg-surface-1 py-10 md:py-12">
          <div className="container-custom">
            <SectionHead icon="coins" title={c.extra_title} />
            <ul className="tnum mt-5 max-w-[80ch] space-y-2 text-[15px] leading-relaxed text-foreground">
              {extra.map((l) => <li key={l.slice(0, 40)}>{l}</li>)}
            </ul>
            <p className="mt-3 max-w-[80ch] text-[14px] leading-relaxed text-muted-foreground">{c.extra_note}</p>
          </div>
        </section>
      )}

      {cities.length > 0 && (
        <section className="container-custom py-10 md:py-12" id="cities">
          <SectionHead icon="map" title={c.cities_title} />
          <div className="mt-6 gap-4 md:columns-2 xl:columns-3 [&>div]:break-inside-avoid">
            {cities.map((x) => (
              <div key={x.city} className="mb-4 rounded-2xl border border-border bg-card px-5 py-4">
                <h3 className="font-heading text-base font-bold leading-snug text-foreground">
                  {x.city} <span className="font-normal text-muted-foreground">· {x.colleges}</span>
                </h3>
                <ul className="mt-2 space-y-1.5 text-[14px] leading-snug">
                  {all.filter((k) => k.city === x.city).map((k) => (
                    <li key={k.slug ?? k.short}>
                      {k.slug ? <a href={`#c-${k.slug}`} className="text-primary-strong hover:underline dark:text-primary">{k.short}</a> : k.short}{" "}
                      <span className="tnum text-muted-foreground">· {TYPE[k.type]}, {cityFee(k)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {p.sources.length > 0 && (
        <section className="container-custom py-8 md:py-10" id="sources">
          <SectionHead icon="document" title={c.sources_title} />
          <SourceList items={p.sources.slice(0, SOURCES)} />
          {p.sources.length > SOURCES && (
            <details className="mt-2">
              <summary className="inline-flex min-h-9 cursor-pointer items-center text-[14px] font-semibold text-primary-strong dark:text-primary">
                {p.sources.length - SOURCES} more notices
              </summary>
              <SourceList items={p.sources.slice(SOURCES)} />
            </details>
          )}
          <Source text={c.source} />
          <TopCue slug={p.slug} className="mt-6" />
        </section>
      )}

      <DataPageEnd
        telegram={{ placement: "ug_fees_state", round: false, ug: true }}
        playbook={{ kind: "mbbs_fees", name: p.state, placement: "ug_fees_state" }}
        lead={{ level: "ug", source: `MBBS fees — ${p.state}`, title: `Which ${stateShort(p.state)} colleges fit your rank and budget?`, body: "Tell us your rank and what the family can spend in a year. A counsellor names the seats that fit both, and what each one costs in full." }}
      />

      <section className="container-custom py-10 md:py-14">
        <FeeFaq title={c.faq_title} faqs={faqs} />
        <FeeLinks
          groups={[
            {
              title: `More on ${p.state}`,
              links: [
                { href: `/mbbs-india/${p.slug}`, label: `MBBS colleges and seats in ${p.state}` },
                ...(counsel ? [{ href: `/counselling/mbbs/${counsel.slug}`, label: `${counsel.name} MBBS counselling ${counsellingYear()}` }] : []),
                ...(pg ? [{ href: `/md-ms-india/fees/${pg.slug}`, label: `MD/MS fees in ${p.state}` }] : []),
                ...(solid(p.deemed) || p.counts.deemed ? [{ href: "/mbbs-india/deemed-universities", label: "Deemed university MBBS fees" }] : []),
                { href: feePath("low-fee-private-colleges"), label: "Low-fee private MBBS colleges in India" },
                { href: feePath("government-colleges"), label: "Government college fees in every state" },
                ...(p.management ? [{ href: feePath("management-quota"), label: "Management quota MBBS fees" }] : []),
                ...(p.nri ? [{ href: feePath("nri-quota"), label: "NRI quota MBBS fees" }] : []),
              ],
            },
            { title: c.others_title, links: p.others.map((s) => ({ href: feePath(s.slug), label: s.state })) },
          ]}
        />
      </section>
    </main>
  );
}

function SourceList({ items }: { items: FeeStatePage["sources"] }) {
  return (
    <ul className="mt-4 space-y-2 text-[14px] leading-relaxed text-muted-foreground">
      {items.map((s) => (
        <li key={s.title + s.url}>
          {s.url ? (
            <a href={s.url} target="_blank" rel="noopener nofollow" className="text-foreground underline decoration-border underline-offset-2 hover:text-primary">{s.title || new URL(s.url).hostname}</a>
          ) : (
            <span className="text-foreground">{s.title}</span>
          )}{" "}
          · {s.colleges} {s.colleges === 1 ? "college" : "colleges"}
        </li>
      ))}
    </ul>
  );
}

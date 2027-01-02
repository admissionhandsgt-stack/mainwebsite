import CiteThis from "@/components/seo/CiteThis";
import PageDatasets from "@/components/seo/PageDatasets";
import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import DataHero from "@/components/hero/DataHero";
import HeroBars from "@/components/hero/HeroBars";
import SectionHead from "@/components/ui/SectionHead";
import { pageCopy, pageHeroImage } from "@/lib/pageCopy";
import { getUgAiqCuts, type YearCuts } from "@/lib/cutoffHubQueries";
import { getMbbsStates, resolveMetadata } from "@/lib/content";
import CategoryCutTable from "@/components/cutoffs/CategoryCutTable";
import StructuredData, { breadcrumb, faqPage, webPage } from "@/components/seo/StructuredData";
import LeadCapture from "@/components/lead/LeadCapture";
import TelegramJoin from "@/components/engage/TelegramJoin";
import { StateRankTable } from "@/components/cutoffs/UgCutTables";
import { fitDescription, fitTitle } from "@/lib/seoTitle";
import { faqLines } from "@/lib/hinglishFaq";
import { stateShort } from "@/lib/mbbsFeeWords";
import { catOf, getUgStateCuts, govBlock, hasCutPage, ugCutPath } from "@/lib/ugStateCuts";
import { genLast, hubTokens, tightFirst } from "@/lib/ugCutWords";

/**
 * "NEET cutoff for MBBS", "MBBS cutoff for government college", "NEET cutoff
 * for OBC" — the most-typed admission searches, answered from the All India
 * Quota's own closing ranks. Ranges per category, both ends named; the seat
 * rows stay on each college's page behind the gate. See lib/cutoffHubQueries.ts.
 *
 * 2027-01-02: "state wise neet cut off 2026", "which state has lowest cut off for mbbs" — one table of the states' own
 * quota (lib/ugStateCuts.ts), each row opening its state's page, and one of the All India Quota state by state.
 */

const PATH = "/neet-ug-cutoff";
const n = (v: number | null | undefined) => (v == null ? "—" : v.toLocaleString("en-IN"));

/** The newest year whose counselling ran to round 3 — a year still in progress is shown apart. */
const complete = (years: YearCuts[]) => years.find((y) => y.rounds.includes("R3")) ?? years[0];
const open = (y: YearCuts | undefined) => y?.categories.find((c) => c.category === "UR") ?? y?.categories[0];

export async function generateMetadata(): Promise<Metadata> {
  const [years, cuts] = await Promise.all([getUgAiqCuts("MBBS"), getUgStateCuts()]);
  const mbbs = complete(years);
  // The year in progress leads the title once it has rounds: people search the
  // current year, and the page already carries its round 1 and 2.
  const later = years.find((y) => mbbs && y.year > mbbs.year);
  const span = later ? `${later.year} & ${mbbs?.year}` : `${mbbs?.year ?? ""}`;
  const named = ["bihar", "uttar-pradesh", "maharashtra"].flatMap((slug) => {
    const s = cuts.find((x) => x.slug === slug && hasCutPage(x));
    return s ? [`${stateShort(s.name)} ${n(genLast(s))}`] : [];
  });
  return resolveMetadata(PATH, {
    title: fitTitle(
      ...(named.length ? [`NEET UG Cut Off ${span}: State Wise & Category Wise (MBBS, BDS)`, `NEET UG Cut Off ${span}: State Wise & Category Wise`] : []),
      `NEET UG Cut Off ${span}: MBBS & BDS Closing Rank by Category`,
    ),
    description: fitDescription(
      ...(named.length >= 2 ? [`State wise NEET ${mbbs?.year ?? ""} cut off for MBBS government colleges: last General rank ${named.join(", ")}. Also OBC, SC, ST, EWS, AIQ and BDS.`] : []),
      `NEET UG ${mbbs?.year ?? ""} cut off for MBBS and BDS by category: the round 1 close and the last rank admitted in the All India Quota.`,
    ),
    keywords:
      "state wise neet cut off 2026, NEET UG cutoff, NEET cutoff for MBBS, MBBS cutoff for government college, NEET cutoff for OBC, NEET cutoff for SC, BDS cutoff, AIQ cutoff, NEET closing rank",
  });
}

function YearBlock({ title, y, note }: { title: string; y: YearCuts; note?: string }) {
  return (
    <div className="mt-6">
      <h3 className="text-lg font-semibold text-foreground">{title}</h3>
      {note && <p className="mt-1 text-sm text-muted-foreground">{note}</p>}
      <div className="mt-3">
        <CategoryCutTable cuts={y.categories} />
      </div>
    </div>
  );
}

export default async function NeetUgCutoffPage() {
  const [mbbsYears, bdsYears, states, cuts] = await Promise.all([getUgAiqCuts("MBBS"), getUgAiqCuts("BDS"), getMbbsStates(), getUgStateCuts()]);
  const mbbs = complete(mbbsYears);
  const bds = complete(bdsYears);
  const mbbsLater = mbbsYears.find((y) => mbbs && y.year > mbbs.year);
  const ur = open(mbbs);
  const bdsUr = open(bds);
  const obc = mbbs?.categories.find((c) => c.category === "OBC");
  const sc = mbbs?.categories.find((c) => c.category === "SC");
  // Words from Admin → Content → Text & numbers ("Page: NEET UG cutoff"); photo from Admin → Media.
  const tokens = { ...hubTokens(cuts), year: cuts.find(hasCutPage)?.year ?? mbbs?.year };
  const [copy, heroImage, w, raw] = await Promise.all([
    pageCopy("page.neet_ug_cutoff.hero", { year: mbbs?.year ?? "" }),
    pageHeroImage("page.neet_ug_cutoff.hero"),
    pageCopy("page.neet_ug_cutoff.states", tokens),
    pageCopy("page.neet_ug_cutoff.states"),
  ]);
  const own = tightFirst(cuts).map((s) => ({ key: s.slug, href: ugCutPath(s.slug), name: s.name, categories: govBlock(s)!.categories, colleges: govBlock(s)!.colleges }));
  const aiqStates = cuts
    .filter((s) => catOf(s.aiq, "General"))
    .map((s) => ({ key: s.slug, href: hasCutPage(s) ? `${ugCutPath(s.slug)}#all-india-quota` : `/mbbs-india/${s.slug}`, name: s.name, categories: s.aiq, colleges: s.aiqColleges }));

  const faqs = [
    ...faqLines(raw.faq, tokens),
    ...(ur && mbbs
      ? [
          {
            question: `What was the NEET UG ${mbbs.year} cutoff for MBBS in a government college (general category)?`,
            answer: `In the All India Quota, the most sought-after general-category MBBS seat closed at AIR ${n(ur.bestR1)} in round 1, and the last general-category seat was taken at AIR ${n(ur.widest)} across all rounds. Each college closed somewhere in between — sign in to see your own chance at each.`,
          },
        ]
      : []),
    ...(obc && sc && mbbs
      ? [
          {
            question: `What was the NEET ${mbbs.year} MBBS cutoff for OBC and SC?`,
            answer: `All India Quota MBBS: OBC seats were taken up to AIR ${n(obc.widest)} and SC seats up to AIR ${n(sc.widest)}, across all rounds of ${mbbs.year}.`,
          },
        ]
      : []),
    ...(bdsUr && bds
      ? [
          {
            question: `What NEET rank is needed for BDS?`,
            answer: `In ${bds.year}, All India Quota BDS seats for the general category closed between AIR ${n(bdsUr.bestR1)} (round 1, the tightest) and AIR ${n(bdsUr.widest)} (the last admitted). State quota seats close on each state's own merit list.`,
          },
        ]
      : []),
    {
      question: "Is the NEET qualifying cutoff the same as the admission cutoff?",
      answer:
        "No. The qualifying cutoff is a percentile — 50th for general, 40th for OBC, SC and ST, 45th for general PwD — that only makes you eligible for counselling. The admission cutoff is the rank at which seats actually ran out, which is what the tables on this page show.",
    },
  ];

  return (
    <main className="min-h-screen bg-background">
      <PageDatasets path="/neet-ug-cutoff" />
      <StructuredData
        data={[
          breadcrumb([
            { name: "Home", path: "/" },
            { name: "NEET UG cutoff", path: PATH },
          ]),
          webPage({ name: `NEET UG cutoff ${mbbs?.year ?? ""}`, description: "All India Quota closing ranks by category for MBBS and BDS.", path: PATH }),
          faqPage(faqs),
        ]}
      />

      <DataHero
        crumbs={[{ label: "Home", href: "/" }, { label: "NEET UG cutoff" }]}
        eyebrow={copy.eyebrow}
        title={copy.title}
        accent={copy.accent}
        subtitle={copy.subtitle}
        stats={
          ur
            ? [
                { label: "MBBS, general", value: `AIR ${n(ur.widest)}`, note: `last admitted, ${mbbs?.year}` },
                { label: "MBBS colleges", value: n(ur.colleges), note: "All India Quota" },
                ...(bdsUr ? [{ label: "BDS, general", value: `AIR ${n(bdsUr.widest)}`, note: `last admitted, ${bds?.year}` }] : []),
              ]
            : []
        }
        cta={{ label: copy.cta, href: "/neet-college-predictor?course=mbbs" }}
        telegram="hero_neet_ug_cutoff"
        source={copy.source}
        image={heroImage}
        topic="chart"
        visual={
          mbbs && mbbs.categories.length > 0 ? (
            <HeroBars
              title={copy.visual_title}
              caption="MBBS, All India Quota, last rank admitted in any round"
              rows={[...mbbs.categories]
                .filter((c) => c.widest != null)
                .sort((a, b) => (a.widest ?? 0) - (b.widest ?? 0))
                .slice(0, 7)
                .map((c) => ({
                  label: c.category,
                  value: c.widest ?? 0,
                  display: `AIR ${n(c.widest)}`,
                  note: `${n(c.colleges)} colleges · round 1 from AIR ${n(c.bestR1)}`,
                }))}
              footnote="A range over every college in the All India Quota. BDS and each state are below."
            />
          ) : undefined
        }
      />

      {own.length > 0 && (
        <section id="state-wise" className="container-custom scroll-mt-24 pt-10 md:pt-14">
          <SectionHead icon="map" eyebrow={w.own_eyebrow} title={w.own_title} intro={w.own_intro} />
          <StateRankTable rows={own} caption={w.own_title} unit="Colleges" />
          <p className="mt-3 max-w-[90ch] text-[13px] leading-relaxed text-muted-foreground">{w.own_note}</p>
        </section>
      )}

      <section className="container-custom py-10 md:py-14">
        <SectionHead
          icon="college"
          eyebrow="MBBS · All India Quota"
          title="MBBS cutoff — All India Quota"
          intro="The All India Quota is 15% of the seats in every state government medical college, filled by MCC on All India Rank and open to candidates from any state. Ranks below are AIR."
        />
        {mbbs && <YearBlock title={`${mbbs.year}, all rounds`} y={mbbs} />}
        {mbbsLater && (
          <YearBlock
            title={`${mbbsLater.year}, rounds published so far (${mbbsLater.rounds.join(", ")})`}
            y={mbbsLater}
            note={`Counselling for ${mbbsLater.year} is still running and these are the rounds released so far — later rounds usually reach further.`}
          />
        )}
        {aiqStates.length > 0 && (
          <div id="aiq-state-wise" className="mt-10 scroll-mt-24">
            <h3 className="text-lg font-semibold text-foreground">{w.aiq_title}</h3>
            <p className="mt-1 max-w-[80ch] text-sm text-muted-foreground">{w.aiq_intro}</p>
            <StateRankTable rows={aiqStates} caption={w.aiq_title} unit="Colleges" />
          </div>
        )}
      </section>

      {bds && (
        <section className="border-t border-border bg-surface-1 py-10 md:py-14">
          <div className="container-custom">
            <SectionHead icon="course" eyebrow="BDS · All India Quota" title="BDS cutoff — All India Quota" />
            <p className="mt-2 max-w-[70ch] text-muted-foreground">
              Government dental colleges&apos; All India Quota seats, same counselling, same rank list.{" "}
              <Link href="/bds-india" className="font-semibold text-primary-strong hover:underline">Every BDS college, by state →</Link>
            </p>
            <YearBlock title={`${bds.year}, all rounds`} y={bds} />
          </div>
        </section>
      )}

      <section className="container-custom py-10 md:py-14">
        <SectionHead icon="map" eyebrow="85% state quota" title={w.all_title} />
        <p className="mt-2 max-w-[70ch] text-muted-foreground">{w.all_intro}</p>
        <ul className="mt-5 flex flex-wrap gap-2">
          {states.map((s) => (
            <li key={s.slug}>
              <Link
                href={`/mbbs-india/${s.slug}`}
                className="inline-flex min-h-10 items-center rounded-full border border-border px-4 text-sm text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                {s.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="container-custom pb-10">
        <CiteThis title={`NEET UG cutoff ${mbbs?.year ?? ""} — MBBS and BDS by category`} path="/neet-ug-cutoff" source={"MCC's All India Quota results"} />
      </section>

      <TelegramJoin placement="neet_ug_cutoff" />

      <LeadCapture
        level="ug"
        source="NEET UG cutoff page"
        title="Know your rank? Get a choice list built on these numbers"
        body="A counsellor orders your MBBS and BDS choices against the published closing ranks — AIQ and your state — and stays with you through every round."
      />

      <section className="border-t border-border bg-surface-1 py-10 md:py-14">
        <div className="container-custom">
          <SectionHead icon="help" eyebrow="FAQ" title="NEET UG cutoff: common questions" />
          <div className="mt-6 space-y-3">
            {faqs.map((f) => (
              <details key={f.question} className="rounded-2xl border border-border bg-card p-5">
                <summary className="cursor-pointer font-semibold text-foreground">{f.question}</summary>
                <p className="mt-3 leading-relaxed text-muted-foreground">{f.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>


    </main>
  );
}

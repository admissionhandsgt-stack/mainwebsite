import type { Metadata } from "next";
import { Info } from "lucide-react";
import { Suspense } from "react";
import { fitDescription, fitTitle } from "@/lib/seoTitle";
import { resolveMetadata } from "@/lib/content";
import { pageCopy, pageHeroImage } from "@/lib/pageCopy";
import { faqLines, filledLines } from "@/lib/hinglishFaq";
import { pageModified } from "@/lib/pageChanged";
import { bandOf, feePath, lakh, sectionOf, yearlyOf } from "@/lib/mbbsFeeTables";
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
import FeeWaiting from "@/components/fees/FeeWaiting";
import FeeFaq from "@/components/fees/FeeFaq";
import FeeLinks from "@/components/fees/FeeLinks";
import { DeemedCollegesListing } from "@/components/lazy/ClientOnly";

/**
 * Deemed universities for MBBS: every deemed college on NMC's register with its official fee (rewritten 2027-01-01).
 * The page used to load its whole list in the browser, so a search engine saw a heading and three slogans, and Search
 * Console held no search it had ever been shown for. It answers "deemed university mbbs fees", "deemed universities for
 * mbbs in india", "lowest fee deemed university mbbs". The photo cards the admin curates (Admin → Colleges → Deemed) follow the
 * table. Figures: lib/mbbsFeeTables.ts. Words: Admin → Content → "Page: deemed universities for MBBS".
 */
const PATH = "/mbbs-india/deemed-universities";

export async function generateMetadata(): Promise<Metadata> {
  const { tokens: t, dmd } = await nationalFees();
  return resolveMetadata(PATH, {
    title: fitTitle(`Deemed University MBBS Fees ${t.session}: ${dmd.length} Colleges, Fees & Seats`, `Deemed University MBBS Fees ${t.session}, College Wise`),
    description: fitDescription(
      `Deemed university MBBS fees ${t.session}: the middle fee is ${t.deemed_fee}, the lowest ${t.deemed_low}. Paid and NRI fees for ${dmd.length} colleges.`,
      `MBBS fees at deemed universities ${t.session}: the middle fee is ${t.deemed_fee} for a paid seat. NRI fees, seats and MCC counselling for ${dmd.length} colleges.`,
    ),
    keywords: "deemed university MBBS fees, deemed universities for MBBS in India, deemed medical colleges fees, deemed university MBBS fees list, lowest fee deemed university for MBBS, deemed university NRI quota fees",
  });
}

export default async function DeemedUniversitiesPage() {
  const { tokens, dmd, updated } = await nationalFees();
  const [c, raw, image, labels, modified] = await Promise.all([
    pageCopy("page.ug_deemed_fees", tokens),
    pageCopy("page.ug_deemed_fees"),
    pageHeroImage("page.ug_deemed_fees.hero", "deemed_campus_1", "page.deemed_pg.hero"),
    toolLabels("fees_search"),
    pageModified(PATH, updated),
  ]);
  const answer = filledLines(raw.answer, tokens).join(" ");
  const faqs = faqLines(raw.faq, tokens);
  const paid = (x: (typeof dmd)[number]) => yearlyOf(x, "management") ?? yearlyOf(x, "merit") ?? Infinity;
  const withFee = dmd.filter((x) => x.lines.length).sort((a, b) => paid(a) - paid(b) || a.short.localeCompare(b.short));
  const waiting = dmd.filter((x) => !x.lines.length).sort((a, b) => a.state.localeCompare(b.state) || a.short.localeCompare(b.short));
  const states = [...new Set(withFee.map((x) => x.state))].sort();
  const byState = states
    .flatMap((state) => { const band = bandOf(dmd.filter((x) => x.state === state), "management"); return band ? [{ label: state, href: null as string | null, band }] : []; })
    .sort((a, b) => a.band.median - b.band.median);
  const seats = dmd.reduce((a, x) => a + (x.seats ?? 0), 0);

  return (
    <main className="min-h-screen bg-background">
      <StructuredData
        data={[
          breadcrumb([{ name: "Home", path: "/" }, { name: "MBBS in India", path: "/mbbs-india" }, { name: "Deemed universities", path: PATH }]),
          webPage({ name: `Deemed university MBBS fees, ${tokens.session}`, description: answer, path: PATH, dateModified: modified }),
          faqPage(faqs),
        ]}
      />
      <DataHero
        crumbs={[{ label: "Home", href: "/" }, { label: "MBBS in India", href: "/mbbs-india" }, { label: "Deemed universities" }]}
        eyebrow={c.eyebrow}
        title={c.title}
        accent={c.accent}
        subtitle={answer}
        image={image}
        topic="money"
        cta={{ label: c.cta, href: "/neet-college-predictor?course=mbbs" }}
        telegram="hero_deemed_ug"
        source={c.source}
        visual={
          <HeroBars
            title="Lowest paid-seat fees"
            caption="A year, official figures"
            rows={withFee.filter((x) => Number.isFinite(paid(x))).slice(0, 6).map((x) => ({ label: x.short, value: paid(x), display: lakh(paid(x)), href: x.slug ? `/mbbs-india/colleges/${x.slug}` : undefined }))}
          />
        }
        insights={[
          { icon: "college", label: "Deemed medical colleges", value: String(dmd.length), note: "on NMC's register" },
          { icon: "people", label: "MBBS seats", value: seats.toLocaleString("en-IN"), note: "approved by NMC" },
          { icon: "authority", label: "Counselling", value: "MCC", note: "All India Rank, any state" },
        ]}
      />

      <section className="container-custom py-10 md:py-12" id="fees" data-dt-section="">
        <SectionHead icon="money" title={c.table_title} intro={c.table_intro} />
        <div className="mt-6">
          <DataTools
            id="fee-tools"
            targets={["fees-deemed"]}
            total={withFee.length}
            placement="ug_fees_deemed"
            labels={labels}
            chips={[{ key: "state", label: "State", select: true, options: states.map((s) => ({ value: feeKey(s), label: `${s} (${withFee.filter((x) => x.state === s).length})` })) }]}
            sorts={[
              { key: "management", label: "Paid seat, highest first", dir: "desc" },
              { key: "nri", label: "NRI fee, lowest first" },
              { key: "seats", label: "MBBS seats, most first", dir: "desc" },
              { key: "name", label: "College name, A–Z", text: true },
            ]}
          />
        </div>
        <MbbsFeeTable section={sectionOf("deemed", withFee, null)} id="fees-deemed" caption={c.table_title} showState />
      </section>

      {waiting.length > 0 && (
        <section className="container-custom pb-10 md:pb-12" id="waiting">
          <SectionHead icon="document" title={c.waiting_title} intro={c.waiting} />
          <FeeWaiting colleges={waiting} caption={c.waiting_title} showState />
        </section>
      )}

      <section className="container-custom pb-10 md:pb-12">
        <p className="flex gap-3 rounded-2xl border border-border bg-card px-5 py-4 text-[13.5px] leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <span>{c.source}</span>
        </p>
        <TopCue slug="deemed-universities" className="mt-6" />
      </section>

      <section className="border-t border-border bg-surface-1 py-10 md:py-12">
        <div className="container-custom grid gap-10 lg:grid-cols-2 lg:gap-12">
          <div className="min-w-0">
            <SectionHead icon="map" title={c.states_title} />
            <FeeByState rows={byState} caption={c.states_title} />
          </div>
          <div className="min-w-0">
            <SectionHead icon="route" title={c.how_title} />
            <ol className="mt-6 space-y-3">
              {c.how.split("\n").map((x) => x.trim()).filter(Boolean).map((x, i) => (
                <li key={x} className="flex gap-3.5 rounded-2xl border border-border bg-card px-4 py-3.5 text-[14.5px] leading-relaxed text-muted-foreground">
                  <span className="tnum font-heading text-[15px] font-extrabold text-primary-strong">{i + 1}</span>
                  <span>{x}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="py-10 md:py-12" id="deemed-listing">
        <div className="container-custom">
          <SectionHead icon="college" title={c.cards_title} />
        </div>
        <Suspense fallback={null}>
          <DeemedCollegesListing />
        </Suspense>
      </section>

      <DataPageEnd
        telegram={{ placement: "deemed_ug", round: false, ug: true }}
        playbook={{ kind: "mbbs_fees", placement: "deemed_ug" }}
        lead={{ level: "ug", source: "Deemed universities MBBS", title: "Planning a deemed university seat?", body: "Tell us your rank and yearly budget. A counsellor names the deemed universities that fit both and helps you order your MCC choices." }}
      />

      <section className="container-custom py-10 md:py-14">
        <FeeFaq title={c.faq_title} faqs={faqs} />
        <FeeLinks
          groups={[
            {
              title: "More on MBBS",
              links: [
                { href: feePath(), label: "MBBS fees in India, state by state" },
                { href: feePath("low-fee-private-colleges"), label: "Low-fee private MBBS colleges" },
                { href: feePath("management-quota"), label: "Management quota MBBS fees" },
                { href: feePath("nri-quota"), label: "NRI quota MBBS fees" },
                { href: "/mbbs-india", label: "MBBS admission in India" },
                { href: "/neet-ug-process", label: "NEET UG counselling process" },
                { href: "/md-ms-india/deemed-universities", label: "Deemed universities for MD/MS: fees and cut off" },
              ],
            },
          ]}
        />
      </section>
    </main>
  );
}

import PageDatasets from "@/components/seo/PageDatasets";
import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { getPrivatePgFees } from "@/lib/pgFeeQueries";
import { resolveMetadata } from "@/lib/content";
import FeeBandTable, { lakh } from "@/components/cutoffs/FeeBandTable";
import StructuredData, { breadcrumb, faqPage, webPage } from "@/components/seo/StructuredData";
import DataHero from "@/components/hero/DataHero";
import HeroBars from "@/components/hero/HeroBars";
import { pageCopy, pageHeroImage } from "@/lib/pageCopy";

import SectionHead from "@/components/ui/SectionHead";
import DataPageEnd from "@/components/lead/DataPageEnd";
import TopCue from "@/components/top/TopCue";
/** "MD fees in private colleges" — by quota family, nationally and per state. See lib/pgFeeQueries.ts. */

const PATH = "/md-ms-india/private-college-fees";

export async function generateMetadata(): Promise<Metadata> {
  const f = await getPrivatePgFees();
  const mng = f.national.find((b) => b.family === "Management");
  return resolveMetadata(PATH, {
    // "md fees in private medical colleges in india" — the phrase as typed (Search Console, Oct–Nov 2026).
    title: `MD Fees in Private Medical Colleges in India ${f.year ?? ""}: State-wise`,
    description: `MD/MS fees in private medical colleges, state by state, for state quota, management and NRI seats${mng ? ` — management mostly ${lakh(mng.p10)}–${lakh(mng.p90)} a year` : ""}.`,
    keywords:
      "MD fees in private colleges, MS fees in private medical colleges, PG fees private medical college, management quota PG fees, NRI quota PG fees, private medical college fees state wise",
  });
}

export default async function PrivateFeesPage() {
  const f = await getPrivatePgFees();
  const mng = f.national.find((b) => b.family === "Management");
  const sq = f.national.find((b) => b.family === "State / government quota");
  const nri = f.national.find((b) => b.family === "NRI");
  // Words from Admin → Content → Text & numbers ("Page: Private college PG fees"); photo from Admin → Media.
  const [copy, heroImage] = await Promise.all([
    pageCopy("page.private_pg_fees.hero", { year: f.year ?? "" }),
    pageHeroImage("page.private_pg_fees.hero"),
  ]);

  const faqs = [
    ...(mng
      ? [
          {
            question: "What is the MD/MS fee in a private medical college?",
            answer: `It depends on the quota more than the college. For the ${f.year} counselling, management-quota seats in private colleges have a median fee of ${lakh(mng.median)} a year, and most cost between ${lakh(mng.p10)} and ${lakh(mng.p90)}.${sq ? ` State-quota seats in the same colleges are far cheaper: median ${lakh(sq.median)}.` : ""}`,
          },
        ]
      : []),
    ...(nri
      ? [
          {
            question: "What is the NRI quota fee for MD/MS?",
            answer: `NRI-quota PG seats in private colleges have a median fee of ${lakh(nri.median)} a year for the ${f.year} counselling; most fall between ${lakh(nri.p10)} and ${lakh(nri.p90)}.`,
          },
        ]
      : []),
    {
      question: "Why are the ranges not the cheapest and dearest seat?",
      answer:
        "Because the extremes of published fee lists include slips — a ₹1,000 private PG fee, for one — and a headline built on them would mislead. The ranges here cover the middle 80% of seats: 10% cost less and 10% more. Each college's own page lists its fees seat by seat.",
    },
  ];

  return (
    <main className="min-h-screen bg-background">
      <PageDatasets path="/md-ms-india/private-college-fees" />
      <StructuredData
        data={[
          breadcrumb([
            { name: "Home", path: "/" },
            { name: "MD/MS in India", path: "/md-ms-india" },
            { name: "Private college fees", path: PATH },
          ]),
          webPage({ name: "MD/MS fees in private medical colleges", description: "PG fees by quota, state by state.", path: PATH }),
          faqPage(faqs),
        ]}
      />
      <DataHero
        crumbs={[{ label: "Home", href: "/" }, { label: "MD/MS in India", href: "/md-ms-india" }, { label: "Private college fees" }]}
        eyebrow={copy.eyebrow}
        title={copy.title}
        accent={copy.accent}
        subtitle={copy.subtitle}
        stats={[
          ...(sq ? [{ label: "State quota, median", value: lakh(sq.median), note: "a year" }] : []),
          ...(mng ? [{ label: "Management, median", value: lakh(mng.median), note: "a year" }] : []),
          ...(nri ? [{ label: "NRI, median", value: lakh(nri.median), note: "a year" }] : []),
        ]}
        cta={{ label: copy.cta, href: "/neet-college-predictor?course=pg" }}
        telegram="hero_private_pg_fees"
        source={copy.source}
        image={heroImage}
        topic="money"
        visual={
          <HeroBars
            title={copy.visual_title}
            caption="Median published fee a year, by quota"
            rows={f.national
              .filter((b) => b.median != null)
              .map((b) => ({
                label: b.family,
                value: b.median ?? 0,
                display: lakh(b.median),
                note: `${b.colleges} colleges · most ${lakh(b.p10)} – ${lakh(b.p90)}`,
              }))}
            footnote="Most seats: the middle 80% of published fees, the 10th to the 90th percentile."
          />
        }
      />

      <section className="container-custom py-10 md:py-14">
        <SectionHead
          icon="college"
          title={<>All India, private colleges</>}
          intro={<>&quot;Most seats&quot; is the middle 80% of published fees — the 10th to the 90th percentile.</>}
        />
        <div className="mt-5">
          <FeeBandTable bands={f.national} />
        </div>
      </section>

      <section className="border-t border-border bg-surface-1 py-10 md:py-14">
        <div className="container-custom">
          <SectionHead
            icon="map"
            title={<>State by state</>}
          />
          {/* Columns, not a grid: a state's table runs two rows or five, and a grid row is as tall as its
              longer half (2026-10-21). */}
          <div className="mt-6 gap-8 lg:columns-2 [&>div]:mb-8 [&>div]:break-inside-avoid [&>div:last-child]:mb-0">
            {f.states.map((s) => (
              <div key={s.state}>
                <h3 className="text-lg font-semibold text-foreground">
                  {s.state} <span className="tnum text-sm font-normal text-muted-foreground">· {s.colleges} private colleges</span>
                </h3>
                <div className="mt-3">
                  <FeeBandTable bands={s.bands} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-custom pb-2">
        <TopCue slug="private" />
      </section>

      <DataPageEnd
        cite={{ title: `MD/MS fees in private medical colleges ${f.year ?? ""}`, path: "/md-ms-india/private-college-fees", source: "fees published with the PG counselling" }}
        telegram={{ placement: "private_fees", round: false }}
        playbook={{ kind: "fees", name: "private college PG fees", placement: "private_fees" }}
        lead={{
          level: "pg",
          source: "Private PG fees page",
          title: "Fee, rank and budget — in one list",
          body: "A counsellor builds your PG choice list against the fee of each seat, its stipend and your budget for three years — not just the rank.",
        }}
      />

      <section className="container-custom py-10 md:py-14">
        <SectionHead
          icon="help"
          title={<>Common questions</>}
        />
        <div className="mt-6 space-y-3">
          {faqs.map((q) => (
            <details key={q.question} className="rounded-2xl border border-border bg-card p-5">
              <summary className="cursor-pointer font-semibold text-foreground">{q.question}</summary>
              <p className="mt-3 leading-relaxed text-muted-foreground">{q.answer}</p>
            </details>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          Also: <Link href="/md-ms-india/fees" className="font-semibold text-primary-strong hover:underline">PG fees in every state, college by college</Link> ·{" "}
          <Link href="/md-ms-india/deemed-universities" className="font-semibold text-primary-strong hover:underline">deemed university PG fees</Link> ·{" "}
          <Link href="/md-ms-india/stipend" className="font-semibold text-primary-strong hover:underline">stipend by state</Link> ·{" "}
          <Link href="/management-quota" className="font-semibold text-primary-strong hover:underline">management quota ranks</Link>
        </p>
      </section>



    </main>
  );
}

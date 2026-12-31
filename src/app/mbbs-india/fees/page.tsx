import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { fitDescription, fitTitle } from "@/lib/seoTitle";
import { resolveMetadata } from "@/lib/content";
import { pageCopy, pageHeroImage } from "@/lib/pageCopy";
import { faqLines, filledLines } from "@/lib/hinglishFaq";
import { bandText, feePath, lakh, sectionOf, solid, type FeeBand } from "@/lib/mbbsFeeTables";
import { nationalFees } from "@/lib/mbbsFeeWords";
import StructuredData, { breadcrumb, faqPage, webPage } from "@/components/seo/StructuredData";
import DataHero from "@/components/hero/DataHero";
import HeroBars from "@/components/hero/HeroBars";
import SectionHead from "@/components/ui/SectionHead";
import DataPageEnd from "@/components/lead/DataPageEnd";
import MbbsFeeTable from "@/components/fees/MbbsFeeTable";
import FeeFaq from "@/components/fees/FeeFaq";
import FeeLinks from "@/components/fees/FeeLinks";

/**
 * MBBS fees in India (2027-01-01): "mbbs fees in india", "mbbs fees structure 2026", "mbbs total fees in private college",
 * "mbbs ki fees kitni hai". A row a state with the middle fee of each kind of seat, a card for each kind's own page, the ten
 * lowest private fees and what the whole course comes to. The figures and their rules are in lib/mbbsFeeTables.ts; the
 * states' own pages are `[slug]`. Words: Admin → Content → "Page: MBBS fees in India (hub)".
 */
const yr = (v: string | number | undefined) => String(v ?? "—").replace(/ a year$/, "");
export async function generateMetadata(): Promise<Metadata> {
  const { tokens: t, states } = await nationalFees();
  return resolveMetadata(feePath(), {
    title: fitTitle(`MBBS Fees in India ${t.session}: Govt, Private & Deemed, State Wise`, `MBBS Fees in India ${t.session}, State Wise`),
    description: fitDescription(
      `MBBS fees a year in ${t.session}: government ${yr(t.govt_fee)}, private ${yr(t.merit_fee)} on merit and ${yr(t.mgmt_fee)} on management, deemed ${yr(t.deemed_fee)}. ${t.official} colleges, state by state.`,
      `Official ${t.session} MBBS fees at ${t.official} colleges in ${states.length} states: government, private, management, NRI and deemed.`,
    ),
    keywords: "MBBS fees in India, MBBS fees 2026, MBBS fees in private colleges, MBBS fees in government colleges, MBBS total fees, MBBS fee structure, management quota MBBS fees, deemed university MBBS fees, low fees MBBS colleges",
  });
}

const cell = "tnum px-4 py-2.5 text-right";
/** A cell with no figure is left out of the phone layout (`dt-stack`, components.css). */
const none = (b: FeeBand | null) => (!b || !solid(b) ? { "data-none": "" } : {});
function Fee({ b }: { b: FeeBand | null }) {
  if (!b || !solid(b)) return <span className="text-muted-foreground">—</span>;
  return (
    <>
      <span className="font-medium sm:whitespace-nowrap">{bandText(b)}</span>
      <span className="block text-[11.5px] text-muted-foreground">{b.colleges} of {b.of}</span>
    </>
  );
}

export default async function MbbsFeesHub() {
  const { tokens, states, lowest, updated, bands } = await nationalFees();
  const [c, raw, image] = await Promise.all([
    pageCopy("page.ug_fees", tokens),
    pageCopy("page.ug_fees"),
    pageHeroImage("page.ug_fees.hero", "page.nri_fees.hero", "page.ug_state.hero"),
  ]);
  const answer = filledLines(raw.answer, tokens).join(" ");
  const faqs = faqLines(raw.faq, tokens);
  const kinds = filledLines(raw.kinds, tokens).map((l) => l.split("|").map((x) => x.trim())).filter((x) => x.length === 3);
  const bars = states
    .filter((s) => s.merit && solid(s.merit) && s.merit.per === "year" && s.merit.colleges >= 3)
    .sort((a, b) => a.merit!.median - b.merit!.median);
  const low = sectionOf("private", lowest.slice(0, 10), null);

  return (
    <main className="min-h-screen bg-background">
      <StructuredData
        data={[
          breadcrumb([{ name: "Home", path: "/" }, { name: "MBBS in India", path: "/mbbs-india" }, { name: "MBBS fees", path: feePath() }]),
          webPage({ name: `MBBS fees in India, ${tokens.session}`, description: answer, path: feePath(), dateModified: updated ?? undefined }),
          faqPage(faqs),
        ]}
      />
      <DataHero
        crumbs={[{ label: "Home", href: "/" }, { label: "MBBS in India", href: "/mbbs-india" }, { label: "MBBS fees" }]}
        eyebrow={c.eyebrow}
        title={c.title}
        accent={c.accent}
        subtitle={answer}
        image={image}
        topic="money"
        cta={{ label: c.cta, href: "/neet-college-predictor?course=mbbs" }}
        telegram="hero_ug_fees"
        source={c.source}
        visual={
          <HeroBars
            title="Private college, merit seat"
            caption="Middle fee a year, lowest states first"
            rows={bars.slice(0, 7).map((s) => ({ label: s.state, value: s.merit!.median, display: lakh(s.merit!.median), href: feePath(s.slug) }))}
          />
        }
        insights={[
          ...(bands.government ? [{ icon: "authority" as const, label: "Government college", value: lakh(bands.government.median), note: "middle fee a year" }] : []),
          ...(bands.management ? [{ icon: "college" as const, label: "Private, management", value: lakh(bands.management.median), note: `merit seat ${bands.merit ? lakh(bands.merit.median) : "—"}` }] : []),
          ...(bands.deemed ? [{ icon: "spark" as const, label: "Deemed, paid seat", value: lakh(bands.deemed.median), note: `${bands.deemed.colleges} colleges` }] : []),
          ...(bands.nri ? [{ icon: "people" as const, label: "Private, NRI", value: lakh(bands.nri.median), note: "middle fee a year" }] : []),
        ]}
      />

      <section className="container-custom py-10 md:py-14" id="states">
        <SectionHead icon="map" eyebrow="State by state" title={c.states_title} intro={c.states_intro} />
        <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
          <table className="dt dt-stack w-full min-w-[860px] [--stack:3] text-left text-sm">
            <thead className="border-b border-border bg-surface-1 text-[12px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">State</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">MBBS colleges</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Government</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Private, merit seat</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Private, management</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Private, NRI</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Deemed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {states.map((s) => (
                <tr key={s.slug} className="align-top">
                  <th scope="row" className="px-4 py-2.5 font-medium">
                    <Link href={feePath(s.slug)} className="text-primary-strong hover:underline dark:text-primary">MBBS fees in {s.state}</Link>
                    <span className="tnum block text-[12.5px] font-normal text-muted-foreground sm:hidden">{s.colleges} MBBS colleges</span>
                  </th>
                  <td className={`${cell} text-muted-foreground`} data-none="">{s.colleges}</td>
                  <td className={cell} data-l="Government" {...none(s.government)}><Fee b={s.government} /></td>
                  <td className={cell} data-l="Private, merit" {...none(s.merit)}><Fee b={s.merit} /></td>
                  <td className={cell} data-l="Management" {...none(s.management)}><Fee b={s.management} /></td>
                  <td className={cell} data-l="NRI" {...none(s.nri)}><Fee b={s.nri} /></td>
                  <td className={cell} data-l="Deemed" {...none(s.deemed)}><Fee b={s.deemed} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="border-t border-border bg-surface-1 py-10 md:py-14">
        <div className="container-custom">
          <SectionHead icon="money" title={c.kinds_title} />
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {kinds.map(([slug, title, line]) => (
              <li key={slug} className="rounded-2xl border border-border bg-card p-5">
                <Link href={slug === "deemed" ? "/mbbs-india/deemed-universities" : feePath(slug)} className="font-heading text-[16px] font-bold text-primary-strong hover:underline dark:text-primary">
                  {title}
                </Link>
                <p className="tnum mt-1.5 text-[14.5px] leading-relaxed text-muted-foreground">{line}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-custom py-10 md:py-14" id="lowest">
        <SectionHead icon="list" title={c.low_title} intro={c.low_intro} />
        <MbbsFeeTable section={low} id="lowest-fees" caption={c.low_title} showState />
        <p className="mt-4 text-[14.5px]">
          <Link href={feePath("low-fee-private-colleges")} className="font-semibold text-primary-strong hover:underline dark:text-primary">{c.low_link}</Link>
        </p>
      </section>

      <section className="border-t border-border bg-surface-1 py-10 md:py-14">
        <div className="container-custom">
          <SectionHead icon="coins" title={c.extra_title} />
          {filledLines(raw.extra, tokens).map((l) => (
            <p key={l.slice(0, 40)} className="tnum mt-4 max-w-[75ch] leading-relaxed text-muted-foreground">{l}</p>
          ))}
        </div>
      </section>

      <DataPageEnd
        telegram={{ placement: "ug_fees", round: false, ug: true }}
        playbook={{ kind: "mbbs_fees", placement: "ug_fees" }}
        lead={{ level: "ug", source: "MBBS fees in India", title: "Want the full cost for your exact seat?", body: "Tell us your rank, state and budget. A counsellor works out which seats fit and what each one costs, hostel and deposit included." }}
      />

      <section className="container-custom py-10 md:py-14">
        <FeeFaq title={c.faq_title} faqs={faqs} />
        <FeeLinks
          groups={[
            {
              title: "More on MBBS",
              links: [
                { href: "/mbbs-india", label: "MBBS admission in India" },
                { href: "/mbbs-india/colleges", label: "All MBBS colleges" },
                { href: "/neet-ug-cutoff", label: "NEET UG cut off by category" },
                { href: "/neet-ug-process", label: "NEET UG counselling process" },
                { href: "/top-medical-colleges", label: "Top medical colleges in India" },
                { href: "/bds-india", label: "BDS colleges and fees" },
                { href: "/md-ms-india/fees", label: "MD/MS fees by state" },
              ],
            },
          ]}
        />
      </section>
    </main>
  );
}

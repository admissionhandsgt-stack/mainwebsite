import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fitDescription, fitTitle } from "@/lib/seoTitle";
import { resolveMetadata } from "@/lib/content";
import { pageCopy, pageHeroImage } from "@/lib/pageCopy";
import { pageModified } from "@/lib/pageChanged";
import { faqLines, filledLines } from "@/lib/hinglishFaq";
import { getStateAuthority } from "@/lib/stateAuthorities";
import { getCounselUgStates, sameState } from "@/lib/counselStates";
import { getFeeStatesUg, feePath } from "@/lib/mbbsFeeTables";
import { stateShort } from "@/lib/mbbsFeeWords";
import { BAND_FOOTNOTE } from "@/lib/chance";
import { CUT_PAGES_SINCE, catOf, getUgCutState, getUgStateCuts, govBlock, hasCutPage, pvtBlock, ugCutPath } from "@/lib/ugStateCuts";
import { cutTokens, quotaName } from "@/lib/ugCutWords";
import { noPaidNote } from "@/lib/ugQuotaFacts";
import StructuredData, { breadcrumb, faqPage, webPage } from "@/components/seo/StructuredData";
import DataHero from "@/components/hero/DataHero";
import HeroFacts from "@/components/hero/HeroFacts";
import SectionHead from "@/components/ui/SectionHead";
import DataPageEnd from "@/components/lead/DataPageEnd";
import FeeFaq from "@/components/fees/FeeFaq";
import FeeLinks from "@/components/fees/FeeLinks";
import { CollegeBandTable, CutCategoryTable, PaidSeatTable } from "@/components/cutoffs/UgCutTables";

/**
 * NEET cut off for MBBS in one state (2027-01-02): "up neet cut off 2026 for mbbs government college", "neet cut off for
 * mbbs in maharashtra", "… private college", "… obc", "… college wise". Figures: lib/ugStateCuts.ts — a rank only over three
 * or more colleges, a college's own as a band. Words: Admin → Content → "Page: NEET cut off in one state".
 */
type Props = { params: Promise<{ state: string }> };
const n = (v: number | null | undefined) => (v == null ? "—" : v.toLocaleString("en-IN"));

export async function generateStaticParams() {
  return (await getUgStateCuts().catch(() => [])).filter(hasCutPage).map((s) => ({ state: s.slug }));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { state: slug } = await props.params;
  const d = await getUgCutState(slug);
  if (!d) return { title: "Not found", robots: { index: false } };
  const s = d.state;
  const t = cutTokens(s);
  const short = stateShort(s.name);
  const cats = [["General", t.gov_gen], ["EWS", t.gov_ews], ["OBC", t.gov_obc], ["SC", t.gov_sc]].flatMap(([k, v]) => (v ? [`${k} ${v}`] : []));
  const pvt = pvtBlock(s) ? "private colleges, " : "";
  return resolveMetadata(ugCutPath(s.slug), {
    title: fitTitle(
      ...(pvt ? [`${short} NEET Cut Off ${s.year} for MBBS: Govt & Private Colleges`, `${short} NEET Cut Off ${s.year}: Govt & Private MBBS Colleges`] : []),
      `${short} NEET Cut Off ${s.year} for MBBS Government Colleges`,
      `NEET Cut Off ${s.year} for MBBS in ${short}`,
    ),
    description: fitDescription(
      `NEET ${s.year} cut off for MBBS in ${s.name} government colleges: last rank ${cats.join(", ")}. Also ${pvt}All India Quota and college wise.`,
      `NEET ${s.year} cut off for MBBS in ${s.name} government colleges: last rank ${cats.slice(0, 3).join(", ")}. Also ${pvt}AIQ, college wise.`,
      `NEET ${s.year} cut off for MBBS in ${s.name}: government colleges, General ${t.gov_gen}. Category and college wise, in All India Rank.`,
    ),
    keywords: [
      `${short} neet cut off ${s.year}`,
      `neet cut off for mbbs in ${s.name.toLowerCase()}`,
      `${short} neet cut off ${s.year} for mbbs government college`,
      ...(pvt ? [`neet cut off for private medical colleges in ${s.name.toLowerCase()}`] : []),
      `${s.name.toLowerCase()} mbbs cut off category wise`,
      `${short} state quota neet cut off`,
    ].join(", "),
  });
}

export default async function UgCutStatePage(props: Props) {
  const { state: slug } = await props.params;
  const d = await getUgCutState(slug);
  if (!d) notFound();
  const { state: s, others } = d;
  const path = ugCutPath(s.slug);
  const [authority, noPaid] = await Promise.all([getStateAuthority(s.name), noPaidNote(s.name)]);
  const tokens = { ...cutTokens(s), authority: authority?.authority ?? `${s.name}'s medical counselling authority`, no_paid_note: noPaid ?? undefined };
  const [c, raw, image, counsel, feeStates, modified] = await Promise.all([
    pageCopy("page.ug_cut_state", tokens),
    pageCopy("page.ug_cut_state"),
    pageHeroImage(`page.ug_cut.${s.slug}.hero`, `page.ug_state.${s.slug}.hero`, "page.ug_state.hero"),
    getCounselUgStates().then((l) => sameState(l, s.name)).catch(() => undefined),
    getFeeStatesUg().catch((): Awaited<ReturnType<typeof getFeeStatesUg>> => []),
    pageModified(path, s.updated ?? CUT_PAGES_SINCE),
  ]);
  const gov = govBlock(s)!;
  const pvt = pvtBlock(s);
  const faqs = faqLines(raw.faq, tokens);
  // Every other merit quota (Odisha's government-school seats) and the paid quotas that keep category lists (Rajasthan's
  // management seats in government colleges) get a table; the rest of the paid seats are one row each.
  const wide = s.mbbs.filter((b) => b !== gov && b !== pvt && b.categories.filter((x) => x.main).length >= 3);
  const paid = s.mbbs.filter((b) => b.kind !== "merit" && !wide.includes(b));
  const facts = gov.categories.filter((x) => x.main).slice(0, 6).map((x) => ({ label: x.label, value: n(x.last), sub: `${x.colleges} colleges` }));
  const tables = [
    { id: "government", icon: "authority" as const, title: c.gov_title, intro: c.gov_intro, block: gov },
    ...(pvt ? [{ id: "private", icon: "college" as const, title: c.pvt_title, intro: noPaid ?? (s.mbbs.some((b) => b.kind !== "merit") ? c.pvt_intro : c.pvt_intro_plain), block: pvt }] : []),
    ...wide.map((b) => ({
      id: b.key.toLowerCase().replace(/[^a-z]+/g, "-"),
      icon: "list" as const,
      title: `${quotaName(b.quota)}: ${b.owner === "government" ? "government" : "private"} colleges`,
      intro: undefined as string | undefined,
      block: b,
    })),
  ];
  const lists = (["government", "private"] as const).map((owner) => ({ owner, colleges: s.colleges.filter((k) => k.owner === owner) })).filter((x) => x.colleges.length);
  const bds = s.bds.filter((b) => b.kind === "merit");
  const bdsName = (b: (typeof bds)[number]) => `${b.owner === "government" ? "Government" : "Private"} dental colleges, ${quotaName(b.quota).replace(/^S/, "s")}`;

  return (
    <main className="min-h-screen bg-background">
      <StructuredData
        data={[
          breadcrumb([
            { name: "Home", path: "/" },
            { name: "NEET UG cut off", path: ugCutPath() },
            { name: s.name, path },
          ]),
          webPage({ name: `NEET cut off for MBBS in ${s.name}, ${s.year}`, description: filledLines(raw.answer, tokens).join(" "), path, dateModified: modified }),
          faqPage(faqs),
        ]}
      />
      <DataHero
        crumbs={[{ label: "Home", href: "/" }, { label: "NEET UG cut off", href: ugCutPath() }, { label: s.name }]}
        eyebrow={c.eyebrow}
        title={c.title}
        accent={c.accent}
        subtitle={filledLines(raw.answer, tokens).join(" ")}
        image={image}
        topic="chart"
        cta={{ label: c.cta, href: "/neet-college-predictor?course=mbbs" }}
        telegram="hero_ug_cut_state"
        source={filledLines(raw.source, tokens).join(" ")}
        visual={<HeroFacts title={c.visual_title} facts={facts} footnote={c.visual_note} />}
      />

      {tables.map((t, i) => (
        <section key={t.id} id={t.id} className={`container-custom scroll-mt-24 ${i ? "pt-10 md:pt-12" : "pt-10 md:pt-14"}`}>
          <SectionHead icon={t.icon} eyebrow={`${t.block.colleges} colleges · ${s.year}`} title={t.title} intro={t.intro} />
          <CutCategoryTable categories={t.block.categories} caption={t.title} more={c.more_lists} />
        </section>
      ))}
      <p className="container-custom mt-3 max-w-[90ch] text-[13px] leading-relaxed text-muted-foreground">{c.table_note}</p>

      {s.aiq.length > 0 && (
        <section id="all-india-quota" className="container-custom scroll-mt-24 pt-10 md:pt-12">
          <SectionHead icon="map" eyebrow={`MCC · ${s.aiqYear}`} title={c.aiq_title} intro={c.aiq_intro} />
          <CutCategoryTable categories={s.aiq} caption={c.aiq_title} more={c.more_lists} />
        </section>
      )}

      {paid.length > 0 && (
        <section id="management" className="container-custom scroll-mt-24 pt-10 md:pt-12">
          <SectionHead icon="money" eyebrow={`${s.year}`} title={c.paid_title} intro={c.paid_intro} />
          <PaidSeatTable blocks={paid} caption={c.paid_title} />
        </section>
      )}

      {lists.length > 0 && (
        <section id="colleges" className="mt-10 border-y border-border bg-surface-1 py-10 md:mt-14 md:py-14">
          <div className="container-custom">
            <SectionHead icon="college" eyebrow={`${s.colleges.length} colleges`} title={c.college_title} intro={c.college_intro} />
            {lists.map((l) => (
              <div key={l.owner} className="mt-8 first-of-type:mt-6">
                <h3 className="font-heading text-lg font-bold text-foreground">
                  {l.owner === "government" ? "Government" : "Private"} medical colleges in {s.name} <span className="font-normal text-muted-foreground">· {l.colleges.length}</span>
                </h3>
                <CollegeBandTable colleges={l.colleges} caption={`${l.owner === "government" ? "Government" : "Private"} medical colleges in ${s.name}: NEET ${s.year} cut off bands`} />
              </div>
            ))}
            <p className="mt-3 max-w-[90ch] text-[13px] leading-relaxed text-muted-foreground">{BAND_FOOTNOTE}</p>
          </div>
        </section>
      )}

      {bds.length > 0 && (
        <section id="bds" className="container-custom scroll-mt-24 pt-10 md:pt-14">
          <SectionHead icon="course" eyebrow={`BDS · ${s.year}`} title={c.bds_title} intro={c.bds_intro} />
          {bds.map((b) => (
            <div key={b.key} className="mt-6">
              {bds.length > 1 && <h3 className="text-[15px] font-semibold text-foreground">{bdsName(b)}</h3>}
              <CutCategoryTable categories={b.categories} caption={`${c.bds_title}: ${bdsName(b)}`} />
            </div>
          ))}
        </section>
      )}

      <DataPageEnd
        cite={{ title: `NEET ${s.year} cut off for MBBS in ${s.name}, category wise`, path, source: `${authority?.authority ?? `${s.name}'s counselling authority`} and MCC results`, openData: false }}
        telegram={{ placement: "ug_cut_state", round: false, ug: true }}
        playbook={{ kind: "mbbs_state", name: s.name, placement: "ug_cut_state" }}
        lead={{ level: "ug", source: `NEET UG cut off — ${s.name}`, title: c.lead_title, body: c.lead_body }}
      />

      <section className="container-custom py-10 md:py-14">
        <FeeFaq title={c.faq_title} faqs={faqs} />
        <FeeLinks
          groups={[
            {
              title: `More on ${s.name}`,
              links: [
                { href: `/mbbs-india/${s.slug}`, label: `MBBS colleges and seats in ${s.name}` },
                ...(feeStates.some((f) => f.slug === s.slug) ? [{ href: feePath(s.slug), label: `MBBS fees in ${s.name}` }] : []),
                ...(counsel ? [{ href: `/counselling/mbbs/${counsel.slug}`, label: `${counsel.name} MBBS counselling` }] : []),
                { href: ugCutPath(), label: "NEET UG cut off, state wise and category wise" },
                { href: "/bds-india", label: "BDS cut off and colleges" },
                { href: "/neet-college-predictor?course=mbbs", label: "MBBS colleges at your rank" },
              ],
            },
            {
              title: c.others_title,
              links: others.map((o) => ({ href: ugCutPath(o.slug), label: `${stateShort(o.name)}: General ${n(catOf(govBlock(o)?.categories, "General")?.last)}` })),
            },
          ]}
        />
      </section>
    </main>
  );
}

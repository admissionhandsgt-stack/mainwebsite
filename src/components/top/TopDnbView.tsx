import { Fragment } from "react";
import Link from "@/components/ui/Link";
import StructuredData, { breadcrumb, faqPage, webPage } from "@/components/seo/StructuredData";
import DataHero from "@/components/hero/DataHero";
import SectionHead from "@/components/ui/SectionHead";
import DataPageEnd from "@/components/lead/DataPageEnd";
import TopCard from "@/components/top/TopCard";
import TopNotes from "@/components/top/TopNotes";
import TopFaq from "@/components/top/TopFaq";
import TopLinks from "@/components/top/TopLinks";
import { n } from "@/components/top/TopTable";
import { andList, bare } from "@/lib/topWords";
import { faqLines } from "@/lib/hinglishFaq";
import { pageCopy, pageHeroImage } from "@/lib/pageCopy";
import { pageModified } from "@/lib/pageChanged";
import { getTopDnb, getTopIndex, topPath, type TopDnb } from "@/lib/topColleges";

/**
 * "Top DNB hospitals in India" (2026-12-31): NBEMS ranks none, so the order is MCC's own DNB seats in the running
 * counselling, and the page says so. A hospital is never called a college.
 */
const SHOWN = 50;
const href = (h: TopDnb) => `/md-ms-india/colleges/${h.slug}`;
const where = (h: TopDnb) => [h.city && !h.short.includes(h.city) ? h.city : null, h.state !== h.city ? h.state : null].filter(Boolean).join(", ");

export default async function TopDnbView() {
  const [d, ix] = await Promise.all([getTopDnb(), getTopIndex()]);
  const path = topPath("dnb-hospitals");
  const list = d.list.slice(0, SHOWN);
  const first = d.list[0];
  const tokens = {
    year: d.year,
    hospitals: n(d.hospitals),
    seats: n(d.seats),
    shown: n(list.length),
    top: andList(d.list.slice(0, 3).map((h) => `${h.short}${h.city && !h.short.includes(h.city) ? `, ${h.city}` : ""} (${n(h.seats)} seats)`)),
    first: first && `${first.short}${first.city && !first.short.includes(first.city) ? `, ${first.city}` : ""}`,
    first_seats: first && n(first.seats),
    first_branches: first && n(first.branches),
  };
  const [c, raw, shared, image, modified] = await Promise.all([
    pageCopy("page.top_dnb", tokens),
    pageCopy("page.top_dnb"),
    pageCopy("page.top"),
    pageHeroImage("page.top.dnb-hospitals.hero", "page.md_vs_dnb.hero", "page.pg_branches.hero"),
    pageModified(path, "2026-12-31"),
  ]);
  const faqs = faqLines(raw.faq, tokens);
  const by = new Map<string, TopDnb[]>();
  for (const h of d.list) if (h.state) by.set(h.state, [...(by.get(h.state) ?? []), h]);
  const states = [...by].map(([state, l]) => ({ state, l, seats: l.reduce((s, h) => s + h.seats, 0) })).sort((a, b) => b.seats - a.seats);

  return (
    <main className="min-h-screen bg-background">
      <StructuredData
        data={[
          breadcrumb([{ name: "Home", path: "/" }, { name: "Top medical colleges", path: topPath() }, { name: "DNB hospitals", path }]),
          webPage({ name: bare(c.title), description: c.answer, path, dateModified: modified }),
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: c.table_title,
            itemListOrder: "https://schema.org/ItemListOrderAscending",
            numberOfItems: list.length,
            itemListElement: list.map((h, i) => ({ "@type": "ListItem", position: i + 1, name: h.short, url: `https://www.admissionhands.com${href(h)}` })),
          },
          ...(faqs.length ? [faqPage(faqs)] : []),
        ]}
      />
      <DataHero
        crumbs={[{ label: "Home", href: "/" }, { label: "Top medical colleges", href: topPath() }, { label: "DNB hospitals" }]}
        eyebrow={c.eyebrow}
        title={c.title}
        accent={c.accent}
        subtitle={c.answer}
        image={image}
        topic="college"
        cta={{ label: shared.cta, href: "/neet-college-predictor?course=pg" }}
        source={c.source}
        insights={[
          { icon: "college", label: "DNB hospitals", value: n(d.hospitals), note: `in MCC's ${d.year} matrix` },
          { icon: "people", label: "DNB seats", value: n(d.seats), note: "broad specialities" },
        ]}
        visual={<TopCard title={c.card_title} rows={d.list.slice(0, 5).map((h, i) => ({ mark: String(i + 1), name: h.short, sub: `${where(h)} · ${n(h.seats)} seats`, href: href(h) }))} />}
      />

      <section className="container-custom py-10 md:py-14">
        <SectionHead icon="list" eyebrow={`${n(d.hospitals)} hospitals`} title={c.table_title} intro={c.table_intro} />
        <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
          <table className="dt w-full min-w-[560px] text-left text-sm">
            <caption className="sr-only">{c.table_title}</caption>
            <thead className="border-b border-border bg-surface-1 text-[12px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Hospital</th>
                <th scope="col" className="px-4 py-3 font-semibold">State</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">DNB seats</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Branches</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border align-top">
              {list.map((h) => (
                <tr key={h.slug}>
                  <th scope="row" className="px-4 py-2.5 font-medium">
                    <Link href={href(h)} className="text-foreground hover:text-primary hover:underline">{h.short}</Link>
                    {h.city && !h.short.includes(h.city) && <span className="block text-[12px] font-normal text-muted-foreground">{h.city}</span>}
                  </th>
                  <td className="px-4 py-2.5 text-muted-foreground">{h.state || "—"}</td>
                  <td className="tnum px-4 py-2.5 text-right font-semibold">{n(h.seats)}</td>
                  <td className="tnum px-4 py-2.5 text-right">{n(h.branches)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="states" className="scroll-mt-20 border-t border-border bg-surface-1 py-10 md:py-14">
        <div className="container-custom">
          <SectionHead icon="map" title={c.states_title} intro={c.states_intro} />
          <div className="mt-6 gap-x-10 rounded-2xl border border-border bg-card p-4 md:p-6 lg:columns-2">
            {states.map((s) => (
              <div key={s.state} className="break-inside-avoid pb-4">
                <h3 className="font-heading text-[15.5px] font-bold text-foreground">
                  {s.state} <span className="tnum text-[13px] font-normal text-muted-foreground">{n(s.l.length)} {s.l.length === 1 ? "hospital" : "hospitals"} · {n(s.seats)} seats</span>
                </h3>
                <p className="mt-1 text-[14px] leading-[1.9] text-muted-foreground">
                  {s.l.slice(0, 5).map((h, i) => (
                    <Fragment key={h.slug}>
                      {i > 0 && " · "}
                      <Link href={href(h)} className="text-foreground hover:text-primary hover:underline">{h.short}</Link> <span className="tnum">({n(h.seats)})</span>
                    </Fragment>
                  ))}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <TopNotes blocks={[{ icon: "book", title: c.choose_title, lines: c.choose }]} />

      <DataPageEnd
        cite={{ title: bare(c.title), path, source: `MCC's NEET PG ${d.year} seat matrix`, openData: false }}
        telegram={{ placement: "top_dnb" }}
        playbook={{ kind: "college_pg", name: "DNB", placement: "top_dnb" }}
        counsel={{ kind: "cutoff", name: "DNB", placement: "counsel_top_dnb" }}
      />

      <TopFaq title={shared.faq_title} faqs={faqs}>
        <TopLinks
          title="More lists"
          links={[
            { href: topPath(), label: "Top medical colleges in India" },
            { href: topPath("government"), label: "Government" },
            { href: topPath("private"), label: "Private" },
            { href: topPath("deemed-universities"), label: "Deemed" },
            { href: "/md-vs-dnb", label: "MD vs DNB" },
          ]}
        />
        <TopLinks title="Best colleges for each branch" links={ix.branches.map((b) => ({ href: topPath(b.slug), label: b.name }))} />
      </TopFaq>
    </main>
  );
}

import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { fitDescription, fitTitle } from "@/lib/seoTitle";
import { resolveMetadata } from "@/lib/content";
import { pageCopy, pageHeroImage } from "@/lib/pageCopy";
import { faqLines } from "@/lib/hinglishFaq";
import { pageModified } from "@/lib/pageChanged";
import { getNirfRows, getTopHub, getTopUpdated, topPath, typeSlug } from "@/lib/topColleges";
import { bare, say, sayNirf, topSession, topTokens } from "@/lib/topWords";
import { topBand } from "@/lib/topEnd";
import TopCollegesView, { leaderCards, MoreLine } from "@/components/top/TopCollegesView";
import TopCard from "@/components/top/TopCard";
import TopPlaces from "@/components/top/TopPlaces";
import SectionHead from "@/components/ui/SectionHead";
import { n } from "@/components/top/TopTable";

/**
 * "Top medical colleges in India" (2026-12-31): NIRF's own fifty, then the leading government, private and deemed
 * colleges, every branch and every state, each linked to its page. The order's basis is in lib/topColleges.ts.
 * Words: Admin → Content → "Page: top medical colleges in India".
 */
const PATH = topPath();
const TYPE = { government: "Government", private: "Private", deemed: "Deemed" } as const;

export async function generateMetadata(): Promise<Metadata> {
  const [y, { page: p }, nirf] = await Promise.all([topSession(), getTopHub(), getNirfRows()]);
  return resolveMetadata(PATH, {
    title: fitTitle(`Top Medical Colleges in India ${y}: Govt, Private & Deemed`, `Top Medical Colleges in India ${y}`),
    description: fitDescription(
      `NIRF's top ${nirf.rows.length}, then ${n(p.colleges)} colleges: the best government, private and deemed, by branch and by state, with seats, fees and stipend.`,
      `The top government, private and deemed medical colleges in India, by branch and by state, with seats, fees and stipend.`,
    ),
    keywords:
      "top medical colleges in india, best medical colleges in india, top 10 medical colleges in india, top 50 medical colleges in india, best private medical colleges in india, top government medical colleges in india, nirf ranking medical colleges",
  });
}

export default async function TopHubPage() {
  const [hub, nirf, updated] = await Promise.all([getTopHub(), getNirfRows(), getTopUpdated().catch(() => null)]);
  const p = hub.page;
  const tokens = {
    ...topTokens(p, { nirf, national: true }),
    nirf_top: sayNirf(nirf.rows, 3),
    nirf_first: nirf.rows[0]?.short,
    nirf_five: sayNirf(nirf.rows, 5),
    // Each type's NIRF-ranked colleges only: "the best private college" is not answered with a seat count.
    govt_top: say(p.ranked.filter((r) => r.type === "government"), 3, false),
    private_top: say(p.ranked.filter((r) => r.type === "private"), 3, false),
    deemed_top: say(p.ranked.filter((r) => r.type === "deemed"), 3, false),
  };
  const [c, raw, s, image, band, modified] = await Promise.all([
    pageCopy("page.top_hub", tokens),
    pageCopy("page.top_hub"),
    pageCopy("page.top", tokens),
    pageHeroImage("page.top.hero", "page.pg_colleges.hero", "page.ug_state.hero"),
    pageCopy("page.top", { ...tokens, name: "India" }).then((w) => topBand("India", { title: w.band_title, body: w.band_body })),
    pageModified(PATH, updated),
  ]);
  const cards = (items: { slug: string; name: string; note: string; top: (typeof hub.branches)[number]["top"]; more: string }[]) =>
    items.map((x) => ({ id: x.slug, heading: x.name, note: x.note, top: x.top, href: topPath(x.slug), more: x.more }));
  return (
    <TopCollegesView
      path={PATH}
      name={bare(c.title)}
      description={c.answer}
      crumbs={[{ label: "Home", href: "/" }, { label: "Top medical colleges" }]}
      hero={{
        eyebrow: c.eyebrow,
        title: c.title,
        accent: c.accent,
        subtitle: c.answer,
        image,
        topic: "college",
        cta: { label: s.cta, href: "/neet-college-predictor" },
        source: s.source,
        insights: [
          { icon: "authority", label: "Government", value: n(p.counts.government), note: "colleges" },
          { icon: "college", label: "Private", value: n(p.counts.private), note: "colleges" },
          { icon: "spark", label: "Deemed", value: n(p.counts.deemed), note: "universities' colleges" },
          { icon: "people", label: "MBBS seats", value: n(p.mbbsSeats), note: `and ${n(p.mdmsSeats)} MD/MS` },
        ],
        visual: <TopCard title={s.card_title} rows={nirf.rows.slice(0, 5).map((r) => ({ mark: `#${r.rank}`, name: r.short, sub: [r.type ? TYPE[r.type] : null, r.state].filter(Boolean).join(" · "), href: r.href }))} />,
      }}
      groups={p.groups.map((g) => ({
        ...g,
        title: c[`${g.type === "government" ? "govt" : g.type}_title`],
        intro: c.types_intro,
        after: (
          <MoreLine
            text={`${n(g.rows.length)} of ${n(g.colleges)} shown.`}
            links={[{ href: topPath(typeSlug(g.type)), label: { government: "Top government colleges, state by state", private: "Top private colleges, with the lowest fees", deemed: "Every deemed university, with the lowest fees" }[g.type] }]}
          />
        ),
      }))}
      showState
      tableNote={`${s.fee_words} ${s.ini_line}`}
      leaders={leaderCards(p.leaders, s, true)}
      before={
        <section id="nirf" className="container-custom scroll-mt-20 pt-10 md:pt-14">
          <SectionHead icon="authority" eyebrow={`Ministry of Education · ${nirf.year}`} title={c.nirf_title} intro={c.nirf_intro} />
          <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
            <table className="dt w-full min-w-[680px] text-left text-sm">
              <caption className="sr-only">{c.nirf_title}</caption>
              <thead className="border-b border-border bg-surface-1 text-[12px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Rank</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Institution</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Type</th>
                  <th scope="col" className="px-4 py-3 font-semibold">State</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">MBBS seats</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">MD/MS seats</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">NIRF score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border align-top">
                {nirf.rows.map((r) => (
                  <tr key={r.rank}>
                    <td className="tnum px-4 py-2.5 text-right font-bold">{r.rank}</td>
                    <th scope="row" className="px-4 py-2.5 font-medium">
                      {r.href ? (
                        <Link href={r.href} className="text-foreground hover:text-primary hover:underline">{r.short}</Link>
                      ) : (
                        <span className="text-foreground">{r.short}</span>
                      )}
                    </th>
                    <td className="px-4 py-2.5 text-muted-foreground">{r.type ? TYPE[r.type] : "—"}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{r.state ?? "—"}</td>
                    <td className="tnum px-4 py-2.5 text-right">{n(r.mbbs)}</td>
                    <td className="tnum px-4 py-2.5 text-right">{n(r.mdms)}</td>
                    <td className="tnum px-4 py-2.5 text-right text-muted-foreground">{r.score.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[13px] text-muted-foreground">
            <a href={nirf.source} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary-strong hover:underline dark:text-primary">
              NIRF {nirf.year}, Medical: the official list
            </a>
          </p>
        </section>
      }
      extra={
        <section id="branches" className="container-custom scroll-mt-20 pt-10 md:pt-14">
          <SectionHead icon="branch" title={c.branches_title} intro={c.branches_intro} />
          <TopPlaces
            items={cards(hub.branches.map((b) => ({ slug: b.branch.slug, name: b.branch.name, note: `${n(b.branch.colleges)} colleges · ${n(b.branch.seats)} seats`, top: b.top, more: `Best ${b.branch.name} colleges in India` })))}
          />
        </section>
      }
      places={{
        id: "states",
        title: c.states_title,
        intro: c.states_intro,
        icon: "map",
        items: cards(hub.states.map((x) => ({ slug: x.state.slug, name: x.state.state, note: `${n(x.state.colleges)} colleges · ${n(x.seats)} MBBS seats`, top: x.top, more: `Top medical colleges in ${x.state.state}` }))),
      }}
      s={s}
      end={{
        cite: { title: bare(c.title), path: PATH, source: `NIRF ${nirf.year} and NMC's register`, openData: false },
        telegram: { placement: "top_hub", round: false },
        playbook: { kind: "college_ug", name: "MBBS", placement: "top_hub" },
        lead: band,
      }}
      faqs={faqLines(raw.faq, tokens)}
      links={[
        {
          title: "More lists",
          links: [
            { href: topPath("government"), label: "Top government medical colleges" },
            { href: topPath("private"), label: "Top private medical colleges" },
            { href: topPath("deemed-universities"), label: "Top deemed medical universities" },
            { href: topPath("dnb-hospitals"), label: "Top DNB hospitals" },
            { href: "/medical-colleges", label: "Medical colleges by city" },
            { href: "/mbbs-india/new-medical-colleges", label: "New medical colleges" },
          ],
        },
      ]}
      modified={modified}
    />
  );
}

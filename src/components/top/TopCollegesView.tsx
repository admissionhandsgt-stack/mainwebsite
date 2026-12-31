import type { ComponentProps, ReactNode } from "react";
import Link from "@/components/ui/Link";
import StructuredData, { breadcrumb, faqPage, webPage } from "@/components/seo/StructuredData";
import DataHero from "@/components/hero/DataHero";
import SectionHead from "@/components/ui/SectionHead";
import DataPageEnd from "@/components/lead/DataPageEnd";
import TopTable, { lakh, n } from "@/components/top/TopTable";
import TopLeaders from "@/components/top/TopLeaders";
import TopPlaces from "@/components/top/TopPlaces";
import TopNotes from "@/components/top/TopNotes";
import TopFaq from "@/components/top/TopFaq";
import TopLinks from "@/components/top/TopLinks";
import { hrefOf, type TopGroup, type TopLeaders as Leaders, type TopType } from "@/lib/topColleges";
import type { Faq } from "@/lib/hinglishFaq";

/**
 * The body every "top colleges" page shares: the answer and the first five on the first screen, one table a type, the
 * best by one measure, state by state (or branch by branch), how the list is ordered, the counsellor, the questions.
 * The words are the caller's (Admin → Content → "Pages: top colleges …"); the figures are lib/topColleges.ts.
 */
const SITE = "https://www.admissionhands.com";

export interface TopCopy {
  leaders_title: string;
  leaders_intro: string;
  lead_merit: string;
  lead_paid: string;
  lead_stipend: string;
  lead_seats: string;
  lead_ss: string;
  lead_oldest: string;
  fee_note: string;
  how_title: string;
  how: string;
  choose_title: string;
  choose: string;
  faq_title: string;
}

/** The leaders' cards. `fees` false where the page gives the fees a longer list of their own. */
export function leaderCards(l: Leaders, s: TopCopy, fees: boolean) {
  const note = (count: number) => s.fee_note.replace("{count}", n(count));
  return [
    ...(fees
      ? [
          { title: s.lead_merit, steps: l.lowMeritFee, show: lakh, note: note(l.meritOf) },
          { title: s.lead_paid, steps: l.lowPaidFee, show: lakh, note: note(l.paidOf) },
        ]
      : []),
    { title: s.lead_stipend, steps: l.stipend, show: (v: number) => `₹${n(v)}` },
    { title: s.lead_seats, steps: l.seats, show: (v: number) => `${n(v)} seats` },
    { title: s.lead_ss, steps: l.ss, show: (v: number) => `${n(v)} seats` },
    { title: s.lead_oldest, steps: l.oldest, show: (v: number) => `since ${v}` },
  ];
}

export interface ViewGroup extends TopGroup {
  title: string;
  intro: string;
  after?: ReactNode;
}
const ID: Record<TopType, string> = { government: "government", private: "private", deemed: "deemed" };
const JUMP: Record<TopType, string> = { government: "Government", private: "Private", deemed: "Deemed" };

export default function TopCollegesView({
  path,
  name,
  description,
  crumbs,
  hero,
  groups,
  branch,
  showState,
  tableNote,
  leaders,
  before,
  extra,
  places,
  s,
  end,
  faqs,
  links,
  modified,
}: {
  path: string;
  /** The page's name in its structured data. */
  name: string;
  description: string;
  crumbs: { label: string; href?: string }[];
  hero: Omit<ComponentProps<typeof DataHero>, "crumbs">;
  groups: ViewGroup[];
  branch?: string;
  showState: boolean;
  tableNote: string;
  leaders: ComponentProps<typeof TopLeaders>["cards"];
  /** Before the tables: the hub's NIRF list. */
  before?: ReactNode;
  /** Between the tables and "best by": the hub's lists, a type page's low fees. */
  extra?: ReactNode;
  places?: { id: string; title: string; intro: string; icon: "map" | "branch"; items: ComponentProps<typeof TopPlaces>["items"] };
  s: TopCopy;
  end: ComponentProps<typeof DataPageEnd>;
  faqs: Faq[];
  links: { title: string; links: { href: string; label: string }[] }[];
  modified?: string;
}) {
  const jumps = [...groups.map((g) => ({ href: `#${ID[g.type]}`, label: `${JUMP[g.type]} (${n(g.colleges)})` })), ...(places ? [{ href: `#${places.id}`, label: places.title }] : [])];
  return (
    <main className="min-h-screen bg-background">
      <StructuredData
        data={[
          breadcrumb(crumbs.map((c) => ({ name: c.label, path: c.href ?? path }))),
          webPage({ name, description, path, dateModified: modified }),
          ...groups.map((g) => ({
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: g.title,
            description: g.intro,
            itemListOrder: "https://schema.org/ItemListOrderAscending",
            numberOfItems: g.rows.length,
            itemListElement: g.rows.map((r, i) => {
              const href = hrefOf(r, branch ? "pg" : "ug");
              return { "@type": "ListItem", position: i + 1, name: r.short, ...(href ? { url: SITE + href } : {}) };
            }),
          })),
          ...(faqs.length ? [faqPage(faqs)] : []),
        ]}
      />
      <DataHero crumbs={crumbs} {...hero} />

      {jumps.length > 1 && (
        <nav aria-label="On this page" className="container-custom pt-6">
          <ul className="flex flex-wrap gap-2">
            {jumps.map((j) => (
              <li key={j.href}>
                <a href={j.href} className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 text-[14px] font-medium text-foreground transition-colors hover:border-primary hover:text-primary">
                  {j.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {before}

      {groups.map((g) => (
        <section key={g.type} id={ID[g.type]} className="container-custom scroll-mt-20 pt-10 md:pt-14">
          <SectionHead icon="college" eyebrow={`${n(g.colleges)} ${g.colleges === 1 ? "college" : "colleges"}`} title={g.title} intro={g.intro} />
          <TopTable rows={g.rows} branch={branch} showState={showState} caption={g.title} />
          {g.after}
        </section>
      ))}
      <p className="container-custom mt-4 text-[13px] leading-relaxed text-muted-foreground">{tableNote}</p>

      {extra}

      <section className="container-custom py-10 md:py-14">
        <SectionHead icon="chart" title={s.leaders_title} intro={s.leaders_intro} />
        <TopLeaders cards={leaders} />
      </section>

      {places && places.items.length > 0 && (
        <section id={places.id} className="scroll-mt-20 border-t border-border bg-surface-1 py-10 md:py-14">
          <div className="container-custom">
            <SectionHead icon={places.icon} title={places.title} intro={places.intro} />
            <TopPlaces items={places.items} />
          </div>
        </section>
      )}

      <TopNotes blocks={[{ icon: "list", title: s.how_title, lines: s.how }, { icon: "book", title: s.choose_title, lines: s.choose }]} />

      <DataPageEnd {...end} />

      <TopFaq title={s.faq_title} faqs={faqs}>
        {links.map((l) => (
          <TopLinks key={l.title} {...l} />
        ))}
      </TopFaq>
    </main>
  );
}

/** "15 of 236 shown." and where the rest are. */
export function MoreLine({ text, links }: { text: string; links: { href: string; label: string }[] }) {
  return (
    <p className="mt-3 text-[14px] text-muted-foreground">
      {text}{" "}
      {links.map((l, i) => (
        <span key={l.href}>
          {i > 0 && " · "}
          <Link href={l.href} className="font-semibold text-primary-strong hover:underline dark:text-primary">
            {l.label}
          </Link>
        </span>
      ))}
    </p>
  );
}

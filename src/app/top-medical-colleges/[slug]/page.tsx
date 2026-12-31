import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fitDescription, fitTitle } from "@/lib/seoTitle";
import { resolveMetadata } from "@/lib/content";
import { pageCopy, pageHeroImage } from "@/lib/pageCopy";
import { branchImage } from "@/lib/branchImage";
import { faqLines } from "@/lib/hinglishFaq";
import { pageModified } from "@/lib/pageChanged";
import { getNirfRows, getTopBranch, getTopDnb, getTopIndex, getTopState, getTopType, getTopUpdated, hrefOf, siteStateSlug, topPath, TOP_KIND_SLUGS, type TopRow, type TopType } from "@/lib/topColleges";
import { getFeeStatesUg } from "@/lib/mbbsFeeTables";
import { bare, say, sayNirf, sayPlace, topSession, topTokens } from "@/lib/topWords";
import { topBand } from "@/lib/topEnd";
import TopCollegesView, { leaderCards, MoreLine } from "@/components/top/TopCollegesView";
import TopCard from "@/components/top/TopCard";
import TopLeaders from "@/components/top/TopLeaders";
import TopDnbView from "@/components/top/TopDnbView";
import SectionHead from "@/components/ui/SectionHead";
import { lakh, n } from "@/components/top/TopTable";

/**
 * "Best MD Radiology colleges in India", "Top medical colleges in Uttar Pradesh", "Top private medical colleges in
 * India", "Top DNB hospitals in India" (2026-12-31). One address each, the kind read from the slug. What decides the
 * order, and why, is in lib/topColleges.ts. Words: Admin → Content → "Page: best colleges for a branch" and its
 * neighbours.
 */
type Props = { params: Promise<{ slug: string }> };
const TYPE_OF: Record<string, TopType> = { government: "government", private: "private", "deemed-universities": "deemed" };
const HUB = { label: "Top medical colleges", href: topPath() };

export async function generateStaticParams() {
  const ix = await getTopIndex().catch(() => ({ states: [], branches: [] }));
  return [...TOP_KIND_SLUGS, ...ix.branches.map((b) => b.slug), ...ix.states.map((s) => s.slug)].map((slug) => ({ slug: slug as string }));
}

/** The first two names without their marks, for a description. */
const two = (rows: TopRow[]) => rows.slice(0, 2).map((r) => r.short).join(", ");

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug } = await props.params;
  const y = await topSession();
  if (slug === "dnb-hospitals") {
    const d = await getTopDnb();
    return resolveMetadata(topPath(slug), {
      title: fitTitle(`Top DNB Hospitals in India ${y}: Seats & Branches, State-Wise`, `Top DNB Hospitals in India ${y}: Seats, State-Wise`),
      description: fitDescription(
        `${n(d.hospitals)} DNB hospitals with ${n(d.seats)} seats in NEET PG ${d.year}: the largest by seats, every state's leading hospitals and what to check first.`,
        `The largest DNB hospitals in India by seats, state by state, and what to check first.`,
      ),
      keywords: `top dnb hospitals in india, best dnb hospitals in india, best dnb colleges in india, top dnb institutes, dnb hospitals list ${d.year}`,
    });
  }
  const type = TYPE_OF[slug];
  if (type) {
    const p = await getTopType(type);
    const low = p.leaders.lowMeritFee[0] ?? p.leaders.lowPaidFee[0];
    const t = { government: "Government Medical Colleges", private: "Private Medical Colleges", deemed: "Deemed Medical Universities" }[type];
    return resolveMetadata(topPath(slug), {
      title: fitTitle(
        `Top ${t} in India ${y}: ${type === "government" ? "NIRF Rank & Seats" : "Rank & Low Fees"}`,
        `Top ${t} in India ${y}: ${type === "government" ? "Rank, Seats" : "Rank, Fees"}`,
        `Top ${t} in India ${y}`,
      ),
      description: fitDescription(
        `${n(p.colleges)} ${type} medical colleges in India, led by ${two(p.ranked)}. NIRF rank, MBBS and MD/MS seats${low ? `, and fees from ${lakh(low.value)} a year` : " and stipend"}, state by state.`,
        `${n(p.colleges)} ${type} medical colleges in India: NIRF rank, MBBS and MD/MS seats${low ? `, fees from ${lakh(low.value)} a year` : ""}, state by state.`,
      ),
      keywords: `top ${type} medical colleges in india, best ${type} medical colleges in india, top 10 ${type} medical colleges in india, ${type === "government" ? "best government medical college" : `low fees ${type} medical colleges in india`}`,
    });
  }
  const b = await getTopBranch(slug);
  if (b) {
    const { branch, page: p } = b;
    return resolveMetadata(topPath(slug), {
      title: fitTitle(`Best ${branch.name} Colleges in India ${y}: Govt, Private & Deemed`, `Best ${branch.name} Colleges in India ${y}: Govt & Private`, `Best ${branch.name} Colleges in India ${y}`, `Best ${branch.name} Colleges in India`),
      description: fitDescription(
        `${n(p.colleges)} colleges teach ${branch.name}: ${p.counts.government} government, ${p.counts.private} private, ${p.counts.deemed} deemed. NIRF rank, seats, fees and stipend, with the best in each state.`,
        `${n(p.colleges)} ${branch.name} colleges in India by NIRF rank and seats, with fees, stipend and the best in each state.`,
        `${branch.name} colleges in India by NIRF rank, seats, fees and stipend.`,
      ),
      keywords: `best ${branch.name.toLowerCase()} colleges in india, top ${branch.name.toLowerCase()} colleges, best college for ${branch.name.toLowerCase()}, best government colleges for ${branch.name.toLowerCase()}, best private colleges for ${branch.name.toLowerCase()} in india`,
    });
  }
  const st = await getTopState(slug);
  if (!st) return { title: "Not found", robots: { index: false } };
  const { state, page: p } = st;
  const lead = p.ranked.length ? p.ranked : p.groups[0]?.rows ?? [];
  return resolveMetadata(topPath(slug), {
    title: fitTitle(`Top Medical Colleges in ${state.state} ${y}: Govt & Private`, `Top Medical Colleges in ${state.state} ${y}`, `Top Medical Colleges in ${state.state}`),
    description: fitDescription(
      `${two(lead)} lead ${state.state}'s ${n(p.colleges)} medical colleges. Government and private lists by NIRF rank and seats, with MBBS fees, stipend and the best for each branch.`,
      `${state.state}'s ${n(p.colleges)} medical colleges, government and private, by NIRF rank and seats, with MBBS fees, stipend and the best for each branch.`,
      `Medical colleges in ${state.state} by NIRF rank and seats, with fees and stipend.`,
    ),
    keywords: `top medical colleges in ${state.state.toLowerCase()}, best medical colleges in ${state.state.toLowerCase()}, best private medical colleges in ${state.state.toLowerCase()}, top government medical colleges in ${state.state.toLowerCase()}, best pg medical colleges in ${state.state.toLowerCase()}`,
  });
}

export default async function TopSlugPage(props: Props) {
  const { slug } = await props.params;
  if (slug === "dnb-hospitals") return <TopDnbView />;
  const type = TYPE_OF[slug];
  if (type) return <TypePage type={type} slug={slug} />;
  const b = await getTopBranch(slug);
  if (b) return <BranchPage data={b} />;
  const s = await getTopState(slug);
  if (s) return <StatePage data={s} />;
  notFound();
}

/** What every page of the family loads besides its own list. */
async function common(slug: string) {
  const [nirf, ix, updated] = await Promise.all([getNirfRows(), getTopIndex(), getTopUpdated().catch(() => null)]);
  return { nirf, ix, path: topPath(slug), modified: await pageModified(topPath(slug), updated) };
}

const seatsSub = (r: TopRow, branch: boolean, where: string | null) => [where, branch ? `${n(r.branchSeats)} seats` : r.mdms ? `${n(r.mdms)} MD/MS seats` : null].filter(Boolean).join(" · ");

/* ------------------------------------------------------------------ a branch, all of India */

async function BranchPage({ data: { branch, page: p } }: { data: NonNullable<Awaited<ReturnType<typeof getTopBranch>>> }) {
  const { nirf, ix, path, modified } = await common(branch.slug);
  const govt = p.groups.find((g) => g.type === "government");
  const large = [...(govt?.rows ?? [])].sort((a, b) => (b.branchSeats ?? 0) - (a.branchSeats ?? 0))[0];
  const tokens = { ...topTokens(p, { nirf, branch: true, national: true }), branch: branch.name, govt_large: large ? `${large.short}, ${n(large.branchSeats)}` : undefined };
  const [c, raw, s, image] = await Promise.all([
    pageCopy("page.top_branch", tokens),
    pageCopy("page.top_branch"),
    pageCopy("page.top", tokens),
    pageHeroImage(`page.top.${branch.slug}.hero`, `page.pg_branch.${branch.slug}.hero`).then((i) => i ?? branchImage(branch.course)),
  ]);
  const faqs = [
    ...faqLines(raw.faq, tokens),
    ...p.places.slice(0, 6).flatMap((x) => faqLines(raw.faq_state, { ...tokens, state: x.state, state_colleges: n(x.colleges), state_seats: n(x.seats), state_top: sayPlace(x.top, 3) })),
  ];
  const all = `/md-ms-india/branches/${branch.slug}`;
  const l = p.leaders;
  return (
    <TopCollegesView
      path={path}
      name={bare(c.title)}
      description={c.answer}
      crumbs={[{ label: "Home", href: "/" }, HUB, { label: branch.name }]}
      hero={{
        eyebrow: c.eyebrow,
        title: c.title,
        accent: c.accent,
        subtitle: c.answer,
        image,
        topic: "branch",
        cta: { label: s.cta, href: "/neet-college-predictor?course=pg" },
        source: s.source,
        insights: [
          { icon: "college", label: "Colleges teaching it", value: n(p.colleges), note: `${n(p.counts.government)} government` },
          { icon: "people", label: "Seats on NMC's register", value: n(p.branchSeats), note: "all colleges together" },
          ...(l.lowMeritFee[0] ? [{ icon: "down" as const, label: "Lowest private fee", value: lakh(l.lowMeritFee[0].value), note: "a year, state quota" }] : []),
          ...(l.stipend[0] ? [{ icon: "up" as const, label: "Highest stipend", value: `₹${n(l.stipend[0].value)}${l.stipend[0].official ? "" : "*"}`, note: l.stipend[0].official ? "a month in year 1" : "a month in year 1, as listed" }] : []),
        ],
        visual: <TopCard title={s.card_title} rows={p.ranked.slice(0, 5).map((r) => ({ mark: `#${r.nirf}`, name: r.short, sub: seatsSub(r, true, r.state), href: hrefOf(r, "pg") }))} note={s.ini_line} />,
      }}
      groups={p.groups.map((g) => ({
        ...g,
        title: c[`${g.type === "government" ? "govt" : g.type}_title`],
        intro: c[`${g.type === "government" ? "govt" : g.type}_intro`],
        after: g.colleges > g.rows.length ? <MoreLine text={c.more.replace("{shown}", n(g.rows.length)).replace("{total}", n(g.colleges))} links={[{ href: all, label: c.more_link }]} /> : undefined,
      }))}
      branch={branch.name.replace(/^M[DS] /, "")}
      showState
      tableNote={`${s.fee_words} ${s.ini_line}`}
      leaders={leaderCards(l, s, true)}
      places={{
        id: "states",
        title: c.places_title,
        intro: c.places_intro,
        icon: "map",
        items: p.places.map((x) => ({
          id: x.slug,
          heading: raw.place_heading.replace("{branch}", branch.name).replace("{state}", x.state),
          note: `${n(x.colleges)} ${x.colleges === 1 ? "college" : "colleges"} · ${n(x.seats)} seats`,
          top: x.top,
          href: x.href,
          more: x.href?.startsWith("/top-") ? `Top medical colleges in ${x.state}` : raw.place_more.replace("{branch}", branch.name).replace("{state}", x.state),
        })),
      }}
      s={s}
      end={{
        cite: { title: bare(c.title), path, source: `NIRF ${nirf.year} and NMC's register`, openData: false },
        telegram: { placement: "top_branch" },
        playbook: { kind: "branch", name: branch.name, placement: "top_branch" },
        counsel: { kind: "branch", name: branch.name, placement: "counsel_top_branch" },
      }}
      faqs={faqs}
      links={[
        { title: c.others_title, links: ix.branches.filter((x) => x.slug !== branch.slug).map((x) => ({ href: topPath(x.slug), label: x.name })) },
        {
          title: `More on ${branch.name}`,
          links: [
            { href: all, label: `${branch.name} cut off, fees and colleges` },
            { href: "/md-ms-india/fees", label: "PG fees by state" },
            { href: "/md-ms-india/stipend", label: "PG stipend by state" },
            { href: topPath("dnb-hospitals"), label: "Top DNB hospitals" },
            { href: topPath(), label: "Top medical colleges in India" },
          ],
        },
      ]}
      modified={modified}
    />
  );
}

/* ------------------------------------------------------------------ a state */

async function StatePage({ data: { state, page: p } }: { data: NonNullable<Awaited<ReturnType<typeof getTopState>>> }) {
  const { nirf, ix, path, modified } = await common(state.slug);
  // NIRF's own list for the state, so AIIMS Delhi leads Delhi although NMC's register leaves it out.
  const ranked = nirf.rows.filter((r) => r.state === state.state);
  const tokens = {
    ...topTokens(p, { nirf, national: false }),
    state: state.state,
    nirf_top: sayNirf(ranked, 3),
    nirf_first: sayNirf(ranked, 1),
    ini: p.ini.length ? p.ini.map((i) => i.short).join(", ").replace(/, ([^,]*)$/, " and $1") : undefined,
  };
  const old = siteStateSlug(state.slug);
  const hasFees = (await getFeeStatesUg().catch((): Awaited<ReturnType<typeof getFeeStatesUg>> => [])).some((x) => x.slug === old);
  const [c, raw, s, image, band] = await Promise.all([
    pageCopy("page.top_state", tokens),
    pageCopy("page.top_state"),
    pageCopy("page.top", tokens),
    pageHeroImage(`page.top.${state.slug}.hero`, `page.ug_state.${old}.hero`, `page.pg_state.${old}.hero`, "page.ug_state.hero"),
    pageCopy("page.top", { ...tokens, name: state.state }).then((w) => topBand(state.state, { title: w.band_title, body: w.band_body })),
  ]);
  const faqs = faqLines(raw.faq, tokens);
  const l = p.leaders;
  const answer = ranked.length ? c.answer : c.answer_unranked;
  const largest = [...p.groups.flatMap((g) => g.rows)].sort((a, b) => b.mdms - a.mdms).slice(0, 5);
  const byRank = new Map(p.ranked.map((r) => [r.nirf, r] as const));
  const card = ranked.length
    ? { title: s.card_title, rows: ranked.slice(0, 5).map((r) => ({ mark: `#${r.rank}`, name: r.short, sub: byRank.get(r.rank) ? seatsSub(byRank.get(r.rank)!, false, byRank.get(r.rank)!.city) : "MD/MS through INI-CET", href: r.href })) }
    : { title: s.card_title_seats, rows: largest.map((r, i) => ({ mark: String(i + 1), name: r.short, sub: seatsSub(r, false, r.city), href: hrefOf(r, "ug") })) };
  return (
    <TopCollegesView
      path={path}
      name={bare(c.title)}
      description={answer}
      crumbs={[{ label: "Home", href: "/" }, HUB, { label: state.state }]}
      hero={{
        eyebrow: c.eyebrow,
        title: c.title,
        accent: p.counts.deemed ? c.accent : c.accent.replace(/, private and deemed$/, p.counts.private ? " and private" : ""),
        subtitle: answer,
        image,
        topic: "map",
        cta: { label: s.cta, href: "/neet-college-predictor" },
        source: s.source,
        insights: [
          { icon: "college", label: "Medical colleges", value: n(p.colleges), note: String(tokens.split) },
          ...(p.mbbsSeats ? [{ icon: "people" as const, label: "MBBS seats", value: n(p.mbbsSeats), note: `in ${n(p.mbbs)} colleges` }] : []),
          ...(p.mdmsSeats ? [{ icon: "authority" as const, label: "MD/MS seats", value: n(p.mdmsSeats), note: `in ${n(p.mdms)} colleges` }] : []),
          ...(l.lowMeritFee[0] ? [{ icon: "down" as const, label: "Lowest private MBBS fee", value: lakh(l.lowMeritFee[0].value), note: "a year, state quota" }] : []),
        ],
        visual: <TopCard {...card} />,
      }}
      groups={p.groups.map((g) => ({
        ...g,
        title: c[`${g.type === "government" ? "govt" : g.type}_title`],
        intro: c[`${g.type === "government" ? "govt" : g.type}_intro`],
        after: (
          <>
            {g.colleges > g.rows.length && (
              <MoreLine
                text={c.more.replace("{shown}", n(g.rows.length)).replace("{total}", n(g.colleges))}
                links={[
                  { href: `/mbbs-india/${old}`, label: c.more_link },
                  { href: `/md-ms-india/states/${old}`, label: c.more_link_pg },
                ]}
              />
            )}
            {g.type === "government" && tokens.ini && <p className="mt-3 text-[14px] text-muted-foreground">{c.ini}</p>}
          </>
        ),
      }))}
      showState={false}
      tableNote={s.fee_words}
      leaders={leaderCards(l, s, true)}
      places={
        p.branches.length
          ? {
              id: "branches",
              title: c.branches_title,
              intro: c.branches_intro,
              icon: "branch",
              items: p.branches.map((x) => ({
                id: x.branch.slug,
                heading: raw.place_heading.replace("{branch}", x.branch.name).replace("{state}", state.state),
                note: `${n(x.colleges)} colleges · ${n(x.seats)} seats`,
                top: x.top,
                href: x.href,
                more: x.href.startsWith("/top-") ? `Best ${x.branch.name} colleges in India` : raw.place_more.replace("{branch}", x.branch.name).replace("{state}", state.state),
              })),
            }
          : undefined
      }
      s={s}
      end={{
        cite: { title: bare(c.title), path, source: `NIRF ${nirf.year} and NMC's register`, openData: false },
        telegram: { placement: "top_state", round: false },
        playbook: { kind: "mbbs_state", name: state.state, placement: "top_state" },
        lead: band,
      }}
      faqs={faqs}
      links={[
        {
          title: `More on ${state.state}`,
          links: [
            { href: `/mbbs-india/${old}`, label: `MBBS in ${state.state}` },
            ...(hasFees ? [{ href: `/mbbs-india/fees/${old}`, label: `MBBS fees in ${state.state}` }] : []),
            { href: `/md-ms-india/states/${old}`, label: `MD/MS in ${state.state}` },
            { href: `/md-ms-india/fees/${old}`, label: `PG fees in ${state.state}` },
            { href: `/md-ms-india/stipend/${old}`, label: `PG stipend in ${state.state}` },
            { href: `/counselling/mbbs/${old}`, label: `MBBS counselling in ${state.state}` },
            { href: `/counselling/neet-pg/${old}`, label: `NEET PG counselling in ${state.state}` },
          ],
        },
        { title: c.others_title, links: [...ix.states.filter((x) => x.slug !== state.slug).map((x) => ({ href: topPath(x.slug), label: x.state })), { href: topPath(), label: "All of India" }] },
      ]}
      modified={modified}
    />
  );
}

/* ------------------------------------------------------------------ a type, all of India */

async function TypePage({ type, slug }: { type: TopType; slug: string }) {
  const [p, { nirf, ix, path, modified }] = await Promise.all([getTopType(type), common(slug)]);
  const group = p.groups[0];
  const tokens = {
    ...topTokens(p, { nirf, national: true }),
    ini_top: sayNirf(nirf.rows.filter((r) => r.outside && r.type === type), 3),
    nirf_top: say(p.ranked, 3, false),
    shown: n(group.rows.length),
  };
  const [c, raw, s, image, band] = await Promise.all([
    pageCopy("page.top_type", tokens),
    pageCopy("page.top_type"),
    pageCopy("page.top", tokens),
    pageHeroImage(`page.top.${slug}.hero`, type === "deemed" ? "page.deemed_pg.hero" : "page.pg_colleges.hero", "page.ug_state.hero"),
    pageCopy("page.top", { ...tokens, name: "India" }).then((w) => topBand(`${type} medical colleges`, { title: w.band_title, body: w.band_body })),
  ]);
  const l = p.leaders;
  const low = [
    { title: s.lead_merit, steps: type === "private" ? l.lowMeritFee : [], show: lakh, note: s.fee_note.replace("{count}", n(l.meritOf)) },
    { title: type === "deemed" ? s.lead_deemed : s.lead_mgmt, steps: type === "government" ? [] : l.lowPaidFee, show: lakh, note: s.fee_note.replace("{count}", n(l.paidOf)) },
  ];
  const own = nirf.rows.filter((r) => r.type === type).slice(0, 5);
  return (
    <TopCollegesView
      path={path}
      name={bare(c[`title_${type}`])}
      description={c[`answer_${type}`]}
      crumbs={[{ label: "Home", href: "/" }, HUB, { label: { government: "Government", private: "Private", deemed: "Deemed" }[type] }]}
      hero={{
        eyebrow: c.eyebrow,
        title: c[`title_${type}`],
        accent: c[`accent_${type}`],
        subtitle: c[`answer_${type}`],
        image,
        topic: "college",
        cta: { label: s.cta, href: "/neet-college-predictor" },
        source: s.source,
        insights: [
          { icon: "college", label: "Colleges", value: n(p.colleges), note: "on NMC's register" },
          { icon: "people", label: "MBBS seats", value: n(p.mbbsSeats), note: `in ${n(p.mbbs)} colleges` },
          { icon: "authority", label: "MD/MS seats", value: n(p.mdmsSeats), note: `in ${n(p.mdms)} colleges` },
          ...((type === "private" ? l.lowMeritFee[0] : l.lowPaidFee[0]) && type !== "government"
            ? [{ icon: "down" as const, label: "Lowest MBBS fee", value: lakh((type === "private" ? l.lowMeritFee[0] : l.lowPaidFee[0]).value), note: type === "private" ? "a year, state quota" : "a year, paid seat" }]
            : l.stipend[0]
              ? [{ icon: "up" as const, label: "Highest PG stipend", value: `₹${n(l.stipend[0].value)}${l.stipend[0].official ? "" : "*"}`, note: l.stipend[0].official ? "a month in year 1" : "a month in year 1, as listed" }]
              : []),
        ],
        visual: <TopCard title={s.card_title} rows={own.map((r) => ({ mark: `#${r.rank}`, name: r.short, sub: [r.state, r.outside ? "MD/MS through INI-CET" : r.mdms ? `${n(r.mdms)} MD/MS seats` : null].filter(Boolean).join(" · "), href: r.href }))} />,
      }}
      groups={[{ ...group, title: c[`table_title_${type}`], intro: c.table_intro }]}
      showState
      tableNote={type === "government" ? s.ini_line : s.fee_words}
      leaders={leaderCards(l, s, false)}
      extra={
        type !== "government" && low.some((x) => x.steps.length) ? (
          <section id="low-fees" className="container-custom scroll-mt-20 pt-10 md:pt-14">
            <SectionHead icon="money" eyebrow="2026-27" title={type === "deemed" ? c.low_title_deemed : c.low_title_private} />
            <TopLeaders cards={low} />
          </section>
        ) : undefined
      }
      places={{
        id: "states",
        title: c.places_title,
        intro: c.places_intro,
        icon: "map",
        items: p.places.map((x) => ({
          id: x.slug,
          heading: x.state,
          note: `${n(x.colleges)} ${x.colleges === 1 ? "college" : "colleges"} · ${n(x.seats)} MD/MS seats`,
          top: x.top,
          href: x.href,
          more: raw.place_more.replace("{state}", x.state),
        })),
      }}
      s={s}
      end={{
        cite: { title: bare(c[`title_${type}`]), path, source: `NIRF ${nirf.year} and NMC's register`, openData: false },
        telegram: { placement: "top_type", round: false },
        playbook: { kind: "college_ug", name: "MBBS", placement: "top_type" },
        lead: band,
      }}
      faqs={faqLines(raw[`faq_${type}`], tokens)}
      links={[
        {
          title: c.others_title,
          links: [
            { href: topPath(), label: "Top medical colleges in India" },
            ...(["government", "private", "deemed-universities", "dnb-hospitals"] as const).filter((x) => x !== slug).map((x) => ({ href: topPath(x), label: { government: "Government", private: "Private", "deemed-universities": "Deemed", "dnb-hospitals": "DNB hospitals" }[x] })),
            ...(type === "deemed"
              ? [
                  { href: "/mbbs-india/deemed-universities", label: "MBBS in deemed universities: fees" },
                  { href: "/md-ms-india/deemed-universities", label: "MD/MS in deemed universities: fees" },
                ]
              : type === "private"
                ? [{ href: "/md-ms-india/private-college-fees", label: "MD/MS fees in private colleges" }]
                : [{ href: "/mbbs-india/new-medical-colleges", label: "New medical colleges" }]),
          ],
        },
        { title: "Best colleges for each branch", links: ix.branches.map((x) => ({ href: topPath(x.slug), label: x.name })) },
      ]}
      modified={modified}
    />
  );
}

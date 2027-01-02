import { pageOgImage } from "@/lib/ogImage";
import StateNotices from "@/components/states/StateNotices";
import { fitTitle, fitDescription, count } from "@/lib/seoTitle";
import { getStateAuthority } from "@/lib/stateAuthorities";
import StateAuthority from "@/components/states/StateAuthority";
import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { notFound, permanentRedirect } from "next/navigation";
import { Landmark } from "lucide-react";
import { getStatePage, type StatePage } from "@/lib/stateQueries";
import { getNmcUgIndex } from "@/lib/nmcData";
import { resolveMetadata } from "@/lib/content";
import StructuredData, { breadcrumb, faqPage, webPage } from "@/components/seo/StructuredData";
import LeadCapture from "@/components/lead/LeadCapture";
import TelegramJoin from "@/components/engage/TelegramJoin";
import DataHero from "@/components/hero/DataHero";
import HeroBars from "@/components/hero/HeroBars";
import { pageCopy, pageHeroImage } from "@/lib/pageCopy";

import SectionHead from "@/components/ui/SectionHead";
import TopCue from "@/components/top/TopCue";
import MbbsFeeCue from "@/components/fees/MbbsFeeCue";
import UgCutCue from "@/components/cutoffs/UgCutCue";
import { noPaidNote } from "@/lib/ugQuotaFacts";
import ExpertPlaybook from "@/components/lead/ExpertPlaybook";
import DataTools from "@/components/ui/DataTools";
import { toolLabels } from "@/lib/dataToolLabels";
/**
 * One page per state, read on the server.
 *
 * This was a client component that fetched its content from `/api/content/*`
 * after load. robots.txt keeps crawlers out of /api/, so Google saw a hero
 * reading "Study MBBS in" and nothing else — on 33 pages that were also linked
 * from nowhere, and any slug at all rendered a 200. See lib/stateQueries.ts.
 */

const SITE = "https://www.admissionhands.com";

type Props = { params: Promise<{ stateName: string }> };

/** Old slug -> current slug, for states whose address changed. */
const RENAMED: Record<string, string> = { chattisgarh: "chhattisgarh" };

function slugOf(raw: string): string {
  let s = raw;
  try {
    s = decodeURIComponent(raw);
  } catch {
    /* already decoded */
  }
  return s.toLowerCase();
}

const inr = (n: number) => n.toLocaleString("en-IN");

/** "Kerala, All India Quota and Deemed" — who fills the seats, for the hero line's {counsellings}. */
function bodiesOf(p: StatePage) {
  const bodies = p.counsellings.map((c) => c.name.replace(/ UG$/, "")).slice(0, 3);
  if (bodies.length <= 1) return bodies[0] ?? "the state's own";
  return `${bodies.slice(0, -1).join(", ")} and ${bodies[bodies.length - 1]}`;
}

/** The search snippet: under ~155 characters, where Google cuts. */
function snippet(p: StatePage) {
  // College pages show a cutoff band, fees and seats since 2026-10-12 — never "closing ranks by quota".
  const plain = `${p.colleges.length} MBBS colleges in ${p.state.name}: fees, seats and the NEET UG cutoff band for each, and which counselling fills each seat.`;
  if (!p.nmc) return plain;
  const { seats, colleges, govtSeats } = p.nmc;
  const where = count(colleges, "college", "colleges");
  return fitDescription(
    `${p.state.name} has ${inr(seats)} MBBS seats in ${where} (NMC), ${inr(govtSeats)} of them government. Fees, cutoff band and counselling for each college.`,
    `${p.state.name}: ${inr(seats)} MBBS seats in ${where} (NMC). Fees, cutoff band and counselling for each college.`,
    plain,
  );
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const slug = slugOf(params.stateName);
  const p = await getStatePage(slug);
  if (!p) return { title: "State not found", robots: { index: false } };
  // Searched as "mbbs seats in karnataka 2026" (2026-11-04 keyword study): the
  // seat total is the regulator's, the same figure the page prints.
  const seatTitles = p.nmc
    ? [
        `MBBS Seats in ${p.state.name} 2026: ${inr(p.nmc.seats)} in ${count(p.nmc.colleges, "College", "Colleges")}, Counselling & Cutoff`,
        `MBBS Seats in ${p.state.name} 2026: ${inr(p.nmc.seats)} in ${count(p.nmc.colleges, "College", "Colleges")} & Cutoff`,
        `MBBS Seats in ${p.state.name} 2026: ${inr(p.nmc.seats)} in ${count(p.nmc.colleges, "College", "Colleges")}`,
      ]
    : [];
  return resolveMetadata(`/mbbs-india/${slug}`, {
    image: pageOgImage(`/mbbs-india/${slug}`, `MBBS seats and colleges in ${p.state.name}`),
    title: fitTitle(
      ...seatTitles,
      `MBBS in ${p.state.name} 2026: ${count(p.colleges.length, "College", "Colleges")}, Counselling & Cutoffs`,
      `MBBS in ${p.state.name} 2026: ${count(p.colleges.length, "College", "Colleges")} & Cutoffs`,
      `MBBS in ${p.state.name} 2026: Colleges & Cutoffs`,
      `MBBS in ${p.state.name} 2026`,
    ),
    description: snippet(p),
    keywords: `MBBS in ${p.state.name}, MBBS colleges in ${p.state.name}, ${p.state.name} NEET counselling, ${p.state.name} MBBS cutoff, government medical colleges ${p.state.name}`,
  });
}

/** What each kind of counselling is — said only where it holds everywhere. */
function explain(counselling: string, state: string): string {
  if (/all india/i.test(counselling))
    return "Run by MCC. 15% of the seats in government colleges, open to candidates from every state on their All India Rank.";
  if (/deemed/i.test(counselling)) return "Run by MCC. Deemed universities fill all their seats here, open to every state.";
  if (/esi/i.test(counselling)) return "ESIC colleges, with seats reserved for the wards of insured persons.";
  if (counselling.toLowerCase().startsWith(state.split(" ")[0].toLowerCase()))
    return `The state's own counselling — the remaining government seats and the private college seats in ${state}. Check the domicile rule before you count on it.`;
  return "A separate quota with its own eligibility.";
}

export default async function MBBSStatePage(props: Props) {
  const params = await props.params;
  const raw = slugOf(params.stateName);
  // Two states used to carry "&" in their slug, which also made the sitemap
  // invalid XML. They are "-and-" now; the old address redirects.
  if (raw.includes("&")) permanentRedirect(`/mbbs-india/${raw.replace(/&/g, "and")}`);
  // The CMS spelled it "Chattisgarh"; the state, and what people search, is "Chhattisgarh".
  if (raw in RENAMED) permanentRedirect(`/mbbs-india/${RENAMED[raw]}`);

  const p = await getStatePage(raw);
  if (!p) notFound();

  const name = p.state.name;
  const path = `/mbbs-india/${p.state.slug}`;
  // Words from Admin → Content → Text & numbers ("Page: MBBS state pages"); photo from Admin → Media.
  const [copy, heroImage, authority, nmcUg, labels, noPaid] = await Promise.all([
    pageCopy("page.ug_state.hero", { state: name, count: inr(p.colleges.length), counsellings: bodiesOf(p) }),
    pageHeroImage(`page.ug_state.${p.state.slug}.hero`, "page.ug_state.hero"),
    getStateAuthority(name),
    // NMC's MBBS seats and ownership per college (lib/nmcData.ts), for the college table.
    getNmcUgIndex().catch((): Awaited<ReturnType<typeof getNmcUgIndex>> => ({})),
    toolLabels("fees_search"),
    noPaidNote(name),
  ]);
  // The college table's rows as printed, and the filters it offers (type and city, only those present).
  const tableRows = p.colleges.map((c) => {
    const f = nmcUg[c.slug];
    return { c, type: (f?.management ? f.management : c.collegeType) ?? null, seats: f?.seats ?? c.intake ?? null };
  });
  const typeKey = (t: string | null) => (t ?? "other").toLowerCase().replace(/[^a-z]+/g, "-");
  const typeOptions = [...new Set(tableRows.map((r) => r.type).filter((t): t is string => Boolean(t)))]
    .sort((a, b) => (a === "Government" ? -1 : b === "Government" ? 1 : a.localeCompare(b)))
    .map((t) => ({ value: typeKey(t), label: t }));
  const cityKeyOf = (city: string | null) => (city ?? "").toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
  const cityOptions = [...new Set(tableRows.map((r) => r.c.city).filter((x): x is string => Boolean(x && x.trim())))]
    .sort((a, b) => a.localeCompare(b))
    .map((x) => ({ value: cityKeyOf(x), label: x }));
  const withRanks = p.colleges.filter((c) => c.rankRows > 0).length;
  const years = p.years.length ? p.years.join(" and ") : null;
  const yearSpan =
    p.years.length > 1 ? `${p.years[0]}–${String(p.years[p.years.length - 1]).slice(2)}` : p.years[0] ? String(p.years[0]) : null;

  const nmc = p.nmc;
  const faqs = [
    ...(nmc
      ? [
          {
            question: `How many MBBS seats are there in ${name}?`,
            answer:
              `The National Medical Commission's register lists ${inr(nmc.seats)} MBBS seats at ${nmc.colleges} ${nmc.colleges === 1 ? "college" : "colleges"} in ${name}: ` +
              `${inr(nmc.govtSeats)} at ${nmc.govtColleges} government ${nmc.govtColleges === 1 ? "college" : "colleges"}` +
              (nmc.colleges > nmc.govtColleges
                ? ` and ${inr(nmc.seats - nmc.govtSeats)} at ${nmc.colleges - nmc.govtColleges} private ${nmc.colleges - nmc.govtColleges === 1 ? "college or deemed university" : "colleges and deemed universities"}.`
                : ".") +
              (noPaid
                ? ` These are approved seats. ${noPaid}`
                : ` These are approved seats; how they split between the All India Quota, the state quota and management seats depends on the college.`),
          },
        ]
      : []),
    {
      // "how many medical colleges in manipur / telangana" (GSC, position 6–10, no clicks): NMC's own count first.
      question: `How many medical colleges are there in ${name}?`,
      answer:
        (nmc && nmc.colleges
          ? `NMC's register lists ${inr(nmc.colleges)} MBBS colleges in ${name}: ${inr(nmc.govtColleges)} government and ${inr(nmc.colleges - nmc.govtColleges)} private or deemed. `
          : "") +
        `We list ${p.colleges.length} MBBS colleges in ${name}` +
        (withRanks ? `, ${withRanks} of them with published NEET UG closing ranks` : "") +
        `. Each has its own page with its cut off band, fees, seats and the counselling that fills them.`,
    },
    ...(p.counsellings.length
      ? [
          {
            question: `Which counselling fills MBBS seats in ${name}?`,
            answer:
              `In the published results, MBBS seats in ${name} were filled through: ` +
              p.counsellings.map((c) => `${c.name} (${c.colleges} ${c.colleges === 1 ? "college" : "colleges"})`).join(", ") +
              `.`,
          },
        ]
      : []),
    {
      question: `What NEET rank do I need for MBBS in ${name}?`,
      answer:
        `It depends on the quota and your category — a state-quota seat and an All India Quota seat in the same college close at very different ranks. ` +
        `Enter your rank in the NEET college predictor to see every seat it reached in ${years ? `the ${years}` : "the last"} counselling.`,
    },
  ];

  return (
    <main className="min-h-screen bg-background">
      <StructuredData
        data={[
          breadcrumb([
            { name: "Home", path: "/" },
            { name: "MBBS in India", path: "/mbbs-india" },
            { name: `MBBS in ${name}`, path },
          ]),
          webPage({ name: `MBBS in ${name}`, description: snippet(p), path }),
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: `MBBS colleges in ${name}`,
            numberOfItems: p.colleges.length,
            itemListElement: p.colleges.map((c, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: c.name,
              url: `${SITE}/mbbs-india/colleges/${c.slug}`,
            })),
          },
          faqPage(faqs),
        ]}
      />

      {/* ------------------------------- hero ------------------------------- */}
      <DataHero
        crumbs={[{ label: "Home", href: "/" }, { label: "MBBS in India", href: "/mbbs-india" }, { label: name }]}
        eyebrow={copy.eyebrow}
        title={copy.title}
        accent={copy.accent}
        subtitle={copy.subtitle}
        stats={[
          { label: "MBBS colleges", value: inr(p.colleges.length) },
          { label: "With cutoff data", value: inr(withRanks) },
          { label: "Counsellings", value: inr(p.counsellings.length) },
          { label: "Data years", value: yearSpan ?? "—" },
        ]}
        cta={{ label: copy.cta, href: "/neet-college-predictor?course=mbbs" }}
        telegram="hero_ug_state"
        source={copy.source}
        image={heroImage}
        topic="map"
        visual={
          p.counsellings.length > 0 ? (
            <HeroBars
              title={copy.visual_title}
              caption={`Colleges in ${name} each counselling allotted seats in`}
              rows={p.counsellings.slice(0, 7).map((c) => ({
                label: c.name,
                value: c.colleges,
                display: `${c.colleges} ${c.colleges === 1 ? "college" : "colleges"}`,
                note: c.authority ?? undefined,
              }))}
            />
          ) : undefined
        }
      />

      {/* ------------- the counselling authority's latest notices (owner-approved Zyn notices + the state board feed) ------------- */}
      <StateNotices state={name} level="ug" />

      {/* ------------------ the regulator's seat count, and MD/MS here ------------------ */}
      {(nmc || p.pgSlug) && (
        <div className="container-custom pt-10 md:pt-14">
          <div className="rounded-2xl border border-border bg-card p-5 md:p-6">
            {nmc && (
              <p className="leading-relaxed text-foreground">
                <span className="font-semibold">MBBS seats in {name}:</span>{" "}
                <span className="tnum font-semibold text-primary-strong">{inr(nmc.seats)}</span> at{" "}
                <span className="tnum">{nmc.colleges}</span> {nmc.colleges === 1 ? "college" : "colleges"} — <span className="tnum">{inr(nmc.govtSeats)}</span> at{" "}
                <span className="tnum">{nmc.govtColleges}</span> government {nmc.govtColleges === 1 ? "college" : "colleges"}
                {nmc.colleges > nmc.govtColleges && (
                  <>
                    , <span className="tnum">{inr(nmc.seats - nmc.govtSeats)}</span> at <span className="tnum">{nmc.colleges - nmc.govtColleges}</span> private{" "}
                    {nmc.colleges - nmc.govtColleges === 1 ? "college or deemed university" : "colleges and deemed universities"}
                  </>
                )}
                . <span className="text-sm text-muted-foreground">Approved seats, from the National Medical Commission&apos;s college and course register.</span>
              </p>
            )}
            {p.pgSlug && (
              <p className={nmc ? "mt-3 text-sm" : "text-sm"}>
                <Link href={`/md-ms-india/states/${p.pgSlug}`} className="font-semibold text-primary-strong hover:underline">
                  MD/MS in {name}: NEET PG cutoff, seats and fees →
                </Link>
              </p>
            )}
          </div>
        </div>
      )}

      {/* -------------------- the state's counselling authority -------------------- */}
      {authority && (
        <div className="container-custom pt-10 md:pt-14">
          <StateAuthority a={authority} state={name} level="ug" />
        </div>
      )}

      {/* --------------------------- counsellings --------------------------- */}
      {p.counsellings.length > 0 && (
        <section className="container-custom py-10 md:py-14">
          <SectionHead
            icon="authority"
            title={<>Who fills MBBS seats in {name}</>}
            intro={<>Every counselling that allotted an MBBS seat in {name} in the published results {years ? ` for ${years}` : ""}, and how many of the state&apos;s colleges it covers.</>}
          />
          <ul className="mt-6 grid gap-3 md:grid-cols-2">
            {p.counsellings.map((c) => (
              <li key={c.name} className="rounded-2xl border border-border bg-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="flex items-center gap-2 text-base font-semibold text-foreground md:text-lg">
                    <Landmark className="h-4 w-4 shrink-0 text-primary-strong" aria-hidden="true" />
                    {c.name}
                  </h3>
                  <span className="tnum shrink-0 text-sm text-muted-foreground">
                    {c.colleges} {c.colleges === 1 ? "college" : "colleges"}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{explain(c.name, name)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ------------------------------ colleges ----------------------------- */}
      <section className="border-t border-border bg-surface-1 py-10 md:py-14">
        <div className="container-custom">
          <SectionHead
            icon="college"
            title={<>MBBS colleges in {name}: seats and type</>}
            intro={
              <>
                Every MBBS college in {name} we hold, with its MBBS seats and ownership from the National Medical Commission's
                register where NMC lists it. Open a college for its fees, quotas and general-category cutoff band.
              </>
            }
          />
          {p.colleges.length === 0 ? (
            <p className="mt-6 text-muted-foreground">No MBBS college in {name} has published closing ranks in our data yet.</p>
          ) : (
            // A table, as "mbbs colleges in <state> list with seats" is searched and as the leading pages show it
            // (2026-11-05); the cards it replaced carried the same facts less scannably.
            <>
            {tableRows.length >= 8 && (
              <DataTools
                id="mbbs-college-tools"
                className="mt-6"
                targets={["mbbs-colleges"]}
                total={tableRows.length}
                placement="mbbs_state_colleges"
                labels={labels}
                chips={[
                  ...(typeOptions.length > 1 ? [{ key: "type", label: "Type", options: typeOptions }] : []),
                  ...(cityOptions.length > 2 ? [{ key: "city", label: "City", options: cityOptions, select: true }] : []),
                ]}
                sorts={[
                  { key: "seats", label: "Most MBBS seats first", dir: "desc" },
                  { key: "est", label: "Oldest first", dir: "asc" },
                  { key: "est", label: "Newest first", dir: "desc" },
                  { key: "name", label: "College, A–Z", text: true },
                ]}
              />
            )}
            <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
              <table id="mbbs-colleges" className="dt w-full min-w-[600px] text-left text-sm">
                <thead className="border-b border-border bg-surface-1 text-[12px] uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">College</th>
                    <th scope="col" className="px-4 py-3 font-semibold">City</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Type</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">MBBS seats</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Est.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {tableRows.map(({ c, type, seats }) => {
                    return (
                      <tr
                        key={c.slug}
                        data-row=""
                        data-f-type={typeKey(type)}
                        data-f-city={cityKeyOf(c.city) || undefined}
                        data-s-name={c.name.toLowerCase()}
                        {...(seats ? { "data-s-seats": seats } : {})}
                        {...(c.establishedYear ? { "data-s-est": c.establishedYear } : {})}
                      >
                        <th scope="row" className="px-4 py-2.5 font-medium">
                          <Link href={`/mbbs-india/colleges/${c.slug}`} className="text-foreground hover:text-primary hover:underline">
                            {c.name}
                          </Link>
                        </th>
                        <td className="px-4 py-2.5 text-muted-foreground">{c.city ?? "—"}</td>
                        <td className="px-4 py-2.5 text-muted-foreground">{type ?? "—"}</td>
                        <td className="tnum px-4 py-2.5 text-right font-semibold">{seats ? inr(seats) : "—"}</td>
                        <td className="tnum px-4 py-2.5 text-right text-muted-foreground">{c.establishedYear ?? "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </>
          )}
          <div className="mt-6 grid gap-3 lg:grid-cols-[repeat(auto-fit,minmax(20rem,1fr))]">
            <UgCutCue slug={p.state.slug} />
            <MbbsFeeCue slug={p.state.slug} />
            <TopCue slug={p.state.slug} />
          </div>
        </div>
      </section>


      <TelegramJoin placement="ug_state" />

      <ExpertPlaybook kind="mbbs_state" name={name} placement="ug_state" />
      {/* The service page for the same state (2026-11-11): how a counsellor plans MBBS counselling here. */}
      {p.nmc && (
        <p className="container-custom -mt-4 pb-8">
          <Link href={`/counselling/mbbs/${p.state.slug}`} className="font-semibold text-primary-strong hover:underline">
            MBBS counselling in {name}: how our counsellors plan the state and MCC rounds with you →
          </Link>
        </p>
      )}

      <LeadCapture
        level="ug"
        source={`MBBS in ${name}`}
        title={`Planning MBBS in ${name}?`}
        body="Tell us your rank and category. A counsellor builds your choice list for this state, round by round, and stays with you until you report."
      />

      {/* -------------------------------- faq -------------------------------- */}
      <section className="container-custom py-10 md:py-14">
        <SectionHead
          icon="help"
          title={<>MBBS in {name}: common questions</>}
        />
        <div className="mt-6 space-y-3">
          {faqs.map((f) => (
            <details key={f.question} className="rounded-2xl border border-border bg-card p-5">
              <summary className="cursor-pointer font-semibold text-foreground">{f.question}</summary>
              <p className="mt-3 leading-relaxed text-muted-foreground">{f.answer}</p>
            </details>
          ))}
        </div>
      </section>

      {/* --------------------------- other states --------------------------- */}
      <section className="container-custom border-t border-border py-10">
        <h2 className="font-heading text-xl font-bold text-foreground">MBBS in other states</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {p.others.map((s) => (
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
    </main>
  );
}

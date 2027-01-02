import { getNirf } from "@/lib/nirf";
import { OG_IMAGE, pageOgImage } from "@/lib/ogImage";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { MERGED_UG_COLLEGES } from "@/lib/collegeMerges";
import { collegeFaqs, collegeJsonLd } from "@/lib/collegeSeo";
import CollegeFaq from "@/components/colleges/CollegeFaq";
import Link from "@/components/ui/Link";
import Image from "next/image";
import PhotoCredit from "@/components/ui/PhotoCredit";
import { getOtherLevelPage, getSimilarColleges } from "@/lib/collegeQueries";
import { getMbbsStates } from "@/lib/content";
import { loadCollegePage, collegeTitle, collegeDescription, collegeHeadline } from "@/lib/collegeSnippet";
import CollegeGlance from "@/components/colleges/CollegeGlance";
import NmcRecord from "@/components/colleges/NmcRecord";
import ReviewedBy from "@/components/seo/ReviewedBy";
import { extractStateName } from "@/lib/stateQueries";
import CollegeRankCheck from "@/components/colleges/CollegeRankCheck";
import { generalBands } from "@/lib/cutoffBands";
import CutoffBands from "@/components/colleges/CutoffBands";
import { otherSeats } from "@/lib/cutoffBands";
import { getUgStateCuts, hasCutPage, ugCutPath } from "@/lib/ugStateCuts";
import MbbsFees from "@/components/colleges/MbbsFees";
import MbbsFeeCue from "@/components/fees/MbbsFeeCue";
import CounsellorEdge from "@/components/home/CounsellorEdge";
import TelegramJoin from "@/components/engage/TelegramJoin";
import TelegramStrip from "@/components/engage/TelegramStrip";
import { jsonLd as toJsonLd } from "@/lib/jsonLd";
import ExpertPlaybook from "@/components/lead/ExpertPlaybook";

/**
 * Rendered per request. Since 2026-10-12 the page is the same for everybody —
 * no closing rank for this college is shown to anyone (see lib/depth.ts) — so
 * it could be cached again; it stays dynamic until the (site) route group
 * moves the host check out of the root layout (CLAUDE.md, "Still open" 1).
 */
export const dynamic = "force-dynamic";

/**
 * The 200 most-searched colleges are built ahead of time; the remaining ~1,500
 * are rendered on first request and then cached for a day. Building all 1,727
 * at once would add minutes to every deploy for pages most of which are never
 * visited in a given week.
 */

/**
 * The header photograph, or none.
 *
 * There used to be a six-image rotation hashed from the slug here. All six were
 * AI-generated and three of them carried an institution's name on the building:
 * "ALL INDIA INSTITUTE OF MEDICAL SCIENCES, NEW DELHI", "ST. JUDE GRAND
 * HOSPITAL", "SWAMI VIVEKANANDA MEDICAL COLLEGE AND HOSPITAL". Hashed across
 * 1,727 colleges, that put AIIMS Delhi's name at the top of roughly 290 other
 * colleges' pages — and these are the pages that carry the site's search
 * traffic, 3,479 of ~3,700 sitemap URLs.
 *
 * So the rule is `CollegeVisual`'s: a photograph somebody has verified is this
 * college, or nothing. The gradient below was always doing most of the work,
 * and a dark header claims nothing.
 */

const num = (n: number | null) => (n == null ? "—" : n.toLocaleString("en-IN"));

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const params = await props.params;
  // One college once held twice: the old URL answers 308 to the kept page (lib/collegeMerges.ts).
  if (MERGED_UG_COLLEGES[params.slug]) permanentRedirect(`/mbbs-india/colleges/${MERGED_UG_COLLEGES[params.slug]}`);
  const data = await loadCollegePage(params.slug, "ug");
  if (!data) return { title: "College not found | AdmissionHands" };
  // Short name + city + "<course> Cutoff <year>, Fees & Seats", and a
  // description of the numbers the summary box shows (lib/collegeSnippet.ts).
  // No brand suffix: the college's own name is what is searched.
  const title = collegeTitle(data.summary);
  const description = collegeDescription(data.summary);
  // Nothing on the page beyond the name — no published round, no published fee, no NMC record: not indexed, and
  // left out of the sitemap by the same test (lib/sitemapData.ts), so the two never disagree.
  // A fee alone is not enough (2026-11-16): the 134 fee-only UG pages were AYUSH and veterinary colleges whose scraped
  // fee is filed under "MBBS" — a page with nothing a family can use. Rounds or NMC's record, as the sitemap requires.
  const thin = data.cutoffs.length === 0 && !data.nmc;
  return {
    title,
    description,
    ...(thin ? { robots: { index: false, follow: true } } : {}),
    alternates: { canonical: `/mbbs-india/colleges/${data.college.slug}` },
    // A page-level openGraph replaces the layout's whole object, so the site name and locale are said again here.
    openGraph: {
      siteName: "AdmissionHands",
      locale: "en_IN",
      title,
      description,
      url: `/mbbs-india/colleges/${data.college.slug}`,
      type: "article",
      images: [pageOgImage(`/mbbs-india/colleges/${data.college.slug}`, `${title}`)],
    },
  };
}

export default async function UgCollegePage(props0: { params: Promise<{ slug: string }> }) {
  const params = await props0.params;
  if (MERGED_UG_COLLEGES[params.slug]) permanentRedirect(`/mbbs-india/colleges/${MERGED_UG_COLLEGES[params.slug]}`);
  const data = await loadCollegePage(params.slug, "ug");
  if (!data) notFound();
  const { college, cutoffs, fees, extras, nmc, summary: s } = data;
  // The state page, linked from the breadcrumb (see the PG college page).
  const [states, similar, pgPage, cuts] = await Promise.all([
    getMbbsStates(),
    getSimilarColleges(params.slug, "ug", 5),
    // The same college's MD/MS page, when NMC pairs the two (lib/collegeQueries.ts).
    getOtherLevelPage(params.slug, "ug"),
    getUgStateCuts(),
  ]);
  const stateSlug = states.find((st) => extractStateName(st) === college.state)?.slug ?? null;
  // The state's own cut off page, where it has one (lib/ugStateCuts.ts).
  const cutState = cuts.find((x) => x.slug === stateSlug && hasCutPage(x));

  const where = [extras?.city, college.state].filter(Boolean).join(", ");
  const quotas = Array.from(new Set(cutoffs.map((c) => c.quota).filter(Boolean)));
  const counsellings = Array.from(new Set(cutoffs.map((c) => c.counselling).filter(Boolean))) as string[];
  const bands = generalBands(cutoffs, 8);
  const courseLabel = s.course;

  const courses = Array.from(new Set(cutoffs.map((c) => c.course))).sort();
  const latestYear = cutoffs.reduce<number | null>(
    (m, c) => (c.latestYear != null && (m == null || c.latestYear > m) ? c.latestYear : m),
    null,
  );

  // Answered from this college's own numbers, and rendered on the page as
  // well as in the markup — see the note in `lib/collegeSeo.ts` about what
  // FAQ schema does and does not buy since Google restricted it.
  const nirf = getNirf(college.slug, "ug");
  const faqs = collegeFaqs(college, cutoffs, fees, "ug", { course: s.course, type: s.type, seats: s.seats, fromNmc: s.fromNmc, seatsFromNmc: s.seatsFromNmc, nirf });
  const jsonLd = collegeJsonLd({
    college,
    level: "ug",
    faqs,
    shortName: s.short,
    state: stateSlug && college.state ? { name: `MBBS in ${college.state}`, path: `/mbbs-india/${stateSlug}` } : null,
  });
  // The predictor opens on this college's course (it has MBBS, BDS and PG).
  const predictorCourse = courseLabel === "BDS" ? "bds" : "mbbs";

  return (
    <main className="min-h-screen bg-background">
      {jsonLd.map((schema, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: toJsonLd(schema) }}
        />
      ))}

      {/* ---------------- header (light since 2026-10-21; the college's own photograph framed beside it) ---------------- */}
      <header className="relative isolate overflow-hidden border-b border-border bg-background">
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
          <div className="absolute inset-0 bg-gradient-to-b from-primary-soft/80 via-background to-background" />
          <div className="absolute inset-0 opacity-60 [background-image:linear-gradient(hsl(var(--border))_1px,transparent_1px),linear-gradient(90deg,hsl(var(--border))_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_60%_55%_at_75%_10%,#000,transparent)]" />
        </div>

        <div className="container-custom relative py-9 md:py-12">
          <div className={extras?.imageUrl ? "grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-center lg:gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]" : ""}>
            <div className="min-w-0">
              <nav aria-label="Breadcrumb" className="mb-5 text-[13px] text-muted-foreground">
                <Link href="/mbbs-india" className="hover:text-foreground hover:underline">MBBS India</Link>
                <span className="mx-2 text-border" aria-hidden="true">/</span>
                {stateSlug && college.state ? (
                  <>
                    <Link href={`/mbbs-india/${stateSlug}`} className="hover:text-foreground hover:underline">
                      MBBS in {college.state}
                    </Link>
                    <span className="mx-2 text-border" aria-hidden="true">/</span>
                  </>
                ) : null}
                <Link href="/mbbs-india/colleges" className="hover:text-foreground hover:underline">Colleges</Link>
              </nav>

              <h1 className="font-heading max-w-[22ch] text-[clamp(1.8rem,4vw,2.9rem)] font-extrabold leading-[1.07] tracking-[-0.03em] text-foreground [text-wrap:balance]">
                {collegeHeadline(s)}
              </h1>
              {s.official !== s.short && <p className="mt-2.5 max-w-[70ch] text-[14px] text-muted-foreground">{s.official}</p>}
              <ReviewedBy />
              {where && <p className="mt-2 text-[15px] font-medium text-foreground">{where}</p>}
              {pgPage && (
                <p className="mt-2 text-[14px]">
                  <Link href={`/md-ms-india/colleges/${pgPage.slug}`} className="font-semibold text-primary-strong hover:underline">
                    MD/MS at {s.short}: seats, fees and stipend →
                  </Link>
                </p>
              )}
            </div>

            {extras?.imageUrl && (
              <div className="relative min-w-0">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[1.75rem] border border-border bg-surface-3 shadow-lift">
              {/* The hero photo is the LCP on a phone. "55vw" under 640px makes a 2.6x phone fetch the 640px file (72 KB at
                  quality 60) instead of 1080px; PSI mobile had it at 114 KB and LCP 4.7–5.2 s (2026-11-14). */}
              <Image src={extras.imageUrl} alt={`${college.name} campus`} fill priority fetchPriority="high" quality={60} sizes="(min-width: 1280px) 26rem, (min-width: 1024px) 24rem, (min-width: 640px) 90vw, 55vw" className="object-cover" />
              <PhotoCredit
                subject={college.name}
                attribution={extras?.imageAttribution}
                license={extras?.imageLicense}
                tone="chip"
                className="absolute right-2.5 top-2.5"
              />
            </div>
              </div>
            )}
          </div>

          <CollegeGlance s={s} />
        </div>
      </header>

      <div className="container-custom py-10 md:py-14">
        {/* ---------------- your chance, straight under the summary ---------------- */}
        <CollegeRankCheck collegeName={s.short} course={predictorCourse} slug={college.slug} wide />
        {/* The channel near the top (2026-10-23): the full card sits far down, past where most read. */}
        <TelegramStrip placement="college_ug_top" className="mt-4" />

        {/* ---------------- the headline facts ---------------- */}
        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Courses{latestYear ? ` · ${latestYear} counselling` : ""}
            </div>
            <div className="tnum mt-1 text-3xl font-extrabold text-foreground">{courses.length || "—"}</div>
            <p className="mt-1 truncate text-[12px] text-muted-foreground">{courses.join(", ") || "—"}</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Seat options
            </div>
            <div className="tnum mt-1 text-3xl font-extrabold text-foreground">{num(cutoffs.length || null)}</div>
            <p className="mt-1 truncate text-[12px] text-muted-foreground">
              {quotas.length
                ? `${quotas.length} quota${quotas.length === 1 ? "" : "s"}: ${quotas.slice(0, 3).join(", ")}`
                : "Course × quota × category"}
            </p>
          </div>
        </section>

        {/* ---------------- the official fees, seat by seat ---------------- */}
        <MbbsFees fees={fees} name={s.short} course={courseLabel} />
        {courseLabel === "MBBS" && <MbbsFeeCue slug={stateSlug} className="mt-4" />}

        {/* ---------------- NMC's own record ---------------- */}
        <NmcRecord nmc={nmc} level="ug" />

        {bands.length > 0 && (
          <div className="mt-8">
            <CutoffBands
              rows={bands}
              collegeName={college.name}
              level="ug"
              others={otherSeats(cutoffs, bands)}
              hub={courseLabel === "MBBS" && cutState ? { href: ugCutPath(cutState.slug), label: `NEET cut off for MBBS in ${cutState.name}` } : undefined}
              ctaHref={`/neet-college-predictor?course=${predictorCourse}`}
            />
          </div>
        )}

        {/* ---------------- how admission works, and your chance ---------------- */}
        <section className="mt-8">
          <div className="rounded-2xl border border-border bg-surface-2 p-6">
            <h2 className="font-heading text-xl font-bold text-foreground">How admission here works</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-[14.5px] leading-relaxed text-muted-foreground">
              {counsellings.length > 0 && (
                <li>
                  Seats are allotted through{" "}
                  <b className="text-foreground">{counsellings.slice(0, 3).join(", ")}</b>
                  {counsellings.length > 3 ? ` and ${counsellings.length - 3} more` : ""}.
                </li>
              )}
              {quotas.length > 0 && (
                <li>
                  Quotas published: <b className="text-foreground">{quotas.slice(0, 6).join(", ")}</b>
                  {quotas.length > 6 ? ` and ${quotas.length - 6} more` : ""} — each closes at a very different
                  rank and fee.
                </li>
              )}
              <li>
                Your chance depends on your rank, category, domicile and the round. Later rounds often reach much
                further than round 1 — which is where families lose a seat by freezing too early.
              </li>
            </ul>
          </div>
        </section>

        <div className="mt-12">
          <ExpertPlaybook bare kind="college_ug" name={s.short} placement="college_ug" />
        </div>

        <div className="mt-12">
          <CounsellorEdge compact />
        </div>

        <TelegramJoin placement="college_ug" bare className="mt-6" />

        {/* ---------------- similar colleges ---------------- */}
        {similar.length > 0 && (
          <section className="mt-12">
            <h2 className="font-heading text-xl font-bold text-foreground">
              Other {courseLabel} colleges{college.state ? ` in ${college.state}` : ""}
            </h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {similar.map((s) => (
                <Link
                  key={s.slug}
                  href={`/mbbs-india/colleges/${s.slug}`}
                  className="rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/40"
                >
                  <div className="font-semibold text-foreground">{s.name}</div>
                  <div className="mt-0.5 text-[13px] text-muted-foreground">{s.state ?? "—"}</div>
                </Link>
              ))}
            </div>
            <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[14px]">
              {stateSlug && college.state && (
                <Link href={`/mbbs-india/${stateSlug}`} className="font-semibold text-primary hover:underline">
                  All MBBS colleges in {college.state}
                </Link>
              )}
              <Link href={courseLabel === "BDS" ? "/bds-india" : ugCutPath(cutState?.slug)} className="font-semibold text-primary hover:underline">
                {courseLabel === "BDS" ? "BDS cutoff and colleges in India" : cutState ? `NEET cut off for MBBS in ${cutState.name}` : "NEET UG cutoff by category"}
              </Link>
            </p>
          </section>
        )}

        <CollegeFaq faqs={faqs} />
      </div>

    </main>
  );
}

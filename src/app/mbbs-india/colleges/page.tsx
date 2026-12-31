import { Metadata } from "next";
import CollegesPageClient from "@/components/mbbs/CollegesPageClient";
import { getMbbsStates, getUgColleges, getMediaAssets, resolveMetadata } from '@/lib/content';
import { getNmcUgIndex } from '@/lib/nmcData';
import { getLiveFigures } from '@/lib/liveFigures';
import StructuredData, { breadcrumb } from "@/components/seo/StructuredData";
import { jsonLd as toJsonLd } from "@/lib/jsonLd";
import AllCollegesIndex from "@/components/colleges/AllCollegesIndex";
import TopCue from "@/components/top/TopCue";
import MbbsFeeCue from "@/components/fees/MbbsFeeCue";

/**
 * Metadata the admin can override per route (Admin -> Search & sharing).
 * Blank admin values fall through to the defaults below.
 */
export async function generateMetadata(): Promise<Metadata> {
  return resolveMetadata('/mbbs-india/colleges', {
    title: "MBBS Colleges in India 2026 | Government & Private Medical Colleges",
    description: "Complete list of all NMC-recognized MBBS colleges in India. Browse government and private medical colleges state-wise. NEET-based admissions guide for 2026.",
    keywords: ([
    "MBBS colleges India",
    "government medical colleges",
    "private medical colleges",
    "NEET UG colleges",
    "medical college list India",
  ]).join(', '),
  });
}


/**
 * The college list changes when someone runs the import or edits a row in the
 * admin — not between page views. Rebuilding all 1,727 rows on every request
 * cost seconds for data that is identical each time, so the page is cached for
 * ten minutes. Copy that the admin edits often lives on other pages, which
 * stay per-request fresh.
 */
export const revalidate = 600;

export default async function CollegesPage() {
  // Fetch hero images server-side
  const heroKeys = ['college_aiims', 'college_campus_1', 'college_campus_2', 'college_campus_3'];

  try {
    // One round trip for the images and one each for the lists, all in
    // parallel. Fetching the four hero images one at a time in a loop was
    // costing four sequential trips through the tunnel on every request.
    const [mediaList, statesRaw, collegesRaw, nmc, live] = await Promise.all([
      getMediaAssets(),
      getMbbsStates(),
      getUgColleges(),
      getNmcUgIndex(),
      getLiveFigures(),
    ]);
    const figures = live.govt_mbbs_fee && live.private_mbbs_state_fee && live.private_mbbs_mgmt_fee
      ? {
          govtFee: live.govt_mbbs_fee,
          stateFee: live.private_mbbs_state_fee,
          stateMedian: live.private_mbbs_state_fee_median ?? '',
          mgmtFee: live.private_mbbs_mgmt_fee,
          mgmtMedian: live.private_mbbs_mgmt_fee_median ?? '',
          nriMedian: live.private_mbbs_nri_fee_median ?? '',
        }
      : undefined;

    // Carry the credit with each backdrop: three of these four are CC BY-SA,
    // which requires the photographer to be named wherever the picture appears.
    const byKey = new Map(mediaList.map((m) => [m.media_key, m]));
    const heroImages = heroKeys
      .map((k) => byKey.get(k))
      .filter((m) => m?.image_url && m.image_url !== 'none')
      .map((m) => ({
        src: m!.image_url!,
        subject: m!.subject,
        credit: m!.attribution,
        license: m!.license,
      }));

    // Deemed universities have their own page, so they are excluded here.
    // NMC's register fills what the CMS never curated (2026-10-18): ownership for every
    // matched college, and the approved intake, which is current where the CMS figure is
    // not. A curated type still wins — it can say "Deemed", which NMC files as Private.
    const colleges = collegesRaw
      .filter((c) => !(c.collegeType ?? '').toLowerCase().includes('deemed'))
      .map((c) => {
        const x = nmc[c.slug];
        // A college verified as deemed (MCC's deemed counselling + a second source) says so even where the CMS says Private.
        return x ? { ...c, collegeType: x.management === 'Deemed' ? 'Deemed' : c.collegeType ?? x.management, intake: x.seats ?? c.intake } : c;
      });

    const byState = new Map<string, typeof colleges>();
    for (const c of colleges) {
      if (!c.state) continue;
      const list = byState.get(c.state);
      if (list) list.push(c);
      else byState.set(c.state, [c]);
    }

    // Every state the colleges actually sit in, not only the ones with a CMS
    // page — otherwise a state with colleges but no CMS row disappears.
    const cmsState = new Map((statesRaw ?? []).map((st) => [st.name, st]));
    const stateNames = Array.from(
      new Set([...Array.from(byState.keys()), ...(statesRaw ?? []).map((st) => st.name)]),
    ).sort();

    const isGovernment = (t: string | null) => {
      const v = (t ?? '').toLowerCase();
      return v.includes('govt') || v.includes('government') || v === 'central' || v === 'aiims';
    };

    const statesData = stateNames
      .map((name) => {
        const stateColleges = byState.get(name) ?? [];
        const cms = cmsState.get(name);
        return {
          name,
          slug: cms?.slug ?? name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          govtColleges: stateColleges.filter((c) => isGovernment(c.collegeType)).length,
          // Only colleges we actually know are private. Counting the unknown
          // ones here is how every uncurated government college ended up
          // tallied as private.
          privateColleges: stateColleges.filter(
            (c) => c.collegeType != null && !isGovernment(c.collegeType),
          ).length,
          // Only what the cards render; the order is already applied above.
          //
          // The photograph used to be left out entirely because the CMS table
          // held none. It holds 45 now, so it is sent — but only on the rows
          // that have one, which is a few hundred bytes rather than three
          // nulls on each of 1,727 colleges. This page already ships the whole
          // country at once (see "Known gaps" in CLAUDE.md) and should not be
          // made heavier for fields nobody has filled in.
          colleges: stateColleges.map((c) => ({
            slug: c.slug,
            name: c.name,
            city: c.city ?? '',
            type: (c.collegeType == null
              ? 'unknown'
              : isGovernment(c.collegeType)
                ? 'govt'
                : 'private') as 'govt' | 'private' | 'unknown',
            intake: c.intake,
            establishedYear: c.establishedYear,
            universityName: c.universityName ?? '',
            ...(c.imageUrl
              ? {
                  imageUrl: c.imageUrl,
                  imageAttribution: c.imageAttribution,
                  imageLicense: c.imageLicense,
                }
              : {}),
          })),
        };
      })
      .filter((s) => s.colleges.length > 0);

    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: "MBBS Colleges in India",
      // The JSON-LD describes the page as built, so it uses the shipped copy
      // rather than whatever the admin may have overridden in the meta tag.
      description:
        "Complete list of all NMC-recognized MBBS colleges in India. Browse government and private medical colleges state-wise. NEET-based admissions guide for 2026.",
      publisher: {
        "@type": "Organization",
        name: "AdmissionHands",
      },
    };

    return (
      <main className="min-h-screen bg-background text-foreground transition-colors duration-200">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: toJsonLd(jsonLd) }}
        />
        <StructuredData data={breadcrumb([{ name: "Home", path: "/" }, { name: "MBBS in India", path: "/mbbs-india" }, { name: "MBBS colleges", path: "/mbbs-india/colleges" }])} />

        {statesData.length === 0 ? (
          <div className="container-custom py-20 text-center text-zinc-500 font-bold">
            No colleges available at the moment. Please check back later.
          </div>
        ) : (
          <CollegesPageClient states={statesData} heroImages={heroImages} figures={figures} />
        )}
        <div className="container-custom pt-10">
          <div className="grid gap-3 lg:grid-cols-2">
            <MbbsFeeCue />
            <TopCue />
          </div>
        </div>
        <AllCollegesIndex level="ug" className="py-12" />
      </main>
    );
  } catch (err) {
    console.error("Exception fetching colleges:", err);
    return (
      <div className="min-h-screen pt-24 pb-12 flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 bg-background">
        <p className="text-xl font-bold">An unexpected error occurred while loading data.</p>
      </div>
    );
  }
}

import type { Metadata } from "next";
import { MapPin, Phone, Star, Navigation, Clock } from "lucide-react";
import Link from "@/components/ui/Link";
import { getContactInfo, resolveMetadata } from "@/lib/content";
import { pageCopy, pageHeroImage } from "@/lib/pageCopy";
import { fitTitle, fitDescription } from "@/lib/seoTitle";
import { CONTACT_INFO, OFFICE } from "@/lib/constants";
import { LazyMap } from "@/components/ui/LazyMap";
import { counsellingYear } from "@/lib/counselStates";
import { cityPagePath } from "@/lib/cityQueries";
import DataHero from "@/components/hero/DataHero";
import SectionHead from "@/components/ui/SectionHead";
import ExpertPromise from "@/components/counsel/ExpertPromise";
import RefundPromise from "@/components/counsel/RefundPromise";
import { FaqList } from "@/components/counsel/CounselBlocks";
import LeadCapture from "@/components/lead/LeadCapture";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import StructuredData, { breadcrumb, faqPage, webPage } from "@/components/seo/StructuredData";
import counsellors from "@/data/counsellors.json";

/**
 * NEET PG counsellor in Noida & Delhi NCR (2026-12-08, owner: "noida ka best counsellor, delhi ka best counsellor,
 * trustable counsellor … target karke upar lao, google + ai dono"). Search Console had shown us almost nowhere for these
 * (90 days: "best neet pg counsellor in delhi" 4 impressions at #27, "admission counsellor in noida" 1 at #28) while
 * Google's autocomplete offers "neet pg counsellor noida", "best neet pg counsellor in delhi", "top neet pg counsellor in
 * delhi", "neet pg counsellor near me". One page, built on the one real office (the Google Business Profile's place),
 * never a page per city: Delhi, Noida, Ghaziabad, Gurugram and Faridabad are served from that office. The "best" questions
 * are answered with what a family can check, never a self-awarded "best". Words: Admin → Content → "Page: NEET PG
 * counsellor in Noida & Delhi NCR".
 */

const PATH = "/neet-pg-counsellor-noida-delhi";
const SITE = "https://www.admissionhands.com";
/** The office's place, as the Google Business Profile's map embed gives it (the same embed as /know-us). */
const GEO = { lat: 28.5742522, lng: 77.3540636 };
const MAP_EMBED =
  "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1751.5!2d77.3540636!3d28.5742522!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x390ce5c62016fac3%3A0xd6bf34682e7acb88!2sAdmission%20Hands!5e0!3m2!1sen!2sin!4v1760918400000!5m2!1sen!2sin";
const CITIES: [string, string][] = [
  ["delhi", "Delhi"],
  ["noida", "Noida & Greater Noida"],
  ["ghaziabad", "Ghaziabad"],
  ["gurugram", "Gurugram"],
  ["faridabad", "Faridabad"],
];

type Counsellor = { slug: string; name: string; title: string; photo?: string; phone: string };

const address = () => `${OFFICE.street}, ${OFFICE.locality}, ${OFFICE.region} ${OFFICE.postalCode}`;

async function copy() {
  const team = await pageCopy("page.services.figures");
  return pageCopy("page.counsel_ncr", {
    year: counsellingYear(),
    years: team.years,
    students: team.students,
    hours: OFFICE.hoursShort,
    address: address(),
  });
}

export async function generateMetadata(): Promise<Metadata> {
  const c = await copy();
  return resolveMetadata(PATH, {
    title: fitTitle(c.seo_title, "NEET PG Counsellor in Noida & Delhi NCR"),
    description: fitDescription(c.seo_description),
    keywords:
      "NEET PG counsellor in Noida, NEET PG counsellor in Delhi, best NEET PG counsellor in Delhi, NEET PG counselling Delhi NCR, NEET PG counsellor near me, medical admission counsellor Noida",
  });
}

const lines = (v: string) =>
  v
    .split("\n")
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter((x) => x[0] && x[1]);

export default async function NcrCounsellor() {
  const year = counsellingYear();
  const [c, team, contact, heroImage, cityPaths] = await Promise.all([
    copy(),
    pageCopy("page.services.figures"),
    getContactInfo().catch(() => null),
    pageHeroImage("page.counsel.ncr.hero", "page.counsel.hero"),
    Promise.all(CITIES.map(async ([slug, name]) => ({ name, href: await cityPagePath(slug).catch(() => null) }))),
  ]);
  const phone = contact?.phoneNumber || CONTACT_INFO.phone;
  const waNumber = (contact?.whatsappNumber || CONTACT_INFO.whatsapp).replace(/\D/g, "");
  const wa = `https://wa.me/${waNumber}?text=${encodeURIComponent("Hello AdmissionHands, I want NEET PG counselling and would like to visit your Noida office. My rank: , category: , state: ")}`;
  const where = lines(c.where_items.split("{year}").join(String(year)));
  const faqs = lines(c.faqs).map(([question, answer]) => ({ question, answer }));
  const cities = cityPaths.filter((x): x is { name: string; href: string } => !!x.href);

  return (
    <main className="min-h-screen bg-background">
      <StructuredData
        data={[
          breadcrumb([
            { name: "Home", path: "/" },
            { name: "Counselling", path: "/counselling" },
            { name: "Noida & Delhi NCR", path: PATH },
          ]),
          webPage({ name: c.seo_title, description: c.seo_description, path: PATH }),
          {
            "@context": "https://schema.org",
            "@type": ["Organization", "ProfessionalService"],
            // The same node as the homepage's Organization: one business, one office.
            "@id": `${SITE}/#organization`,
            name: "AdmissionHands",
            url: SITE,
            telephone: phone,
            address: {
              "@type": "PostalAddress",
              streetAddress: OFFICE.street,
              addressLocality: OFFICE.locality,
              addressRegion: OFFICE.region,
              postalCode: OFFICE.postalCode,
              addressCountry: OFFICE.country,
            },
            geo: { "@type": "GeoCoordinates", latitude: GEO.lat, longitude: GEO.lng },
            hasMap: CONTACT_INFO.google,
            openingHoursSpecification: { "@type": "OpeningHoursSpecification", dayOfWeek: OFFICE.days, opens: OFFICE.opens, closes: OFFICE.closes },
            areaServed: ["Noida", "Greater Noida", "Delhi", "Ghaziabad", "Gurugram", "Faridabad", "India"].map((name) => ({ "@type": "Place", name })),
            knowsAbout: ["NEET PG counselling", "MCC All India Quota counselling", "State PG medical counselling", "MD/MS admission", "DNB admission"],
          },
          ...(faqs.length ? [faqPage(faqs)] : []),
        ]}
      />
      <DataHero
        crumbs={[{ label: "Home", href: "/" }, { label: "Counselling", href: "/counselling" }, { label: "Noida & Delhi NCR" }]}
        eyebrow={c.eyebrow}
        title={c.title}
        accent={c.accent}
        subtitle={c.subtitle}
        stats={[
          { label: "years of counselling", value: team.years },
          { label: "students guided", value: team.students },
          { label: "open", value: "10 AM – 10 PM" },
        ]}
        cta={{ label: "Check your colleges free", href: "/neet-college-predictor?course=pg" }}
        telegram="hero_counsel_ncr"
        image={heroImage}
        topic="map"
      />

      <section className="container-custom py-10 md:py-14" id="visit">
        <SectionHead icon="map" title={c.visit_title} />
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-6">
            <p className="flex gap-3 text-[15px] leading-relaxed text-foreground">
              <MapPin className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              <span>
                <b className="font-semibold">AdmissionHands</b>
                <br />
                {address()}
              </span>
            </p>
            <p className="mt-3 flex gap-3 text-[15px] text-foreground">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              <span>{OFFICE.hoursLabel}</span>
            </p>
            <p className="mt-4 text-[14.5px] leading-relaxed text-muted-foreground">{c.visit_note}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={wa}
                target="_blank"
                rel="noopener"
                data-placement="ncr_visit_wa"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
              >
                <WhatsAppIcon className="h-4 w-4" /> WhatsApp
              </a>
              <a
                href={`tel:${phone}`}
                data-placement="ncr_visit_call"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary-strong px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
              >
                <Phone className="h-4 w-4" aria-hidden="true" /> Call {phone.replace(/^\+91/, "+91 ")}
              </a>
              <a
                href={CONTACT_INFO.google}
                target="_blank"
                rel="noopener"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-foreground hover:border-primary"
              >
                <Navigation className="h-4 w-4" aria-hidden="true" /> {c.directions}
              </a>
            </div>
            {c.reviews && (
              <p className="mt-4 text-[14px]">
                <a href={CONTACT_INFO.google} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 font-semibold text-primary-strong hover:underline dark:text-primary">
                  <Star className="h-4 w-4" aria-hidden="true" /> {c.reviews}
                </a>
              </p>
            )}
          </div>
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <LazyMap
              title="AdmissionHands office, Sector 32, Noida, on Google Maps"
              src={MAP_EMBED}
              href={CONTACT_INFO.google}
              className="h-[320px] w-full lg:h-full lg:min-h-[320px]"
            />
          </div>
        </div>
      </section>

      <section className="container-custom pb-10 md:pb-14" id="team">
        <SectionHead icon="people" title={c.team_title} />
        <p className="mt-2 max-w-3xl text-[15px] text-muted-foreground">{c.team_intro}</p>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(counsellors as Counsellor[]).map((p) => (
            <li key={p.slug} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4">
              {p.photo ? (
                // eslint-disable-next-line @next/next/no-img-element -- a static file in public/card, already sized
                <img src={`/card/${p.photo}`} alt={p.name} width={64} height={64} loading="lazy" className="h-16 w-16 shrink-0 rounded-full object-cover" />
              ) : (
                <span aria-hidden="true" className="font-heading inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-brand text-[18px] font-extrabold text-white">
                  {p.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="font-heading font-bold text-foreground">{p.name}</p>
                <p className="text-[13.5px] text-muted-foreground">{p.title}</p>
                <Link href={`/team#${p.slug}`} className="text-[13.5px] font-semibold text-primary-strong hover:underline dark:text-primary">
                  Profile
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {where.length > 0 && (
        <section className="container-custom pb-10 md:pb-14" id="counselling">
          <SectionHead icon="branch" title={c.where_title} />
          <p className="mt-2 max-w-3xl text-[15px] text-muted-foreground">{c.where_intro}</p>
          <ul className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {where.map(([who, text, words, href]) => (
              <li key={who} className="rounded-2xl border border-border bg-card p-5">
                <p className="font-heading font-bold text-foreground">{who}</p>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted-foreground">{text}</p>
                {words && href?.startsWith("/") && (
                  <Link href={href} className="mt-3 inline-block text-[14px] font-semibold text-primary-strong hover:underline dark:text-primary">
                    {words} →
                  </Link>
                )}
              </li>
            ))}
          </ul>
          {cities.length > 0 && (
            <div className="mt-6">
              <h3 className="font-heading text-lg font-bold text-foreground">{c.colleges_title}</h3>
              <p className="mt-2 flex flex-wrap gap-2">
                {cities.map((x) => (
                  <Link key={x.href} href={x.href} className="rounded-full border border-border bg-card px-3 py-1.5 text-[14px] font-medium text-foreground hover:border-primary">
                    {x.name}
                  </Link>
                ))}
              </p>
            </div>
          )}
        </section>
      )}

      <ExpertPromise variant="state" placement="counsel_ncr" stateName="Delhi NCR" />
      <RefundPromise variant="full" placement="counsel_ncr" />
      {faqs.length > 0 && <FaqList title={c.faq_title} faqs={faqs} />}
      <LeadCapture level="pg" source="Noida & Delhi NCR counsellor page" title={c.lead_title} body={c.lead_body} withForm />
    </main>
  );
}

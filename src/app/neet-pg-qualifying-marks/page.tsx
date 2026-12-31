import type { Metadata } from "next";
import { CheckCircle2, Phone } from "lucide-react";
import Link from "@/components/ui/Link";
import { fitDescription, fitTitle } from "@/lib/seoTitle";
import { getContactInfo, resolveMetadata } from "@/lib/content";
import { CONTACT_INFO } from "@/lib/constants";
import { pageCopy, pageHeroImage } from "@/lib/pageCopy";
import { getScoreTables, type ScoreTable } from "@/lib/scoreRank";
import { NEET_PG_QUALIFYING, type QualifyingNotice } from "@/lib/neetPgQualifying";
import { getQualifyingNotices, withLoweredCopy } from "@/lib/neetPgQualifyingLive";
import { getCutReduction } from "@/lib/cutoffReduction";
import { getAfterReduction } from "@/lib/cutoffReductionSeats";
import { hinglishFaqs } from "@/lib/hinglishFaq";
import StructuredData, { breadcrumb, faqPage, webPage } from "@/components/seo/StructuredData";
import DataHero from "@/components/hero/DataHero";
import SectionHead from "@/components/ui/SectionHead";
import DataPageEnd from "@/components/lead/DataPageEnd";
import { FaqList, LinkCards } from "@/components/counsel/CounselBlocks";
import ExpertPromise from "@/components/counsel/ExpertPromise";
import QuickPgForm from "@/components/lead/QuickPgForm";
import RefundPromise from "@/components/counsel/RefundPromise";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import EligibilityCheck from "@/components/reduction/EligibilityCheck";
import ReadinessCheck from "@/components/reduction/ReadinessCheck";
import RevisedMarks from "@/components/reduction/RevisedMarks";

/**
 * /neet-pg-qualifying-marks (2026-12-02, owner: "not eligible candidates jo eligible hona chahte hai unke liye personalised
 * counselling + expert seat strategy & analysis + college fee … targeting karo"). Demand checked first: "neet pg 2026
 * qualifying marks" (+ for general / obc / sc, reduced, pdf), "neet pg counselling eligibility criteria 2026", "passing marks",
 * "200 / 250 marks", "neet pg direct admission", "failed / not qualified" — they landed on /neet-pg-cutoff (closing ranks) at
 * #7–10. This page answers them and speaks to the candidate below the marks: an honest plan (personal counselling, seat
 * strategy for the rank band, fee terms with college offices where the college offers them, documents), never a promise
 * of eligibility or a seat, and the rule that no seat — management or NRI included — comes without qualifying.
 *
 * Order: hero (the marks) → did I qualify? → the marks, category wise (+ last year's lowering) → eligibility beyond the marks
 * → below the marks: the plan → readiness → no seat without qualifying (ExpertPromise's fraud block) → DataPageEnd → FAQ.
 */

const PATH = "/neet-pg-qualifying-marks";
const n = (v: number | null | undefined) => (v == null ? "—" : v.toLocaleString("en-IN"));

function atOrAbove(t: ScoreTable | undefined, score: number): number | null {
  if (!t) return null;
  const rows = t.rows.filter((r) => r.score >= score);
  return rows.length ? Math.max(...rows.map((r) => r.rankMax)) : null;
}

async function load() {
  const [red, tables, all] = await Promise.all([getCutReduction(), getScoreTables("pg").catch(() => [] as ScoreTable[]), getQualifyingNotices()]);
  const year = red.year;
  const ofYear = (y: number) => all.filter((x) => x.year === y);
  const result = ofYear(year).find((x) => /result/i.test(x.label)) ?? null;
  const lowered = ofYear(year).find((x) => /lower/i.test(x.label)) ?? null;
  const prevYear = [...new Set(NEET_PG_QUALIFYING.filter((x) => x.year < year && /lower/i.test(x.label)).map((x) => x.year))].sort((a, b) => b - a)[0] ?? year - 1;
  const prevResult = ofYear(prevYear).find((x) => /result/i.test(x.label)) ?? null;
  const prevLowered = ofYear(prevYear).find((x) => /lower/i.test(x.label)) ?? null;
  const t = tables.find((x) => x.year === year);
  const after = await getAfterReduction(prevYear).catch(() => null);
  // MCC's or NBEMS's word that no reduction has been decided yet (MCC's Notice No. 15 of 3 Dec 2026), while none is out.
  const adv = !lowered && !red.current.length ? red.advisories[0] ?? null : null;
  return { year, result, lowered, prevYear, prevResult, prevLowered, t, after, adv };
}

const advDay = (iso: string | null | undefined) =>
  iso ? new Date(`${iso}T12:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) : "";
type Loaded = Awaited<ReturnType<typeof load>>;

function tokensOf(d: Loaded) {
  const r = d.lowered ?? d.result;
  const row = (q: QualifyingNotice | null, i: number) => q?.rows[i] ?? null;
  const lowest = r ? Math.min(...r.rows.map((x) => x.score)) : null;
  const reachLowest = lowest != null ? atOrAbove(d.t, lowest) : null;
  return {
    year: d.year,
    date: r?.date ?? "",
    out_of: r?.outOf ?? "",
    gen: row(r, 0)?.score ?? "",
    gen_pct: row(r, 0)?.percentile ?? "",
    pwd: row(r, 1)?.score ?? "",
    pwd_pct: row(r, 1)?.percentile ?? "",
    res: row(r, 2)?.score ?? "",
    res_pct: row(r, 2)?.percentile ?? "",
    // The marks declared with the result, once {gen}/{pwd}/{res} are the lowered ones.
    o_gen: row(d.result, 0)?.score ?? "",
    o_pwd: row(d.result, 1)?.score ?? "",
    o_res: row(d.result, 2)?.score ?? "",
    o_date: d.result?.date ?? "",
    below_all: d.t && reachLowest != null ? n(d.t.ranked - reachLowest) : "",
    prev_year: d.prevYear,
    prev_date: d.prevLowered?.date ?? "",
    p_out_of: d.prevLowered?.outOf ?? d.prevResult?.outOf ?? "",
    p_gen_from: row(d.prevResult, 0)?.score ?? "",
    p_gen_to: row(d.prevLowered, 0)?.score ?? "",
    after_seats: d.after ? n(d.after.seats) : "",
    after_clinical: d.after ? n(d.after.clinical) : "",
  };
}

/** "Is 250 marks qualified in NEET PG 2026?" — answered from NBEMS's own marks, for the scores people type. */
function markFaqs(d: Loaded): { question: string; answer: string }[] {
  const r = d.lowered ?? d.result;
  if (!r) return [];
  return [200, 250].map((s) => {
    const ok = r.rows.filter((x) => s >= x.score).map((x) => x.category);
    const no = r.rows.filter((x) => s < x.score).map((x) => `${x.category} (${x.score})`);
    const by = d.lowered ? ` These are the revised marks in NBEMS's notice of ${d.lowered.date}.` : "";
    const answer = !ok.length
      ? `No: ${s} is below every category's NEET PG ${d.year} qualifying mark. The lowest is ${Math.min(...r.rows.map((x) => x.score))} out of ${r.outOf}.${d.lowered ? "" : " Your way into this year's counselling is a reduction of the qualifying percentile."}`
      : !no.length
        ? `Yes, in every category: ${s} is at or above each NEET PG ${d.year} qualifying mark.${by}`
        : `It depends on your category: ${s} qualifies ${ok.join(" and ")}, but not ${no.join(" or ")}, out of ${r.outOf}.${by}`;
    return { question: `Is ${s} marks qualified in NEET PG ${d.year}?`, answer };
  });
}

const pairs = (text: string) =>
  text
    .split("\n")
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter((x) => x.length >= 2 && x[0] && x[1] && !/\s{2}|\(\s|\s\)/.test(x[1]));

export async function generateMetadata(): Promise<Metadata> {
  const d = await load();
  const t = tokensOf(d);
  return resolveMetadata(PATH, {
    title: fitTitle(
      ...(d.lowered ? [`NEET PG Qualifying Marks ${d.year}: Revised, Category Wise`] : []),
      `NEET PG Qualifying Marks ${d.year}: Category Wise & Eligibility`,
      `NEET PG ${d.year} Qualifying Marks: Category Wise`,
      `NEET PG Qualifying Marks ${d.year}`,
    ),
    description: fitDescription(
      ...(d.lowered
        ? [
            `NEET PG ${d.year} qualifying marks, revised by NBEMS on ${t.date}: General/EWS ${t.gen}, General PwBD ${t.pwd}, SC/ST/OBC ${t.res} out of ${t.out_of}. Earlier ${t.o_gen}, ${t.o_pwd}, ${t.o_res}.`,
            `NEET PG ${d.year} qualifying marks, now revised: General/EWS ${t.gen}, General PwBD ${t.pwd}, SC/ST/OBC ${t.res} out of ${t.out_of}. Earlier ${t.o_gen}, ${t.o_pwd}, ${t.o_res}.`,
          ]
        : []),
      `NEET PG ${d.year} qualifying marks: General/EWS ${t.gen}, General PwBD ${t.pwd}, SC/ST/OBC ${t.res} out of ${t.out_of}. Below them? What to do now, and why no seat comes without qualifying.`,
      `NEET PG ${d.year} qualifying marks: General/EWS ${t.gen}, General PwBD ${t.pwd}, SC/ST/OBC ${t.res} out of ${t.out_of}.`,
    ),
    keywords: `NEET PG qualifying marks ${d.year}, NEET PG ${d.year} qualifying marks for general, NEET PG qualifying marks for OBC, NEET PG qualifying marks for SC, NEET PG passing marks, NEET PG counselling eligibility criteria ${d.year}, NEET PG not qualified`,
  });
}

export default async function NeetPgQualifyingMarksPage() {
  const d = await load();
  const t = tokensOf(d);
  const low = d.lowered;
  const [c, red, heroImage, contact, quick, hinglish] = await Promise.all([
    pageCopy("page.pg_qualifying", { ...t, adv_by: d.adv?.by ?? "", adv_date: advDay(d.adv?.on) }).then((x) => withLoweredCopy(x, !!low)),
    pageCopy("page.pg_cut_reduction", { ...t, l_date: low?.date ?? "" }).then((x) => withLoweredCopy(x, !!low)),
    pageHeroImage("page.pg_qualifying.hero", "page.neet_pg_marks_rank.hero"),
    getContactInfo().catch(() => null),
    pageCopy("site.quick_form", { college: "Qualifying marks", topic: "Qualifying marks" }),
    hinglishFaqs(low ? "qualifying_low" : "qualifying", t).catch(() => []),
  ]);
  const r = d.lowered ?? d.result;
  const waNumber = (contact?.whatsappNumber || CONTACT_INFO.whatsapp).replace(/\D/g, "");
  const phone = contact?.phoneNumber || CONTACT_INFO.phone;
  const wa = (text: string) => `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;
  const formCopy = { name: quick.name, phone: quick.phone, rank: quick.rank, rank_hint: quick.rank_hint, button: quick.button, done: quick.done, privacy: quick.privacy };
  const below = (d.after ? pairs(c.below_points) : pairs(c.below_points).filter((x) => !/\{|reduction/i.test(x[0]))).map(([title, text]) => ({ title, text }));
  const elig = c.elig_points.split("\n").map((x) => x.trim()).filter(Boolean);
  const ready = pairs(red.ready_items).map(([q, fix]) => ({ q, fix }));
  const faqs = [...pairs(c.faq).map(([question, answer]) => ({ question, answer })), ...markFaqs(d), ...hinglish];
  const waBtn = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-accent px-5 text-[15px] font-bold text-accent-foreground hover:bg-accent/90";
  const callBtn = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-border bg-card px-5 text-[15px] font-semibold text-foreground hover:border-primary/40";

  const links = [
    { label: `NEET PG cut off reduction ${d.year}`, href: "/neet-pg-cut-off-reduction", note: "This year's status, and who got a seat after last year's" },
    { label: `NEET PG ${d.year} marks vs rank`, href: "/neet-pg-marks-vs-rank", note: "Every score with its rank, from NBEMS's result" },
    { label: "NEET PG cut off, branch wise", href: "/neet-pg-cutoff", note: "The rank each branch closed at, round by round" },
    { label: "Clinical branches at a low rank", href: "/neet-pg-low-score-clinical-branches", note: "Where low ranks were admitted, and how" },
    { label: "NEET PG documents", href: "/neet-pg-documents", note: "MCC's and each state's list" },
    { label: "Expert NEET PG counselling", href: "/counselling", note: "How we work, and how to choose a counsellor" },
  ];

  return (
    <main className="min-h-screen bg-background">
      <StructuredData
        data={[
          breadcrumb([
            { name: "Home", path: "/" },
            { name: "NEET PG cut off", path: "/neet-pg-cutoff" },
            { name: "Qualifying marks", path: PATH },
          ]),
          webPage({ name: `NEET PG ${d.year} qualifying marks`, description: c.subtitle, path: PATH }),
          ...(faqs.length ? [faqPage(faqs)] : []),
        ]}
      />

      <DataHero
        crumbs={[{ label: "Home", href: "/" }, { label: "NEET PG cut off", href: "/neet-pg-cutoff" }, { label: "Qualifying marks" }]}
        eyebrow={c.eyebrow}
        title={c.title}
        accent={c.accent}
        subtitle={c.subtitle}
        image={heroImage}
        topic="document"
        cta={{ label: c.cta, href: "#below" }}
        telegram="hero_pg_qualifying"
        source={c.source}
        insights={
          r
            ? [
                { icon: "authority" as const, label: c.tile_gen, value: `${r.rows[0].score}/${r.outOf}`, note: `${r.rows[0].percentile} percentile` },
                ...(r.rows[1] ? [{ icon: "authority" as const, label: c.tile_pwd, value: `${r.rows[1].score}/${r.outOf}`, note: `${r.rows[1].percentile} percentile` }] : []),
                ...(r.rows[2] ? [{ icon: "authority" as const, label: c.tile_res, value: `${r.rows[2].score}/${r.outOf}`, note: `${r.rows[2].percentile} percentile, incl. PwBD` }] : []),
                ...(t.below_all ? [{ icon: "people" as const, label: c.tile_below, value: String(t.below_all), note: c.tile_below_note }] : []),
              ]
            : []
        }
      />

      {/* ------------------------------------------------------- did I qualify? */}
      {r && (
        <section className="container-custom pt-10 md:pt-14" id="check">
          <EligibilityCheck
            year={d.year}
            outOf={r.outOf}
            cutoffs={r.rows.map((x) => ({ label: x.category, score: x.score }))}
            before={low && d.result ? d.result.rows.map((x) => x.score) : undefined}
            rows={(d.t?.rows ?? []).map((x) => [x.score, x.rankMin, x.rankMax] as [number, number, number])}
            waNumber={waNumber}
            copy={{
              title: c.check_title,
              intro: c.check_intro,
              score: c.check_score,
              category: c.check_category,
              button: c.check_button,
              eligible: c.check_eligible,
              below: c.check_below,
              rank: c.check_rank,
              pct: c.check_pct,
              pct_below: c.check_pct_below,
              cta_eligible: c.check_cta_eligible,
              cta_below: c.check_cta_below,
              wa_eligible: c.check_wa_eligible,
              wa_below: c.check_wa_below,
              note: c.check_note,
              ...(low ? { newly: c.check_newly_low, wa_newly: c.check_wa_newly_low } : {}),
            }}
          />
        </section>
      )}

      {/* ------------------------------------------------------- the marks, category wise */}
      {r && (
        <section className="container-custom pt-10 md:pt-14" id="marks">
          <SectionHead icon="chart" title={c.marks_title} intro={c.marks_intro} />
          {low && d.result ? (
            <div className="mt-5">
              <RevisedMarks
                lowered={low}
                result={d.result}
                reach={(s) => atOrAbove(d.t, s)}
                labels={{ category: red.rev_category, now: red.rev_now, before: red.rev_before, reach: red.rev_reach, more: red.rev_more }}
                caption={`NEET PG ${d.year}, marks out of ${low.outOf}`}
              />
              <p className="mt-2 text-[13px]">
                <a href={low.source} target="_blank" rel="noopener noreferrer" data-placement="qualifying_notice" className="mr-3 inline-block font-semibold text-primary-strong hover:underline dark:text-primary">
                  {red.rev_link}
                </a>
                <a href={d.result.source} target="_blank" rel="noopener noreferrer" className="inline-block font-semibold text-primary-strong hover:underline dark:text-primary">
                  {red.rev_link_result}
                </a>
              </p>
            </div>
          ) : (
          <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full min-w-[460px] text-left text-sm">
              <thead className="border-b border-border bg-surface-1 text-[12px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Category</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Percentile</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Marks (out of {r.outOf})</th>
                  {d.t && <th scope="col" className="px-4 py-3 text-right font-semibold">Candidates at or above</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {r.rows.map((x) => (
                  <tr key={x.category}>
                    <th scope="row" className="px-4 py-3 font-medium text-foreground">{x.category}</th>
                    <td className="tnum px-4 py-3 text-right text-muted-foreground">{x.percentile}</td>
                    <td className="tnum px-4 py-3 text-right font-semibold">{x.score}</td>
                    {d.t && <td className="tnum px-4 py-3 text-right">{n(atOrAbove(d.t, x.score))}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
          {d.prevLowered && d.prevResult && (
            <p className="mt-3 text-[13.5px] leading-relaxed text-muted-foreground">
              {c.prev_line}{" "}
              <Link href="/neet-pg-cut-off-reduction#history" className="font-semibold text-primary-strong hover:underline dark:text-primary">
                {c.prev_link} →
              </Link>
            </p>
          )}
          {c.pct_link && (
            <p className="mt-2 text-[13.5px] leading-relaxed">
              <Link href="/neet-pg-cut-off-reduction#percentile-marks" data-placement="qualifying_pct_link" className="font-semibold text-primary-strong hover:underline dark:text-primary">
                {c.pct_link} →
              </Link>
            </p>
          )}
        </section>
      )}

      {/* ------------------------------------------------------- eligibility beyond the marks */}
      {elig.length > 0 && (
        <section className="container-custom pt-10 md:pt-14" id="eligibility">
          <SectionHead icon="document" title={c.elig_title} />
          <ul className="mt-5 grid gap-3 md:grid-cols-2">
            {elig.map((x) => (
              <li key={x} className="flex gap-3 rounded-2xl border border-border bg-card p-4 text-[14.5px] leading-relaxed text-foreground">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                {x}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[12.5px] text-muted-foreground">
            {c.elig_note}{" "}
            <Link href="/neet-pg-documents" className="font-semibold text-primary-strong hover:underline dark:text-primary">
              Every document, authority by authority →
            </Link>
          </p>
        </section>
      )}

      {/* ------------------------------------------------------- below the marks: the plan */}
      <section className="container-custom pt-12 md:pt-16" id="below">
        <div className="grid gap-6 rounded-3xl border border-primary/20 bg-primary-soft/40 p-5 md:p-8 lg:grid-cols-[1.35fr_1fr]">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-wide text-primary-strong dark:text-primary">{c.below_eyebrow}</p>
            <h2 className="font-heading mt-2 text-[clamp(1.35rem,2.4vw,1.85rem)] font-extrabold leading-tight text-foreground">{c.below_title}</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{c.below_intro}</p>
            {d.adv && c.below_status && (
              <p className="mt-4 rounded-xl border border-border bg-card px-4 py-3 text-[14px] leading-relaxed text-foreground">
                {c.below_status}{" "}
                <Link href="/neet-pg-cut-off-reduction#latest" className="font-semibold text-primary-strong hover:underline dark:text-primary">
                  {c.below_status_link}
                </Link>
              </p>
            )}
            {below.length > 0 && (
              <ul className="mt-5 space-y-3">
                {below.map((x) => (
                  <li key={x.title} className="flex gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                    <div>
                      <p className="text-[15px] font-semibold text-foreground">{x.title}</p>
                      <p className="mt-0.5 text-[14px] leading-relaxed text-muted-foreground">{x.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={wa(c.below_wa_text)} target="_blank" rel="noopener noreferrer" data-placement="qualifying_below_wa" className={waBtn}>
                <WhatsAppIcon size={18} aria-hidden="true" /> {c.below_wa}
              </a>
              <a href={`tel:${phone}`} data-placement="qualifying_below_call" className={callBtn}>
                <Phone className="h-4 w-4" aria-hidden="true" /> {c.below_call}
              </a>
            </div>
          </div>
          <div className="self-start rounded-2xl border border-border bg-card p-5">
            <p className="font-heading text-[16px] font-bold text-foreground">{c.below_form}</p>
            <div className="mt-4">
              <QuickPgForm source="Qualifying marks page — below the cut off" waHref={wa(c.below_wa_text)} copy={formCopy} stacked formName="qualifying_below" />
            </div>
            <RefundPromise variant="strip" placement="qualifying_below" className="mt-4" />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------- readiness (the reduction page's six points) */}
      {ready.length > 0 && (
        <section className="container-custom pt-12 md:pt-16" id="ready">
          <ReadinessCheck
            items={ready}
            waNumber={waNumber}
            copy={{ title: red.ready_title, intro: red.ready_intro, result: red.ready_result, gaps: red.ready_gaps, all: red.ready_all, cta: red.ready_cta, wa: red.ready_wa }}
          />
        </section>
      )}

      {/* ------------------------------------------------------- no seat without qualifying (seat booking / direct admission) */}
      <div className="pt-12 md:pt-16" id="no-direct-admission">
        <ExpertPromise variant="fraud" placement="qualifying" />
      </div>

      <DataPageEnd
        telegram={{ placement: "pg_qualifying" }}
        playbook={{ kind: "cutoff", placement: "qualifying" }}
        lead={{ level: "pg", source: "Qualifying marks page", title: red.lead_title, body: red.lead_body }}
      />

      {faqs.length > 0 && <FaqList title={c.faq_title} faqs={faqs} />}

      <LinkCards title={c.links_title} links={links} />
    </main>
  );
}

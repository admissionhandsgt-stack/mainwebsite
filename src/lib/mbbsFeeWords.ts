/**
 * The figures the MBBS fee pages say in words (2027-01-01): one place for the hub, the state pages, the pages by kind of
 * seat and the deemed universities page. Every value is read from lib/mbbsFeeTables.ts; a figure that would speak for too
 * few colleges (`solid`) is left undefined, and the sentence or question naming it is dropped (lib/hinglishFaq filledLines).
 */
import { exactInr } from "@/lib/chance";
import {
  bandOf, bandText, courseTotal, endAt, getFeeBase, getFeeStatesUg, lakh, openFee, PER_WORDS, solid,
  type FeeBand, type FeeCollege, type FeeStatePage,
} from "@/lib/mbbsFeeTables";
import { andList } from "@/lib/topWords";
import type { TopType } from "@/lib/topColleges";

export type FeeTokens = Record<string, string | number | undefined>;

/** "₹18,000 a year" → "₹18,000 saal ki"; "₹… a year at X and Y" → "X aur Y, ₹… saal ki". */
export function hindi(t: string | undefined): string | undefined {
  if (!t) return undefined;
  const say = (x: string) => x.replace("a year", "saal ki").replace("a semester", "har semester ki").replace("for the course", "poore course ki");
  const m = t.match(/^(₹[\d,.]+ (?:a year|a semester|for the course)) at (.+)$/);
  return m ? `${m[2].replace(/^(\d+) colleges$/, "$1 colleges mein").replace(/ and (?=[A-Z])/g, " aur ")}, ${say(m[1])}` : say(t);
}
const withHindi = (t: FeeTokens): FeeTokens => {
  for (const [k, v] of Object.entries(t)) if (/_(fee|low|high|open|only|flat)$/.test(k) && typeof v === "string") t[`${k}_hi`] = hindi(v);
  return t;
};
const say = (b: FeeBand | null, any = false) => (b && (any || solid(b)) ? bandText(b, true) : undefined);

/** The band of the fee a seat outside the state quota costs: a management seat, or the college's one fee. */
export function openBand(list: FeeCollege[]): FeeBand | null {
  const xs = list.map(openFee).flatMap((x) => (x ? [x.fee] : [])).sort((a, b) => a - b);
  if (!xs.length) return null;
  const m = Math.floor(xs.length / 2);
  return { colleges: xs.length, of: list.length, lo: xs[0], hi: xs[xs.length - 1], median: xs.length % 2 ? xs[m] : (xs[m - 1] + xs[m]) / 2, per: "year", slab: null };
}

/** The short forms people type: "mbbs fees in up", "mp mbbs fees". */
const SHORT: Record<string, string> = { "Uttar Pradesh": "UP", "Madhya Pradesh": "MP" };
export const stateShort = (state: string) => SHORT[state] ?? state;

/** Does every private college here charge one fee, whoever the student is (Uttar Pradesh, Bihar, Haryana)? */
export const oneFee = (list: FeeCollege[]) => {
  const merit = list.flatMap((c) => c.lines.filter((l) => l.col === "merit" && !/^Minority/i.test(l.seat)));
  return merit.length > 0 && merit.every((l) => /^(All seats|Non-NRI)/i.test(l.seat)) && !list.some((c) => c.lines.some((l) => l.col === "management"));
};

export function stateTokens(p: FeeStatePage): FeeTokens {
  const of = (t: TopType) => p.sections.find((s) => s.type === t)?.colleges ?? [];
  const [gov, pvt, dmd] = [of("government"), of("private"), of("deemed")];
  const one = oneFee(pvt);
  const mgmt = bandOf(pvt, "management");
  const dee = p.deemed;
  const deeCol = bandOf(dmd, "management") ? "management" : "merit";
  const several = (b: FeeBand | null) => (solid(b) && b.colleges > 1 && b.lo !== b.hi ? b : null);
  const total = (b: FeeBand | null) => (solid(b) ? courseTotal(b) : undefined);
  return withHindi({
    state: p.state,
    state_hi: stateShort(p.state),
    session: p.session,
    colleges: p.colleges,
    official: p.official,
    official_of: p.official === p.colleges ? `all ${p.colleges}` : `${p.official} of its ${p.colleges}`,
    waiting: p.waiting.length === 1 ? "one" : p.waiting.length || undefined,
    govt: p.counts.government || undefined,
    private: p.counts.private || undefined,
    deemed: p.counts.deemed || undefined,
    govt_n: p.government?.colleges,
    govt_of: p.government ? (p.government.colleges === p.government.of ? `all ${p.government.of} of the state's` : `${p.government.colleges} of the state's ${p.government.of}`) : undefined,
    govt_fee: say(p.government),
    ...(one
      ? {
          one_fee: say(p.merit),
          one_lo: several(p.merit) ? exactInr(p.merit!.lo) : undefined,
          one_hi: several(p.merit) ? exactInr(p.merit!.hi) : undefined,
          one_low: pvt.length > 1 && solid(p.merit) ? endAt(pvt, "merit", "low") : undefined,
          total_one: total(p.merit),
        }
      : {
          merit_fee: solid(mgmt) ? say(p.merit) : undefined,
          merit_only: solid(mgmt) ? undefined : say(p.merit),
          only_low: !solid(mgmt) && pvt.length > 1 && several(p.merit) ? endAt(pvt, "merit", "low") : undefined,
          merit_low: pvt.length > 1 && solid(p.merit) ? endAt(pvt, "merit", "low") : undefined,
          total_merit: total(p.merit),
        }),
    private_fee: say(p.privateSeat),
    mgmt_fee: say(mgmt),
    mgmt_flat: solid(mgmt) && mgmt.colleges > 1 && mgmt.lo === mgmt.hi ? bandText(mgmt, true) : undefined,
    mgmt_low: several(mgmt) ? endAt(pvt, "management", "low") : undefined,
    mgmt_high: several(mgmt) ? endAt(pvt, "management", "high") : undefined,
    total_mgmt: total(mgmt),
    nri_fee: say(p.nri),
    nri_low: several(p.nri) ? endAt(pvt, "nri", "low") : undefined,
    deemed_fee: say(dee),
    deemed_low: several(dee) ? endAt(dmd, deeCol, "low") : undefined,
    total_govt: total(p.government),
    total_deemed: total(dee),
  });
}

/** The lowest fee a state's own seats cost at a private college: "₹18,150 a year in Andhra Pradesh". */
const lowQuota = (pvt: FeeCollege[]): FeeTokens => {
  const xs = pvt.flatMap((c) => c.lines.filter((l) => l.col === "merit" && l.yearly && /^State quota/i.test(l.seat)).map((l) => ({ v: l.yearly!, state: c.state })));
  const x = xs.sort((a, b) => a.v - b.v)[0];
  return x ? { low_quota: `${exactInr(x.v)} ${PER_WORDS.year} in ${x.state}`, low_quota_hi: `${x.state} mein ${exactInr(x.v)} saal ki` } : {};
};

/** Every figure the national pages name. */
export async function nationalFees() {
  const [{ colleges, session, updated }, states] = await Promise.all([getFeeBase(), getFeeStatesUg()]);
  const of = (t: TopType) => colleges.filter((c) => c.type === t);
  const [gov, pvt, dmd] = [of("government"), of("private"), of("deemed")];
  const paid = [...pvt, ...dmd];
  const byOpen = paid.flatMap((c) => { const o = openFee(c); return o ? [{ c, fee: o.fee }] : []; }).sort((a, b) => a.fee - b.fee || a.c.short.localeCompare(b.c.short));
  const at = (x: { c: FeeCollege; fee: number }) => `${x.c.short}${x.c.city && !x.c.short.includes(x.c.city) ? `, ${x.c.city}` : ""}`;
  const openStates = states
    .map((s) => ({ s, b: openBand(pvt.filter((c) => c.state === s.state)) }))
    .filter((x): x is { s: typeof x.s; b: FeeBand } => Boolean(x.b && x.b.colleges >= 3))
    .sort((a, b) => a.b.median - b.b.median);
  const govStates = states.filter((s) => solid(s.government) && s.government.colleges >= 3 && !s.government.slab && s.government.per === "year").sort((a, b) => a.government!.median - b.government!.median);
  const mgmtStates = states
    .flatMap((x) => (x.management && x.management.per === "year" && x.management.colleges >= 3 ? [{ s: x, b: x.management }] : []))
    .sort((a, b) => a.b.median - b.b.median);
  const inState = (s: (typeof govStates)[number] | undefined) => (s ? `${bandText(s.government!, true)} in ${s.state}` : undefined);
  const bands = {
    government: bandOf(gov, "merit"),
    merit: bandOf(pvt, "merit"),
    management: bandOf(pvt, "management"),
    nri: bandOf(pvt, "nri"),
    deemed: bandOf(dmd, "management"),
    deemedNri: bandOf(dmd, "nri"),
  };
  const tokens = withHindi({
    session,
    colleges: colleges.filter((c) => c.seats).length,
    official: colleges.filter((c) => c.lines.length).length,
    govt_n: gov.filter((c) => c.lines.length).length,
    govt_states: new Set(gov.filter((c) => c.lines.length).map((c) => c.state)).size,
    deemed: dmd.length,
    deemed_n: dmd.filter((c) => c.lines.length).length,
    govt_fee: say(bands.government, true),
    merit_fee: say(bands.merit, true),
    mgmt_fee: say(bands.management, true),
    nri_fee: say(bands.nri, true),
    deemed_fee: say(bands.deemed, true),
    nri_deemed: say(bands.deemedNri, true),
    nri_deemed_hi: hindi(say(bands.deemedNri, true)),
    mgmt_low: endAt(pvt, "management", "low", { state: true }),
    mgmt_high: endAt(pvt, "management", "high", { state: true }),
    nri_low: endAt(pvt, "nri", "low", { state: true }),
    deemed_low: endAt(dmd, "management", "low"),
    deemed_high: endAt(dmd, "management", "high"),
    low_open: byOpen[0] ? `${exactInr(byOpen[0].fee)} ${PER_WORDS.year} at ${at(byOpen[0])}` : undefined,
    // A state-quota seat at a private college can cost less than any seat open to the whole country.
    ...lowQuota(pvt),
    low_second: andList(byOpen.slice(1, 4).map((x) => `${at(x)} (${lakh(x.fee)})`)),
    under15: byOpen.filter((x) => x.fee < 15e5).length,
    cheap_mgmt: andList(mgmtStates.slice(0, 3).map((x) => `${x.s.state} (${lakh(x.b.median)})`)),
    cheap_states: andList(openStates.slice(0, 3).map((x) => `${x.s.state} (${lakh(x.b.median)})`)),
    cheap_govt: inState(govStates[0]),
    dear_govt: inState(govStates[govStates.length - 1]),
    total_govt: courseTotal(bands.government),
    total_merit: courseTotal(bands.merit),
    total_mgmt: courseTotal(bands.management),
    total_nri: courseTotal(bands.nri),
    total_deemed: courseTotal(bands.deemed),
  });
  return { tokens, bands, states, gov, pvt, dmd, lowest: byOpen.map((x) => x.c), session, updated };
}

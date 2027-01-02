import type { CopyTokens } from "@/lib/pageCopy";
import { stateShort } from "@/lib/mbbsFeeWords";
import { catOf, govBlock, hasCutPage, pvtBlock, roundsText, type CutBlock, type CutCategory, type UgStateCut } from "@/lib/ugStateCuts";

/** The live figures a state's cut off page names, as tokens for its words (Admin → Content → "Page: NEET cut off in one state"). */
const n = (v: number | null | undefined) => (v ? v.toLocaleString("en-IN") : undefined);
const join = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs[0]);
/** "EWS 31,125, OBC 29,803, SC 1,59,764 and ST 4,21,404". */
const listed = (cats: CutCategory[] | undefined, max = 6) => {
  const xs = (cats ?? []).filter((c) => c.main && c.label !== "General").slice(0, max);
  return xs.length >= 2 ? join(xs.map((c) => `${c.label} ${n(c.last)}`)) : undefined;
};

export function cutTokens(s: UgStateCut): CopyTokens {
  const gov = govBlock(s);
  const pvt = pvtBlock(s);
  const g = catOf(gov?.categories, "General");
  const p = catOf(pvt?.categories, "General");
  const a = catOf(s.aiq.map((c) => c), "General");
  const paid = s.mbbs.filter((b) => b.kind === "paid" && b.owner === "private").sort((x, y) => y.colleges - x.colleges || topOf(y).last - topOf(x).last)[0];
  const paidTop = paid && topOf(paid);
  return {
    state: s.name,
    short: stateShort(s.name),
    year: s.year ?? undefined,
    next_year: s.year ? s.year + 1 : undefined,
    rounds: roundsText(s.rounds),
    gov_n: g?.colleges,
    gov_gen: n(g?.last),
    gov_gen_r1: n(g?.r1),
    gov_mid: g?.middle?.replace(/[≈*]/g, "").trim() || undefined,
    gov_list: listed(gov?.categories),
    gov_all: listed(gov?.categories, 12),
    gov_ews: n(catOf(gov?.categories, "EWS")?.last),
    gov_obc: n(catOf(gov?.categories, "OBC")?.last),
    gov_sc: n(catOf(gov?.categories, "SC")?.last),
    gov_st: n(catOf(gov?.categories, "ST")?.last),
    pvt_n: p?.colleges,
    pvt_gen: n(p?.last),
    pvt_list: listed(pvt?.categories, 4),
    paid_name: paid && quotaName(paid.quota),
    paid_n: paidTop?.colleges,
    paid_last: n(paidTop?.last),
    aiq_year: s.aiqYear ?? undefined,
    aiq_n: a?.colleges,
    aiq_gen: n(a?.last),
    aiq_list: listed(s.aiq.filter((c) => c.main)),
  };
}

/** The states' cut offs as the hub names them: the furthest and the nearest General rank in government colleges. */
export function hubTokens(all: UgStateCut[]): CopyTokens {
  const own = tightFirst(all);
  const say = (xs: UgStateCut[]) => join(xs.map((s) => `${s.name} (${n(genLast(s))})`));
  const far = [...own].reverse();
  const open = all.flatMap((s) => { const g = catOf(s.aiq, "General"); return g ? [{ name: s.name, last: g.last }] : []; }).sort((a, b) => b.last - a.last);
  return {
    states: own.length >= 5 ? own.length : undefined,
    far_state: own.length >= 5 ? far[0].name : undefined,
    far_rank: own.length >= 5 ? n(genLast(far[0])) : undefined,
    far_next: own.length >= 5 ? say(far.slice(1, 4)) : undefined,
    near_list: own.length >= 5 ? say(own.slice(0, 3)) : undefined,
    aiq_states: open.length >= 5 ? open.length : undefined,
    aiq_far: open.length >= 5 ? join(open.slice(0, 3).map((x) => `${x.name} (${n(x.last)})`)) : undefined,
    aiq_near: open.length >= 5 ? join([...open].reverse().slice(0, 3).map((x) => `${x.name} (${n(x.last)})`)) : undefined,
  };
}
export const genLast = (s: UgStateCut) => catOf(govBlock(s)?.categories, "General")?.last ?? 0;
/** States with a page, the nearest General rank first. A state is a group of colleges, so its order gives away no college's. */
export const tightFirst = (all: UgStateCut[]) => all.filter(hasCutPage).sort((a, b) => genLast(a) - genLast(b));

/** A paid quota's own row: its general or only list. */
export const topOf = (b: CutBlock): CutCategory => catOf(b.categories, "General") ?? [...b.categories].sort((x, y) => y.colleges - x.colleges)[0];

/** The quota as the page heads it: the state's own words, without the source's prefixes. */
export const quotaName = (q: string) =>
  /^(Government|Private|KAR Govt Quota|Tel Govt-LOC.*|Pvt Govt Quota)$/.test(q)
    ? "State quota"
    : /School$/.test(q)
      ? "Government-school students' quota"
      : q.replace(/^(Karnataka|KAR|Tel)\s+/, "").replace(/^Mgmt-Cat /, "Management, category ").replace(/^Priv Seats-Min$/, "Private seats, minority").replace(/LOC$/, "local").replace(/UNR$/, "unreserved");

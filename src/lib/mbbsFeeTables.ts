/**
 * MBBS fees, college by college — `/mbbs-india/fees`, a page a state and a page a kind of seat (2027-01-01).
 *
 * Google's autocomplete holds more searches for MBBS fees than for any other subject we have data on (653 of the 3,034
 * suggestions of 31 Dec 2026: "mbbs private college fees in up 2026", "government medical college fees in rajasthan",
 * "low fees private mbbs college", "mbbs management quota fees in karnataka"), and Search Console showed us for 3% of
 * them: the official 2026-27 figures of 597 colleges sat on college pages, and no page listed a state's.
 *
 * The colleges are NMC's register (lib/topColleges.ts `getTopBase`), so a state's page is complete; a college without an
 * official 2026-27 fee is named in a table of its own with the listing's approximate bracket, never among the official
 * figures. A figure is printed for the seat it belongs to and in the period its notice gives: a semester's, a whole
 * course's or a period-not-stated fee is never turned into a year's, and no middle figure counts one. Server only.
 */
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { approxFee, exactFeeFor, exactInr, feeKind, isYearlyFee } from "@/lib/chance";
import { UG_LISTING_SLIP } from "@/lib/collegeQueries";
import { collegeName } from "@/lib/collegeName";
import { getMbbsStates } from "@/lib/content";
import { stateKey } from "@/lib/nmcSync";
import { getTopBase, TOP_TYPES, type TopType } from "@/lib/topColleges";
import { extractStateName } from "@/lib/stateQueries";

/** merit = the state-quota, All India or only seat; private = Karnataka's merit seat at a private college ("Private quota"). */
export type FeeCol = "merit" | "private" | "management" | "nri";
export const FEE_COLS: FeeCol[] = ["merit", "private", "management", "nri"];

export type FeePer = "year" | "semester" | "course";

export interface FeeLine {
  col: FeeCol;
  /** The seat as the notice names it: "State quota", "All seats", "Deemed/Paid quota". */
  seat: string;
  /** "₹18,00,268 /yr", "US$ 45,000 /yr", "₹9,86,000 a semester". */
  text: string;
  /** "≈ ₹43,19,244" beside a dollar fee. */
  approx: string | null;
  /** In rupees, for the period its notice gives; `per` is null where the notice does not say. */
  amount: number | null;
  per: FeePer | null;
  /** The amount when it is a year's — null for any other period, so nothing counts it as one. */
  yearly: number | null;
  /** What the figure covers, in a sentence. */
  note: string;
}
export interface FeeCollege {
  slug: string | null;
  short: string;
  city: string | null;
  state: string;
  type: TopType;
  /** NMC's approved MBBS seats; null for a college its register does not list yet. */
  seats: number | null;
  lines: FeeLine[];
  /** The listing's bracket, all kinds of seat together, where no official 2026-27 fee is out. */
  listed: string | null;
  sources: string[];
}
export interface FeeBand {
  colleges: number;
  /** The colleges of that kind in the list, with a fee or without. */
  of: number;
  lo: number;
  hi: number;
  median: number;
  per: FeePer;
  /** Most of these colleges charge the same seat by slab (Assam by family income, Uttarakhand by the bond): the ends. */
  slab: { lo: number; hi: number } | null;
}

const rowsOf = <T,>(r: unknown) => r as unknown as T[];

function colOf(seat: string, type: TopType): FeeCol {
  if (/^NRI/i.test(seat)) return "nri";
  if (/^Private quota/i.test(seat)) return "private";
  // A government college's institutional seats are ESIC's, kept for wards of insured persons.
  if (/^Institutional/i.test(seat)) return type === "government" ? "merit" : "management";
  if (/^(Management|Deemed)/i.test(seat)) return "management";
  return "merit";
}

const PER: Record<string, FeePer> = { "per year": "year", "first year": "year", "per semester": "semester", "whole course": "course" };

function noteOf(label: string | null, period: string | null): string {
  const { kind, detail } = feeKind(label);
  const own = /^as the college prints it$/i.test(detail ?? "")
    ? "As the college prints it"
    : kind === "tuition"
      ? `Tuition fee alone${detail ? `; ${detail}` : ""}`
      : detail
        ? detail.charAt(0).toUpperCase() + detail.slice(1)
        : "As printed in the notice";
  return period === "not stated" ? `${own}; the notice does not say for what period` : own;
}

export const getFeeBase = cache(unstable_cache(
  async (): Promise<{ colleges: FeeCollege[]; session: string; updated: string | null }> => {
    const [base, fees, listed] = await Promise.all([
      getTopBase(),
      db.execute(sql`
        SELECT i.slug, i.name, st.name AS state, i.ownership::text AS ownership, f.year, q.label AS seat, f.fee_inr, f.fee_usd, f.fee_currency AS currency,
               f.fee_periodicity AS period, f.fee_label AS label, f.fee_source AS source,
               to_char(f.updated_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS day
          FROM fees f
          JOIN institutes i ON i.id = f.institute_id AND i.is_active AND i.slug IS NOT NULL
          JOIN courses c ON c.id = f.course_id AND c.name = 'MBBS'
          JOIN quotas q ON q.id = f.quota_id
          LEFT JOIN states st ON st.id = i.state_id
         WHERE f.level = 'ug' AND f.fee_source IS NOT NULL AND (f.fee_inr > 0 OR (f.fee_currency = 'USD' AND f.fee_usd > 0))
         ORDER BY i.slug, f.fee_inr`),
      db.execute(sql`
        SELECT i.slug, MIN(f.fee_inr) AS lo, MAX(f.fee_inr) AS hi
          FROM fees f
          JOIN institutes i ON i.id = f.institute_id AND i.is_active AND i.slug IS NOT NULL
          JOIN courses c ON c.id = f.course_id AND c.name = 'MBBS'
         WHERE f.level = 'ug' AND f.fee_source IS NULL AND f.fee_inr > 0
           AND COALESCE(f.fee_periodicity, 'per year') IN ('per year', 'first year')
           AND NOT EXISTS (SELECT 1 FROM fees o WHERE o.institute_id = f.institute_id AND o.level = 'ug' AND o.fee_source IS NOT NULL AND (o.fee_inr > 0 OR o.fee_usd > 0))
           AND NOT ${UG_LISTING_SLIP}
         GROUP BY 1`),
    ]);
    type R = {
      slug: string; name: string; state: string | null; ownership: string; year: number; seat: string; fee_inr: number | null; fee_usd: number | null;
      currency: string | null; period: string | null; label: string | null; source: string; day: string | null;
    };
    const bySlug = new Map<string, R[]>();
    let year = 0;
    let updated: string | null = null;
    for (const r of rowsOf<R>(fees)) {
      bySlug.set(r.slug, [...(bySlug.get(r.slug) ?? []), r]);
      year = Math.max(year, Number(r.year) || 0);
      if (r.day && (!updated || r.day > updated)) updated = r.day;
    }
    const brackets = new Map(rowsOf<{ slug: string; lo: number; hi: number }>(listed).map((x) => [x.slug, approxFee(Number(x.lo), Number(x.hi))]));

    const linesOf = (slug: string, type: TopType): { lines: FeeLine[]; sources: string[] } => {
      const mine = bySlug.get(slug) ?? [];
      const out: (FeeLine & { key: string })[] = [];
      for (const r of mine) {
        const inr = r.fee_inr == null ? null : Number(r.fee_inr);
        const usd = r.fee_usd == null ? null : Number(r.fee_usd);
        const text = exactFeeFor(inr, r.period, usd, r.currency);
        if (!text) continue;
        const line: FeeLine = {
          col: colOf(r.seat, type),
          seat: r.seat,
          text,
          approx: r.currency === "USD" && usd && inr ? `≈ ${exactInr(inr)}` : null,
          amount: inr || null,
          per: r.period ? PER[r.period] ?? null : "year",
          yearly: inr && isYearlyFee(r.period) ? inr : null,
          note: noteOf(r.label, r.period),
        };
        // The All India Quota at the state quota's own fee is one line, not two.
        const key = `${line.col}|${text}|${line.note}`;
        const same = out.find((x) => x.key === key && /^(State|All India) quota$/i.test(x.seat) && /^(State|All India) quota$/i.test(line.seat));
        if (same) same.seat = "State and All India quota";
        else out.push({ ...line, key });
      }
      out.sort((a, b) => FEE_COLS.indexOf(a.col) - FEE_COLS.indexOf(b.col) || (a.yearly ?? Infinity) - (b.yearly ?? Infinity));
      return { lines: out.map(({ key: _key, ...l }) => l), sources: [...new Set(mine.map((r) => r.source))] };
    };

    const seen = new Set<string>();
    const colleges: FeeCollege[] = base
      .filter((c) => c.mbbs)
      .map((c) => {
        if (c.ug) seen.add(c.ug);
        const f = c.ug ? linesOf(c.ug, c.type) : { lines: [], sources: [] };
        return {
          slug: c.ug, short: c.short, city: c.city, state: c.state, type: c.type, seats: c.mbbs,
          ...f, listed: f.lines.length || !c.ug ? null : brackets.get(c.ug) ?? null,
        };
      });
    // A college in a state's 2026-27 fee order that NMC's register does not list (new permissions): named, seats left blank.
    for (const [slug, list] of bySlug) {
      if (seen.has(slug)) continue;
      const nm = collegeName(list[0].name);
      const type: TopType = list[0].ownership === "government" ? "government" : list[0].ownership === "deemed" ? "deemed" : "private";
      const short = /[a-z]/.test(nm.short) ? nm.short : nm.short.toLowerCase().replace(/\b[a-z]/g, (x) => x.toUpperCase()).replace(/\bIms\b/, "Institute of Medical Sciences");
      colleges.push({ slug, short, city: nm.place, state: list[0].state ?? "Other", type, seats: null, ...linesOf(slug, type), listed: null });
    }
    return { colleges, session: `${year}-${String((year + 1) % 100).padStart(2, "0")}`, updated };
  },
  ["mbbs-fee-base-v5"],
  { revalidate: 86400, tags: ["seat-data", "nmc"] },
));

/* ------------------------------------------------------------ figures over colleges */

export const yearlyOf = (c: FeeCollege, col: FeeCol): number | null => {
  const xs = c.lines.filter((l) => l.col === col && l.yearly).map((l) => l.yearly!);
  return xs.length ? Math.min(...xs) : null;
};
/** Seats kept for one group: ESIC's wards of insured persons, a minority quota. No state's middle fee reads them. */
const RESERVED = /^(Institutional|Minority)/i;

/** Rupees in lakh and crore: "₹15.21 L", "₹18,150". */
export const lakh = (v: number) => {
  const trim = (x: number) => x.toFixed(2).replace(/\.?0+$/, "");
  return v >= 1e7 ? `₹${trim(v / 1e7)} Cr` : v >= 1e5 ? `₹${trim(v / 1e5)} L` : exactInr(v);
};
export const PER_WORDS: Record<FeePer, string> = { year: "a year", semester: "a semester", course: "for the course" };

/**
 * One figure a college — its lowest for the kind of seat (its other lines there are a reserved seat) — in the period most
 * of the colleges print. Two periods are never pooled: West Bengal's private colleges are a middle semester's fee.
 */
export function bandOf(list: FeeCollege[], col: FeeCol): FeeBand | null {
  const per = (["year", "semester", "course"] as FeePer[])
    .map((p) => ({ p, xs: list.map((c) => c.lines.filter((l) => l.col === col && l.per === p && l.amount && !(col === "merit" && RESERVED.test(l.seat))).map((l) => l.amount!)).filter((x) => x.length) }))
    .sort((a, b) => b.xs.length - a.xs.length)[0];
  if (!per.xs.length) return null;
  const s = per.xs.map((x) => Math.min(...x)).sort((a, b) => a - b);
  const tops = per.xs.map((x) => Math.max(...x));
  const m = Math.floor(s.length / 2);
  const slabs = per.xs.filter((x) => Math.max(...x) > Math.min(...x)).length;
  return {
    colleges: s.length,
    of: list.length,
    lo: s[0],
    hi: s[s.length - 1],
    median: s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2,
    per: per.p,
    slab: slabs * 2 >= s.length && slabs >= 2 ? { lo: s[0], hi: Math.max(...tops) } : null,
  };
}
/**
 * Enough of the state's colleges to speak for them: three, or all it has; and of those half, ten, or every one read
 * charging the same (Telangana's government fee). Gujarat's four municipal fees are not its government fee, and one
 * college of six is not "private colleges in Chhattisgarh".
 */
export const solid = (b: FeeBand | null): b is FeeBand =>
  Boolean(b && (b.colleges >= 3 || b.colleges === b.of) && (b.colleges * 2 >= b.of || b.colleges >= 10 || b.lo === b.hi));
/** "₹15.21 L", "₹2.74 L a semester", "₹5,000 – ₹1 L"; the period is said only where it is not a year's, unless asked. */
export const bandText = (b: FeeBand, year = false) =>
  `${b.slab ? `${lakh(b.slab.lo)} ${year ? "to" : "–"} ${lakh(b.slab.hi)}` : lakh(b.median)}${b.per === "year" && !year ? "" : ` ${PER_WORDS[b.per]}`}`;

/** The fee any Indian candidate pays at a private college whose seats are not only the home state's: management, or its one fee. */
export const openFee = (c: FeeCollege): { fee: number; line: FeeLine } | null => {
  const open = c.lines.filter((l) => l.yearly && (l.col === "management" || (l.col === "merit" && /^(All seats|Non-NRI|General)/i.test(l.seat))));
  const line = open.sort((a, b) => a.yearly! - b.yearly!)[0];
  return line ? { fee: line.yearly!, line } : null;
};

export interface FeeSection {
  type: TopType;
  colleges: FeeCollege[];
  cols: FeeCol[];
  /** The notes three or more figures share, printed once under the table as a, b, c. */
  notes: { mark: string; text: string }[];
}
const byFee = (a: FeeCollege, b: FeeCollege) => {
  for (const col of FEE_COLS) {
    const d = (yearlyOf(a, col) ?? Infinity) - (yearlyOf(b, col) ?? Infinity);
    if (d && !Number.isNaN(d)) return d;
  }
  return a.short.localeCompare(b.short);
};
export function sectionOf(type: TopType, list: FeeCollege[], order: ((a: FeeCollege, b: FeeCollege) => number) | null = byFee): FeeSection {
  const colleges = order ? [...list].sort(order) : list;
  const n = new Map<string, number>();
  for (const c of colleges) for (const l of c.lines) n.set(l.note, (n.get(l.note) ?? 0) + 1);
  const total = [...n.values()].reduce((a, b) => a + b, 0);
  const shared = [...n].filter(([, k]) => k >= 3 || k === total).sort((a, b) => b[1] - a[1]);
  return {
    type,
    colleges,
    cols: FEE_COLS.filter((col) => colleges.some((c) => c.lines.some((l) => l.col === col))),
    notes: shared.map(([text], i) => ({ mark: shared.length === 1 && shared[0][1] === total ? "" : String.fromCharCode(97 + i), text })),
  };
}

export interface FeeState {
  state: string;
  slug: string;
  colleges: number;
  official: number;
  government: FeeBand | null;
  merit: FeeBand | null;
  privateSeat: FeeBand | null;
  management: FeeBand | null;
  nri: FeeBand | null;
  deemed: FeeBand | null;
  updated: string | null;
}
/** A state needs this many colleges with an official 2026-27 fee for a page of its own. */
export const MIN_FEE_COLLEGES = 3;

const stateFigures = (list: FeeCollege[]) => {
  const own = (t: TopType) => list.filter((c) => c.type === t);
  return {
    colleges: list.length,
    official: list.filter((c) => c.lines.length).length,
    government: bandOf(own("government"), "merit"),
    merit: bandOf(own("private"), "merit"),
    privateSeat: bandOf(own("private"), "private"),
    management: bandOf(own("private"), "management"),
    nri: bandOf(own("private"), "nri"),
    deemed: bandOf(own("deemed"), "management") ?? bandOf(own("deemed"), "merit"),
  };
};

/** Every state with a page, most colleges first. */
export const getFeeStatesUg = cache(async (): Promise<FeeState[]> => {
  const [{ colleges, updated }, states] = await Promise.all([getFeeBase(), getMbbsStates()]);
  const slugOf = new Map(states.flatMap((s) => [[stateKey(extractStateName(s)), s.slug], [stateKey(s.name), s.slug]] as [string, string][]));
  slugOf.set(stateKey("Puducherry"), slugOf.get(stateKey("Pondicherry")) ?? "pondicherry");
  const by = new Map<string, FeeCollege[]>();
  for (const c of colleges) by.set(c.state, [...(by.get(c.state) ?? []), c]);
  return [...by]
    .flatMap(([state, list]): FeeState[] => {
      const slug = slugOf.get(stateKey(state));
      const f = stateFigures(list);
      return slug && f.official >= MIN_FEE_COLLEGES ? [{ state, slug, ...f, updated }] : [];
    })
    .sort((a, b) => b.colleges - a.colleges || a.state.localeCompare(b.state));
});

export interface FeeStatePage extends FeeState {
  session: string;
  sections: FeeSection[];
  /** On NMC's register, with no official 2026-27 fee read. */
  waiting: FeeCollege[];
  counts: Record<TopType, number>;
  seats: number;
  cities: { city: string; colleges: number }[];
  sources: { title: string; url: string | null; colleges: number }[];
  others: { state: string; slug: string }[];
}
export async function getFeeState(slug: string): Promise<FeeStatePage | null> {
  const [{ colleges, session }, states] = await Promise.all([getFeeBase(), getFeeStatesUg()]);
  const state = states.find((s) => s.slug === slug);
  if (!state) return null;
  const mine = colleges.filter((c) => c.state === state.state);
  const withFee = mine.filter((c) => c.lines.length);
  const cities = new Map<string, number>();
  for (const c of withFee) if (c.city) cities.set(c.city, (cities.get(c.city) ?? 0) + 1);
  return {
    ...state,
    session,
    sections: TOP_TYPES.map((t) => sectionOf(t, withFee.filter((c) => c.type === t))).filter((s) => s.colleges.length),
    waiting: mine.filter((c) => !c.lines.length).sort((a, b) => TOP_TYPES.indexOf(a.type) - TOP_TYPES.indexOf(b.type) || a.short.localeCompare(b.short)),
    counts: Object.fromEntries(TOP_TYPES.map((t) => [t, mine.filter((c) => c.type === t).length])) as Record<TopType, number>,
    seats: mine.reduce((a, c) => a + (c.seats ?? 0), 0),
    cities: [...cities].map(([city, n]) => ({ city, colleges: n })).sort((a, b) => b.colleges - a.colleges || a.city.localeCompare(b.city)),
    sources: sourcesOf(withFee),
    others: states.filter((s) => s.slug !== slug).map((s) => ({ state: s.state, slug: s.slug })),
  };
}

/** The orders and notices behind a list of colleges, the one that covers most first: "G.O.Ms.No.98 … (https://…)" → words, link. */
export function sourcesOf(list: FeeCollege[]): { title: string; url: string | null; colleges: number }[] {
  const n = new Map<string, number>();
  for (const c of list) for (const s of c.sources) n.set(s, (n.get(s) ?? 0) + 1);
  return [...n]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([text, colleges]) => ({
      url: text.match(/https?:\/\/[^\s)]+/)?.[0] ?? null,
      title: text.replace(/\s*\(?https?:\/\/[^\s)]+\)?/, "").replace(/\s+—\s+["“].*$/, "").trim(),
      colleges,
    }));
}

/** The pages by kind of seat. */
export const FEE_KINDS = ["government-colleges", "low-fee-private-colleges", "management-quota", "nri-quota"] as const;
export type FeeKindSlug = (typeof FEE_KINDS)[number];
export const feePath = (slug?: string) => `/mbbs-india/fees${slug ? `/${slug}` : ""}`;

/* ------------------------------------------------------------ words for figures */

/** "₹13,60,690 a year at Hind Institute of Medical Sciences, Sitapur" / "₹1,53,571 a year at 35 colleges". */
export function endAt(list: FeeCollege[], col: FeeCol, end: "low" | "high", o: { state?: boolean } = {}): string | undefined {
  const b = bandOf(list, col);
  if (!b) return undefined;
  const lines = list.flatMap((c) => {
    const xs = c.lines.filter((l) => l.col === col && l.per === b.per && l.amount && !(col === "merit" && RESERVED.test(l.seat))).map((l) => l.amount!);
    return xs.length ? [{ c, v: Math.min(...xs) }] : [];
  });
  const v = end === "low" ? Math.min(...lines.map((x) => x.v)) : Math.max(...lines.map((x) => x.v));
  const at = lines.filter((x) => x.v === v);
  const place = (c: FeeCollege) => `${c.short}${c.city && !c.short.toLowerCase().includes(c.city.toLowerCase()) ? `, ${c.city}` : ""}${o.state && c.state !== c.city && !c.short.includes(c.state) ? `, ${c.state}` : ""}`;
  return `${exactInr(v)} ${PER_WORDS[b.per]} at ${at.length > 2 ? `${at.length} colleges` : at.map((x) => place(x.c)).join(" and ")}`;
}

/** Four and a half years of study at one figure: arithmetic on this year's fee, said so wherever it is printed. */
export const courseTotal = (b: FeeBand | null) => (b && !b.slab && b.per !== "course" ? lakh(b.median * (b.per === "semester" ? 9 : 4.5)) : undefined);

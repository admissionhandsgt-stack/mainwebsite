/**
 * MCC's NEET PG schedule PDFs read into a round's dates (2027-01-02, owner: "aise updates check hoke automatic post hone
 * chahiye"). On 1 and 2 Jan 2027 MCC posted Round 3's new dates and the pages went on saying "no new dates yet" for a day:
 * the lines Zyn drafts from a notice name a step's dates in its own words ("Processing of Seat Allotment"), and every full
 * schedule so far had been held for it. The mcc-worker now takes the tables out of MCC's own PDF; this file reads them.
 *
 * MCC prints three layouts, all seen in 2026-27 (scripts/mcc/fixtures/mcc_schedule_pdfs.json holds the eight real PDFs, and
 * scripts/mcc/test_schedule_pdf.ts reads every one):
 *   1. one row of cells per round under "Registration/Payment | Choice Filling/Locking | … | Result | Reporting";
 *   2. one line per event: "Choice Filling for Round-2 | Available from 01:00 P.M of 10th Nov., 2026 upto …";
 *   3. AIQ & State: "Round-3 | AIQ window | … | state window | …" and "Last date of joining for Round-3" under it.
 * And one notice in words: "The last date of reporting for Round-2 is 25.11.2026 (upto 10:00 P.M)".
 *
 * Nothing is guessed: a date cell that does not read whole, steps out of order, a table of another counselling, or dates
 * that disagree with the round's own schedule leave the page as it is, with the reason (lib/mccScheduleFiles.ts tells the
 * team and the pages say the dates may change). No imports: the test runs it without a database.
 */

export type Grid = (string | null)[][];
export interface SchedulePdf {
  title: string;
  /** The day MCC uploaded it, YYYY-MM-DD. */
  on: string;
  url: string;
  tables: Grid[];
  text: string;
}
export const SCHEDULE_ROUNDS = ["Round 1", "Round 2", "Round 3", "Stray vacancy"] as const;
export type ScheduleRoundName = (typeof SCHEDULE_ROUNDS)[number];
export type Row = Record<string, string>;

export interface Steps {
  regFrom: string | null;
  regTo: string;
  regTill: string | null;
  payTo: string | null;
  payTill: string | null;
  fillFrom: string | null;
  fillTo: string;
  fillTill: string | null;
  lock: { from: string; fromTime: string; to: string; toTime: string } | null;
  provisional: string | null;
  result: string;
  repFrom: string;
  repTo: string;
}
export interface Pair {
  aiqFrom: string;
  aiqTo: string;
  aiqJoin: string;
  stateFrom: string;
  stateTo: string;
  stateJoin: string;
}
export interface RoundUpdate {
  round: ScheduleRoundName;
  steps?: Steps;
  pair?: Pair;
  reporting?: { to: string; till: string | null };
}

/* ------------------------------------------------------------------ dates and times as MCC prints them */

const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MON_SHOWN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DATE_RE = new RegExp(
  `(\\d{1,2})\\s*(?:st|nd|rd|th)?\\s*(${MON.join("|")})[a-z]*\\.?\\s*,?\\s*(20\\d\\d)?|(\\d{1,2})[./-](\\d{1,2})[./-](20\\d\\d)`,
  "gi",
);
const TIME_RE = /(\d{1,2}):(\d{2})\s*(a\.?\s?m|p\.?\s?m|noon|midnight)\b/gi;
const flat = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const iso = (y: number, m: number, d: number): string | null => {
  const t = new Date(Date.UTC(y, m, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : null;
};
const DAY = 86_400_000;
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

/**
 * Every date printed in a cell, in order; null when a day number in it has no month we can read (a word broken by the PDF,
 * "26th No v.") — half a range is not a range. A date without its year ("12th Oct. to 21st Oct., 2026") takes the next one's.
 */
export function datesOf(cell: string): string[] | null {
  const s = flat(cell);
  const found = [...s.matchAll(DATE_RE)].map((m) =>
    m[4] ? { d: +m[4], m: +m[5] - 1, y: +m[6] } : { d: +m[1], m: MON.indexOf(m[2].toLowerCase()), y: m[3] ? +m[3] : 0 },
  );
  if (/\d{1,2}\s*(st|nd|rd|th)\b/i.test(s.replace(DATE_RE, " "))) return null;
  for (let i = found.length - 1; i >= 0; i--) {
    if (found[i].y) continue;
    const next = found[i + 1];
    if (!next) return null;
    found[i].y = found[i].m > next.m ? next.y - 1 : next.y;
  }
  const out = found.map((f) => iso(f.y, f.m, f.d));
  return out.every((x): x is string => !!x) ? out : null;
}

/** "02:00 P.M" → "2 PM", "11:30 A.M" → "11:30 AM", "12:00 NOON" → "12 noon". */
export function timesOf(cell: string): string[] {
  return [...flat(cell).matchAll(TIME_RE)].map((m) => {
    const half = m[3].toLowerCase().replace(/[.\s]/g, "");
    const h = String(+m[1]);
    return `${h}${m[2] === "00" ? "" : `:${m[2]}`} ${half === "am" || half === "pm" ? half.toUpperCase() : half}`;
  });
}

/** The round a label or a heading names; "other" for a round the site's schedule has no row for. */
export function roundIn(s: string): ScheduleRoundName | "other" | null {
  const t = flat(s);
  if (/stray/i.test(t)) return /special|second|2nd|third|3rd/i.test(t) ? "other" : "Stray vacancy";
  const m = t.match(/round\s*[-–:.]?\s*(?:no\.?\s*)?(iii|ii|i|[1-9])\b/i);
  if (!m) return null;
  const k = { i: 1, ii: 2, iii: 3 }[m[1].toLowerCase()] ?? Number(m[1]);
  return k >= 1 && k <= 3 ? (`Round ${k}` as ScheduleRoundName) : "other";
}

/* ------------------------------------------------------------------ the three tables */

const squeeze = (s: string | null | undefined) => (s ?? "").toLowerCase().replace(/[^a-z]/g, "");

/** A window: "D to D", with the time the second day ends at when one is printed ("… upto 12:00 Noon of 21st Oct."). */
function windowOf(cell: string): { from: string | null; to: string; till: string | null } | null {
  const d = datesOf(cell);
  if (!d?.length) return null;
  const t = timesOf(cell);
  // "Available from 01:00 P.M of 7th Nov. upto 03:00 P.M of 14th Nov." — each time with its own day.
  if (/^available\b/i.test(flat(cell))) {
    if (d.length === 1 && t.length <= 1) return { from: null, to: d[0], till: t[0] ?? null };
    return d.length === 2 && t.length === 2 ? { from: d[0], to: d[1], till: t[1] } : null;
  }
  if (d.length === 1) return t.length <= 1 ? { from: /up\s?to|till/i.test(cell) ? null : d[0], to: d[0], till: t[0] ?? null } : null;
  // "D to D", then the closing time and its day again: that day has to be the window's last.
  if (d.length > 3 || (d.length === 3 && d[2] !== d[1]) || t.length > 1) return null;
  return { from: d[0], to: d[1], till: t[0] ?? null };
}

function lockOf(cell: string): Steps["lock"] {
  const d = datesOf(cell);
  const t = timesOf(cell);
  return d?.length === 2 && t.length === 2 ? { from: d[0], fromTime: t[0], to: d[1], toTime: t[1] } : null;
}

type Part = Partial<Record<"reg" | "pay" | "fill" | "lock" | "prov" | "final" | "rep", string>>;

/** The steps of one round out of its cells; a string is the reason they do not read. */
function stepsOf(p: Part): Steps | string {
  const missing = (["reg", "fill", "final", "rep"] as const).filter((k) => !flat(p[k]));
  if (missing.length) return `no ${missing.join(", ")} cell`;
  const reg = windowOf(p.reg!);
  if (!reg) return "registration does not read as a window";
  const fill = windowOf(p.fill!);
  if (!fill) return "choice filling does not read as a window";
  const res = datesOf(p.final!);
  if (res?.length !== 1) return "result is not one date";
  const prov = flat(p.prov) ? datesOf(p.prov!) : [];
  if (!prov || prov.length > 1) return "provisional result is not one date";
  const rep = windowOf(p.rep!);
  if (!rep?.from || rep.from === rep.to) return "reporting does not read as a window";
  const pay = flat(p.pay) ? { d: datesOf(p.pay!), t: timesOf(p.pay!) } : null;
  const payOk = pay?.d?.length === 1 && pay.t.length === 1;
  return {
    regFrom: reg.from,
    regTo: reg.to,
    regTill: reg.till,
    payTo: payOk ? pay!.d![0] : null,
    payTill: payOk ? pay!.t[0] : null,
    fillFrom: fill.from,
    fillTo: fill.to,
    fillTill: fill.till,
    lock: flat(p.lock) ? lockOf(p.lock!) : null,
    provisional: prov[0] ?? null,
    result: res[0],
    repFrom: rep.from,
    repTo: rep.to,
  };
}

/** Steps in the order MCC runs them, within a counselling's length of the day the schedule was posted; else the reason. */
function stepsWrong(s: Steps, on: string): string | null {
  const order: [string, string | null, string | null][] = [
    ["registration ends before it starts", s.regFrom, s.regTo],
    ["choice filling ends before it starts", s.fillFrom, s.fillTo],
    ["choice filling closes before registration", s.regTo, s.fillTo],
    ["choice filling opens before registration", s.regFrom, s.fillFrom],
    ["the payment closes before registration", s.regTo, s.payTo],
    ["locking opens before choice filling", s.fillFrom, s.lock?.from ?? null],
    ["locking ends after choice filling", s.lock?.to ?? null, s.fillTo],
    ["the result is before choice filling closes", s.fillTo, s.provisional ?? s.result],
    ["the final result is before the provisional one", s.provisional, s.result],
    ["reporting opens before the result", s.result, s.repFrom],
    ["reporting ends before it starts", s.repFrom, s.repTo],
  ];
  for (const [why, a, b] of order) if (a && b && a > b) return why;
  if (days(s.fillTo, s.repTo) > 45 || (s.regFrom && days(s.regFrom, s.regTo) > 45)) return "a step is longer than any MCC has printed";
  if (Math.abs(days(on, s.result)) > 150) return "the dates are far from the day the schedule was posted";
  return null;
}

/** Layout 1: a header row of steps, then the round's row of cells; the round is the heading above, or the title. */
function rowTable(g: Grid, titleRound: ScheduleRoundName | null): { round: ScheduleRoundName; part: Part } | null {
  const h = g.findIndex((r) => {
    const c = r.map(squeeze);
    return c.some((x) => x.startsWith("registration")) && c.some((x) => x.startsWith("choicefilling")) && c.some((x) => x === "result");
  });
  if (h < 0) return null;
  const at = (test: (x: string) => boolean) => g[h].findIndex((x) => test(squeeze(x)));
  const col = { reg: at((x) => x.startsWith("registration")), fill: at((x) => x.startsWith("choicefilling")), res: at((x) => x === "result"), rep: at((x) => x.startsWith("reporting")) };
  if (Object.values(col).some((i) => i < 0)) return null;
  const body = g.slice(h + 1).find((r) => flat(r[col.res]) && /\d/.test(r[col.res]!) && /20\d\d/.test(r[col.res]!));
  if (!body) return null;
  const heading = g.slice(0, h).flat().map(flat).filter(Boolean).map(roundIn).find(Boolean) ?? titleRound;
  if (!heading || heading === "other") return null;
  const reg = flat(body[col.reg]);
  const [regOnly, ...payParts] = reg.split(/\*?\s*payment facility/i);
  const [fillOnly, ...lockParts] = flat(body[col.fill]).split(/choice\s*locking/i);
  return {
    round: heading,
    part: {
      // "The Reset / Unlock Registration Facility will remain available till …" closes earlier and is not the deadline.
      reg: regOnly.split(/the\s+(?:reset|edit)/i)[0],
      pay: (payParts[0] ?? "").split(/the\s+(?:reset|edit)/i)[0],
      fill: fillOnly,
      lock: lockParts.join(" "),
      final: body[col.res] ?? "",
      rep: body[col.rep] ?? "",
    },
  };
}

const EVENTS: [keyof Part, RegExp][] = [
  ["reg", /^registration\b/i],
  ["pay", /^payment facility\b/i],
  ["lock", /^choice\s*locking\b/i],
  ["fill", /^choice\s*filling\b/i],
  ["prov", /provisional\s*result/i],
  ["final", /^(final\s*)?result\b/i],
  ["rep", /^reporting\b(?!.*portal)/i],
];

/** Layout 2: "S.No | event | time" rows, over as many tables as the pages broke it into; each row may name its round. */
function eventRows(tables: Grid[], titleRound: ScheduleRoundName | null): { round: ScheduleRoundName; part: Part }[] {
  const by = new Map<ScheduleRoundName, Part>();
  for (const g of tables) {
    for (const r of g) {
      const cells = r.map(flat);
      const last = cells.length - 1;
      if (cells.length < 2 || cells.length > 4 || !/\d/.test(cells[last])) continue;
      const label = cells[last - 1];
      const hit = EVENTS.find(([, re]) => re.test(label));
      if (!hit) continue;
      const round = roundIn(label) ?? titleRound;
      if (!round || round === "other") continue;
      const part = by.get(round) ?? {};
      // The same event twice for a round: two schedules in one file, and no way to say which stands.
      part[hit[0]] = part[hit[0]] ? "" : cells[last];
      by.set(round, part);
    }
  }
  return [...by].map(([round, part]) => ({ round, part }));
}

/** Layout 3: AIQ and state windows side by side, and the last date of joining of each round under it. */
function pairTable(g: Grid, titleRound: ScheduleRoundName | null): { round: ScheduleRoundName; pair: Pair | string }[] | null {
  const first = g.findIndex((r) => r.some((c) => /\d{1,2}\s*(st|nd|rd|th)/i.test(c ?? "")));
  if (first < 1) return null;
  const width = Math.max(...g.map((r) => r.length));
  const head = Array.from({ length: width }, (_, i) => squeeze(g.slice(0, first).map((r) => (r.filter((c) => c != null).length > 1 ? r[i] : "")).join("")));
  const aiq = head.findIndex((x) => x.startsWith("allindia"));
  const state = head.findIndex((x) => x.startsWith("statecounsel"));
  if (aiq < 1 || state < 0 || aiq > state) return null;
  const wins = new Map<ScheduleRoundName, { aiq?: string[]; state?: string[]; aiqJoin?: string; stateJoin?: string; bad?: string }>();
  let current: ScheduleRoundName | null = null;
  for (const r of g.slice(first)) {
    const label = flat(r[aiq - 1]);
    if (/commencement/i.test(label)) continue;
    const named = roundIn(label);
    if (named === "other") return null;
    const joining = /last\s*date\s*of\s*(joining|reporting)/i.test(label);
    const round = named ?? (joining ? current : titleRound);
    if (!round) continue;
    if (!joining) current = round;
    const w = wins.get(round) ?? {};
    const a = datesOf(r[aiq] ?? "");
    const s = datesOf(r[state] ?? "");
    if (!a || !s) w.bad = "a date cell does not read whole";
    else if (joining) {
      if (a.length !== 1 || s.length !== 1) w.bad = "the last date of joining is not one date";
      else [w.aiqJoin, w.stateJoin] = [a[0], s[0]];
    } else if (a.length !== 2 || s.length !== 2) w.bad = "a counselling window is not two dates";
    else [w.aiq, w.state] = [a, s];
    wins.set(round, w);
  }
  if (!wins.size) return null;
  return [...wins].map(([round, w]) => {
    if (w.bad) return { round, pair: w.bad };
    if (!w.aiq || !w.state || !w.aiqJoin || !w.stateJoin) return { round, pair: "a window or a last date of joining is missing" };
    const p: Pair = { aiqFrom: w.aiq[0], aiqTo: w.aiq[1], aiqJoin: w.aiqJoin, stateFrom: w.state[0], stateTo: w.state[1], stateJoin: w.stateJoin };
    const chain = [p.aiqFrom, p.aiqTo, p.aiqJoin].every((v, i, a) => !i || a[i - 1] <= v) && [p.stateFrom, p.stateTo, p.stateJoin].every((v, i, a) => !i || a[i - 1] <= v);
    return { round, pair: chain && p.aiqFrom <= p.stateFrom && p.aiqTo <= p.stateTo ? p : "the windows are out of order" };
  });
}

/** Notices that never move a round's dates, whatever they are filed under: a portal's hours, resignations, seat lists. */
const SIDE = /\bpwd\b|disabilit|resign|withdraw|not\s+reported|reporting\s+portal|vacanc|seat\s*matrix|sharing\s+of|data\s+(?:sharing|verification)/i;
const A_STEP = /regist|choice|locking|schedule|result|reporting\s+(?:date|time)/i;
const A_STOP = /\bon\s+hold\b|will\s+resume|postpon|re-?sched|\bdefer/i;
/**
 * Can this MCC notice change a round's dates? "The PwD portal … has been further extended" and "Resignation … available upto
 * 5 PM" each put "MCC: these dates may change" on a round whose dates stood (Nov–Dec 2026); a resignation notice that keeps
 * the counselling "on hold" does move them.
 */
export const movesDates = (title: string, text = ""): boolean => !SIDE.test(title) || A_STEP.test(title) || A_STOP.test(`${title} ${text}`);

export const NOT_PG_SCHEDULE = "not a NEET PG (MD/MS/DNB) schedule";
export const NO_SUCH_ROUND = "a round the site's schedule has no row for";

/** What the PDF says, per round; `problems` are the rounds (or the whole file) that did not read. */
export function readSchedulePdf(pdf: SchedulePdf): { updates: RoundUpdate[]; problems: { round: ScheduleRoundName | null; reason: string }[] } {
  const updates: RoundUpdate[] = [];
  const problems: { round: ScheduleRoundName | null; reason: string }[] = [];
  const named = roundIn(pdf.title);
  const titleRound = named === "other" ? null : named;
  const words = `${pdf.title} ${pdf.text}`;
  if (named === "other") return { updates, problems: [{ round: null, reason: NO_SUCH_ROUND }] };
  if (/\bUG\b|MBBS|\bBDS\b|nursing|\bMDS\b|super\s*special/i.test(pdf.title) || !/\bPG\b|post\s*-?\s*graduat/i.test(words))
    return { updates, problems: [{ round: null, reason: NOT_PG_SCHEDULE }] };

  const take = (round: ScheduleRoundName, part: Part) => {
    const s = stepsOf(part);
    const wrong = typeof s === "string" ? s : stepsWrong(s, pdf.on);
    if (wrong || typeof s === "string") problems.push({ round, reason: wrong ?? "unread" });
    else updates.push({ round, steps: s });
  };
  const used = new Set<ScheduleRoundName>();
  for (const g of pdf.tables) {
    const pairs = pairTable(g, titleRound);
    if (pairs) {
      for (const p of pairs) {
        if (typeof p.pair === "string") problems.push({ round: p.round, reason: p.pair });
        else if (Math.abs(days(pdf.on, p.pair.aiqTo)) > 150) problems.push({ round: p.round, reason: "the dates are far from the day the schedule was posted" });
        else updates.push({ round: p.round, pair: p.pair });
      }
      continue;
    }
    const row = rowTable(g, titleRound);
    if (row && used.has(row.round)) problems.push({ round: row.round, reason: "the round is in the file twice" });
    else if (row) {
      used.add(row.round);
      take(row.round, row.part);
    }
  }
  if (!updates.length && !problems.length) for (const e of eventRows(pdf.tables, titleRound)) take(e.round, e.part);
  if (!updates.length && !problems.length) {
    // "The last date of reporting for Round-2 is 25.11.2026 (upto 10:00 P.M)" — one sentence, one date.
    const m = flat(pdf.text).match(/last date of (?:reporting|joining) (?:for|of) ([^.]{0,30}?) (?:is|has been extended (?:till|up\s?to))\s+([^()]{6,24}?)\s*\(\s*up\s?to\s+([^)]{5,14})\)/i);
    const round = m ? roundIn(m[1]) : null;
    const d = m ? datesOf(m[2]) : null;
    if (m && round && round !== "other" && d?.length === 1 && days(pdf.on, d[0]) >= 0 && days(pdf.on, d[0]) <= 30)
      updates.push({ round, reporting: { to: d[0], till: timesOf(m[3])[0] ?? null } });
  }
  if (!updates.length && !problems.length) problems.push({ round: titleRound, reason: "no schedule table in the PDF that the site can read" });
  return { updates, problems };
}

/* ------------------------------------------------------------------ into the round's row */

const shown = (d: string) => `${+d.slice(8, 10)} ${MON_SHOWN[+d.slice(5, 7) - 1]}`;
const range = (a: string | null, b: string) => {
  if (!a) return `till ${shown(b)}`;
  if (a === b) return shown(a);
  return a.slice(0, 7) === b.slice(0, 7) ? `${+a.slice(8, 10)} – ${shown(b)}` : `${shown(a)} – ${shown(b)}`;
};
const longDay = (d: string) => `${shown(d)} ${d.slice(0, 4)}`;

/** Every date a row's text shows, as ISO days: "9 Jan" is the new year's in a counselling that began in the autumn. */
export function shownDays(s: string | undefined, year: number): string[] {
  return [...(s ?? "").matchAll(/(?:(\d{1,2})\s*–\s*)?(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g)].flatMap((m) => {
    const mon = MON_SHOWN.indexOf(m[3]);
    const y = mon < 6 ? year + 1 : year;
    return [m[1], m[2]].filter(Boolean).map((d) => iso(y, mon, +d)).filter((x): x is string => !!x);
  });
}
const lastShown = (s: string | undefined, year: number) => shownDays(s, year).sort().pop() ?? null;

const NO_NOTE = ["hold", "hold_url", "hold_on", "resumed", "resumed_url", "resumed_on", "revision", "revision_url", "revision_on"];
const STEP_KEYS = ["registration", "choice_filling", "choice_locking", "result", "reporting"];
const without = (r: Row, keys: string[]) => Object.fromEntries(Object.entries(r).filter(([k]) => !keys.includes(k))) as Row;
const STATE_OPEN = { state: "as each state notifies", state_join_by: "—" };

/** The steps as the rows have always shown them: "1 – 6 Jan, till 2 PM of 6 Jan (fee payment till 5 PM)". */
function stepFields(s: Steps, before: Row, year: number): Row {
  // "Available upto 4 PM of 1 Dec" names no opening day: the row's own stands if it belongs to the same window.
  const opens = (from: string | null, to: string, field: string) => {
    const old = shownDays(before[field], year)[0];
    return from ?? (old && old <= to && days(old, to) <= 20 ? old : null);
  };
  const regFrom = opens(s.regFrom, s.regTo, "registration");
  const fillFrom = opens(s.fillFrom, s.fillTo, "choice_filling");
  const until = (from: string | null, to: string, till: string | null) =>
    !from ? `till ${till ? `${till} of ` : ""}${shown(to)}` : `${range(from, to)}${till ? `, till ${till} of ${shown(to)}` : ""}`;
  const pay = s.payTill ? ` (fee payment till ${s.payTill}${s.payTo !== s.regTo ? ` of ${shown(s.payTo!)}` : ""})` : "";
  const start = regFrom ?? fillFrom;
  return {
    aiq: start ? range(start, s.result) : `till ${shown(s.result)}`,
    aiq_join_by: shown(s.repTo),
    registration: until(regFrom, s.regTo, s.regTill) + pay,
    choice_filling: until(fillFrom, s.fillTo, s.fillTill),
    ...(s.lock ? { choice_locking: `${s.lock.fromTime} of ${shown(s.lock.from)} to ${s.lock.toTime} of ${shown(s.lock.to)}` } : {}),
    result: s.provisional && s.provisional !== s.result ? `${shown(s.provisional)} (provisional), ${shown(s.result)} (final)` : shown(s.result),
    reporting: range(s.repFrom, s.repTo),
  };
}

export interface ScheduleChange {
  round: ScheduleRoundName;
  before: Row;
  after: Row;
}

/**
 * The rows after this PDF. Only rounds still open on the day MCC posted it are touched; a note of a hold or "dates may
 * change" goes when newer dates come, and stays when it is newer than they are.
 */
export function mergeSchedule(
  rows: Partial<Record<ScheduleRoundName, Row>>,
  updates: RoundUpdate[],
  pdf: Pick<SchedulePdf, "on" | "url">,
  year: number,
): { changes: ScheduleChange[]; same: ScheduleRoundName[]; held: { round: ScheduleRoundName; reason: string }[]; past: ScheduleRoundName[] } {
  const out: ReturnType<typeof mergeSchedule> = { changes: [], same: [], held: [], past: [] };
  const now: Partial<Record<ScheduleRoundName, Row>> = { ...rows };
  const on = pdf.on;
  // A new counselling's first schedule covers every round: last year's state dates and notes do not carry over.
  const whole = SCHEDULE_ROUNDS.every((r) => updates.some((u) => u.round === r && u.steps));
  const settle = (round: ScheduleRoundName, after: Row) => {
    now[round] = after;
  };

  for (const u of updates) {
    const before = now[u.round];
    if (!before) {
      out.held.push({ round: u.round, reason: "the admin has no row for this round" });
      continue;
    }
    if (before.hold_on && before.hold_on > on) {
      out.held.push({ round: u.round, reason: "MCC put the round on hold after this schedule" });
      continue;
    }
    const clean = without(before, NO_NOTE);
    const oldResult = lastShown(before.result, year);

    if (u.steps) {
      if (u.steps.repTo < on) {
        out.past.push(u.round);
        continue;
      }
      const stateTo = lastShown(before.state, year);
      const keepState = !whole && !!stateTo && stateTo >= u.steps.result;
      settle(u.round, {
        ...without(clean, STEP_KEYS),
        ...(keepState ? {} : STATE_OPEN),
        ...stepFields(u.steps, before, year),
        source: `MCC's ${u.round} schedule of ${longDay(on)}`,
        source_url: pdf.url,
      });
      // A later round dated before this one's result is on a schedule MCC has overtaken: its dates wait for MCC's new ones.
      for (const later of SCHEDULE_ROUNDS.slice(SCHEDULE_ROUNDS.indexOf(u.round) + 1)) {
        const row = now[later];
        const opens = shownDays(row?.aiq, year)[0];
        if (!row || whole || !opens || opens >= u.steps.result || updates.some((x) => x.round === later)) continue;
        settle(later, {
          ...without(row, [...STEP_KEYS, ...NO_NOTE]),
          aiq: `after ${u.round} — MCC's revised dates awaited`,
          aiq_join_by: "—",
          ...STATE_OPEN,
        });
      }
    } else if (u.pair) {
      const p = u.pair;
      if (p.stateJoin < on) {
        out.past.push(u.round);
        continue;
      }
      const state = { state: range(p.stateFrom, p.stateTo), state_join_by: shown(p.stateJoin) };
      const label = `AIQ & State schedule of ${longDay(on)}`;
      const own = (before.source ?? "").replace(/ and the AIQ & State schedule of .*$/, "");
      const sameAsSteps = oldResult === p.aiqTo && lastShown(before.aiq_join_by, year) === p.aiqJoin;
      if (oldResult && !sameAsSteps && oldResult >= p.aiqFrom) {
        // The round's own schedule says otherwise. Once its window is over the state dates are all this file adds; before
        // that, MCC has two sets of dates out and a person has to read them.
        if (p.aiqTo >= on) {
          out.held.push({ round: u.round, reason: `the AIQ & State schedule (${range(p.aiqFrom, p.aiqTo)}, joining by ${shown(p.aiqJoin)}) does not match the round's own dates` });
          continue;
        }
        settle(u.round, { ...before, ...state });
      } else if (sameAsSteps) {
        settle(u.round, { ...clean, ...state, source: `${own || "MCC's schedule"} and the ${label}` });
      } else {
        settle(u.round, { ...without(clean, STEP_KEYS), aiq: range(p.aiqFrom, p.aiqTo), aiq_join_by: shown(p.aiqJoin), ...state, source: `MCC's ${label}`, source_url: pdf.url });
      }
    } else if (u.reporting) {
      if (!oldResult || u.reporting.to < oldResult || days(oldResult, u.reporting.to) > 45) {
        out.held.push({ round: u.round, reason: "the last date of reporting does not fit the round's result date" });
        continue;
      }
      settle(u.round, {
        ...without(before, ["revision", "revision_url", "revision_on"]),
        reporting: `till ${shown(u.reporting.to)}${u.reporting.till ? `, ${u.reporting.till}` : ""}`,
        aiq_join_by: shown(u.reporting.to),
      });
    }
  }

  const DATES = ["aiq", "aiq_join_by", "state", "state_join_by", ...STEP_KEYS, ...NO_NOTE];
  for (const round of SCHEDULE_ROUNDS) {
    const [before, after] = [rows[round], now[round]];
    if (!before || !after || before === after) continue;
    const differs = DATES.some((k) => (before[k] ?? "").trim() !== (after[k] ?? "").trim());
    if (differs) out.changes.push({ round, before, after });
    else if (updates.some((u) => u.round === round)) out.same.push(round);
  }
  return out;
}

/** One line for the cut-off page's list of updates and for the team: what the round's dates now are. */
export function scheduleSentence(round: string, r: Row): string {
  const steps = [
    r.registration && `registration ${r.registration}`,
    r.choice_filling && `choice filling ${r.choice_filling}`,
    r.result && `result ${r.result}`,
    r.reporting && `reporting ${r.reporting}`,
  ].filter(Boolean);
  const stateOpen = !r.state || r.state === STATE_OPEN.state;
  const head = steps.length ? `MCC's ${round} dates: ${steps.join("; ")}.` : `MCC's ${round} dates: All India, deemed and central seats ${r.aiq}, joining by ${r.aiq_join_by}.`;
  return stateOpen ? head : `${head} State counselling ${r.state}, joining by ${r.state_join_by}.`;
}

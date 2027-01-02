/**
 * Counselling notices from Zyn (the AH Counselor tool), approved by the owner on Telegram, onto the website by
 * themselves (owner, 2026-11-05: "verify karke … telegram par confirmation … confirm karu to website par automatic
 * update"). Zyn watches MCC PG, NMC, NBEMS and the state authorities, drafts each notice and sends it to the owner
 * for approval; only approved notices come here.
 *
 * Every run (POST /api/cron/notices, every 5 minutes) takes the notices approved since the last one and, for each:
 *   1. checks it: approved, a title, and a link on an official domain — else it is held for the admin;
 *   2. puts it on the alerts bar (live_alerts, source "zyn"), unless the same link is already there;
 *   3. an MCC schedule: its PDF is queued for the mcc-worker, which reads the dates out of MCC's own tables within a
 *      minute or two (lib/mccScheduleFiles.ts, 2027-01-02 — the dates Zyn drafts were held every time). One without a PDF
 *      is checked as before: every date's printed text in the notice text Zyn read, and only then into the admin's
 *      pg_schedule. Anything that does not check out is held, never guessed.
 * The team gets one WhatsApp line when a round's dates change. Nothing is written back to Zyn.
 *
 * Settings: Admin → Notices (Zyn) — the endpoint, its key (pasted by the owner) and the on/off switch.
 */

import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { getIntegration, getIntegrationFlag, setIntegration } from "@/lib/integrations";
import { ALERT_SOURCES, datesIn, istDay, offTopic } from "@/lib/alertFeed";
import { staffList } from "@/lib/staffList";
import { sendText } from "@/lib/waGateway";
import { logError } from "@/lib/logger";
import { movesDates } from "@/lib/mccSchedulePdf";
import { isMccPdf, queueSchedule, roundStillOpen, sweepLateSchedules } from "@/lib/mccScheduleFiles";

type Step = { text?: string | null; from?: string | null; to?: string | null } | null | undefined;
const STEPS = ["registration", "choice_filling", "choice_locking", "result", "reporting"] as const;
type StepKey = (typeof STEPS)[number];

export interface ZynNotice {
  id: string;
  title: string;
  url: string | null;
  /** The authority's own home page, as Zyn curates it — its host is official for that authority. */
  page: string | null;
  authority: string | null;
  state: string | null;
  kind: string | null;
  round: string | null;
  publishedOn: string | null;
  approvedAt: string | null;
  dates: Partial<Record<StepKey, Step>>;
  /** The schedule exactly as the approver saw it, "activity: when" per line (Zyn's `schedule_lines`). */
  lines: string[];
  text: string;
  raw: unknown;
}

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/** Zyn's record, read loosely: field names agreed on 2026-11-05, with a few spellings tolerated. */
export function normalise(r: Record<string, unknown>): ZynNotice | null {
  const id = str(r.id) ?? (typeof r.id === "number" ? String(r.id) : null);
  const title = str(r.title);
  if (!id || !title) return null;
  const d = (r.dates && typeof r.dates === "object" ? r.dates : {}) as Record<string, unknown>;
  const dates: ZynNotice["dates"] = {};
  for (const k of STEPS) {
    const v = d[k] ?? d[k.replace("_", "")];
    if (v && typeof v === "object") dates[k] = v as Step;
    else if (typeof v === "string" && v.trim()) dates[k] = { text: v.trim() };
  }
  // Zyn sometimes gives a deadline in the title as the publication day ("… extended till 06:00 PM on 24.12.2026",
  // approved on the 21st). No notice is published after it was approved, so such a date is dropped and the approval
  // day stands in for it wherever a date is shown.
  const approvedAt = str(r.approved_at) ?? str(r.approvedAt);
  const known = approvedAt && !Number.isNaN(Date.parse(approvedAt)) ? new Date(approvedAt) : new Date();
  const printed = str(r.published_on) ?? str(r.publishedOn);
  const publishedOn = printed && /^\d{4}-\d{2}-\d{2}/.test(printed) && printed.slice(0, 10) > istDay(known) ? null : printed;
  return {
    id,
    title,
    url: str(r.url),
    page: str(r.page),
    authority: str(r.authority) ?? str(r.source),
    state: str(r.state),
    kind: str(r.kind)?.toLowerCase() ?? null,
    round: str(r.round),
    publishedOn,
    approvedAt,
    dates,
    lines: Array.isArray(r.schedule_lines) ? r.schedule_lines.filter((l): l is string => typeof l === "string" && !!l.trim()) : [],
    text:
      str(r.pdf_text_excerpt) ??
      str(r.text) ??
      (Array.isArray(r.schedule_lines) ? (r.schedule_lines as unknown[]).filter((l) => typeof l === "string").join(" \n ") : ""),
    raw: r,
  };
}

/* ------------------------------------------------------------------ checks */

/** Government and counselling-authority hosts: *.gov.in, *.nic.in, NBEMS, NMC, and every board the site's own feed reads. */
const BOARD_HOSTS = new Set(
  ALERT_SOURCES.map((s) => {
    try {
      return new URL(s.url).hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  }).filter(Boolean),
);
const hostOf = (u: string | null) => {
  try {
    return u ? new URL(u).hostname.toLowerCase().replace(/^www\./, "") : null;
  } catch {
    return null;
  }
};

/**
 * Counselling portals that are the authority's own but sit on no government domain and on another host than the page Zyn
 * reads — each one checked against the authority's own site (2026-11-24). Every DMER Haryana PG notice
 * (hry.online-counselling.co.in, which dmer.haryana.gov.in links as its PG counselling portal; Zyn reads it through the
 * portal's own hryapi host) and every ACPPGMEC Gujarat file (medadmgujarat.ncode.in, linked 158 times from
 * medadmgujarat.org/pg) had been held as "not on an official domain": 12 notices in three weeks, while "haryana neet pg
 * counselling" was the most-shown state search of the site and its page listed no notice at all.
 * dmetodisha.in (2026-11-28): PGMCC Odisha's portal, linked as "PG MEDICAL COUNSELLING (CLICK THE LINK)" from DMET
 * Odisha's own government page, dmet.odisha.gov.in/en/light/sub-subpage/pg-medical-counselling.
 */
const PORTAL_HOSTS = ["hry.online-counselling.co.in", "hryapi.online-counselling.co.in", "medadmgujarat.ncode.in", "dmetodisha.in"];
/** Where a reader goes when Zyn's `page` is the address a portal's notices are read from, not a page for people. */
const PORTAL_HOME: Record<string, string> = { "hryapi.online-counselling.co.in": "https://hry.online-counselling.co.in/" };

/** The page of an authority a person can open: its portal's home when Zyn's `page` is an API address. */
export function portalHome(page: string): string {
  try {
    const u = new URL(page);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    if (PORTAL_HOME[host]) return PORTAL_HOME[host];
    return /\/api\//i.test(u.pathname) ? `${u.origin}/` : page;
  } catch {
    return page;
  }
}

/** "Rajasthan NEET PG Counselling Board 2026 (pg.neetrajasthan.com)" → "Rajasthan NEET PG Counselling Board 2026". */
const authorityName = (a: string | null) => (a ? a.replace(/\s*\([^)]*\)\s*$/, "").trim() : null);

/** Official: a government or board host, or the same site as the authority's own home page that Zyn curates. */
export function officialLink(url: string | null, page?: string | null): boolean {
  if (!url) return false;
  const h = hostOf(url);
  const p = hostOf(page ?? null);
  if (h && p && (h === p || h.endsWith(`.${p}`) || p.endsWith(`.${h}`))) return true;
  let host: string;
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    host = u.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return false;
  }
  if (host.endsWith(".gov.in") || host.endsWith(".nic.in")) return true;
  if (["natboard.edu.in", "nbe.edu.in", "nmc.org.in"].some((h) => host === h || host.endsWith(`.${h}`))) return true;
  if (PORTAL_HOSTS.includes(host)) return true;
  return [...BOARD_HOSTS].some((h) => host === h || host.endsWith(`.${h}`));
}

const squash = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dayMon = (isoDate: string | null | undefined) => {
  const m = isoDate?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]}` : null;
};
const range = (from: string | null, to: string | null) => {
  if (!from) return to;
  if (!to || to === from) return from;
  const [fd, fm] = from.split(" ");
  const [td, tm] = to.split(" ");
  return fm === tm ? `${fd} – ${td} ${tm}` : `${from} – ${to}`;
};

/** How MCC labels each step in a schedule. */
const STEP_WORDS: Record<StepKey, RegExp> = {
  registration: /regist|payment/g,
  choice_filling: /choice\s*filling|filling of choices/g,
  choice_locking: /lock/g,
  result: /result|declar/g,
  reporting: /report|joining/g,
};

/** Some occurrence of `t` in `hay` has this step's label as the nearest label before it (within 160 characters). */
function printedUnder(hay: string, t: string, k: StepKey): boolean {
  for (let at = hay.indexOf(t); at >= 0; at = hay.indexOf(t, at + 1)) {
    const before = hay.slice(Math.max(0, at - 160), at);
    let best: { step: StepKey; pos: number } | null = null;
    for (const step of STEPS) {
      for (const m of before.matchAll(STEP_WORDS[step])) {
        if (!best || (m.index ?? -1) > best.pos) best = { step, pos: m.index ?? -1 };
      }
    }
    if (best?.step === k) return true;
  }
  return false;
}

/** A schedule line "activity: when" holds `t`, and its activity names step `k` (a line may name two: "filling / locking"). */
function labelledLine(line: string, t: string, k: StepKey): boolean {
  const l = squash(line);
  const at = l.indexOf(t);
  if (at < 0) return false;
  const colon = l.indexOf(":");
  const label = colon >= 0 && colon < at ? l.slice(0, colon) : l.slice(0, at);
  return new RegExp(STEP_WORDS[k].source).test(label);
}

/** "17.11.2026", "17/11/2026", "17-11-2026", "17 Nov" or "17 November" in `text` for the ISO day `isoDate`. */
function sameDay(text: string, isoDate: string): boolean {
  const m = isoDate.match(/^\d{4}-(\d{2})-(\d{2})/);
  if (!m) return true; // no machine-readable date to contradict the printed one
  const [mm, dd] = [m[1], m[2]];
  const d = String(Number(dd));
  const mon = MONTHS[Number(mm) - 1].toLowerCase();
  const t = text.toLowerCase();
  return (
    new RegExp(`\\b0?${d}[./-]0?${Number(mm)}\\b`).test(t) ||
    new RegExp(`\\b0?${d}(st|nd|rd|th)?\\s+${mon}`).test(t)
  );
}

/**
 * The admin's schedule row a notice's round names ("Round 2", "Round-2", "R2", "Stray Vacancy Round" → "Stray vacancy").
 * MCC writes "Round-2" (its notice no. 5 of 7 Nov 2026): matched only with a space, that notice's dates were held.
 */
export const scheduleTitle = (round: string | null) => {
  if (!round) return null;
  const r = round.toLowerCase();
  if (/stray/.test(r)) return "Stray vacancy";
  const n = r.match(/round[\s._-]*(?:no\.?\s*)?([1-3])\b|\br[\s-]?([1-3])\b/);
  return n ? `Round ${n[1] ?? n[2]}` : null;
};

/**
 * An MCC schedule notice becomes the round's dates only when every date it gives is printed in the notice text —
 * the approver saw the notice, this checks the reading of it.
 */
export function scheduleUpdate(n: ZynNotice): { ok: true; title: string; data: Record<string, string> } | { ok: false; reason: string } | null {
  if (n.kind !== "schedule" || !/\bMCC\b|medical counselling committee/i.test(n.authority ?? "")) return null;
  const title = scheduleTitle(n.round);
  if (!title) return { ok: false, reason: "schedule notice without a round we know" };
  const steps = STEPS.filter((k) => n.dates[k]);
  if (!steps.length) return { ok: false, reason: "schedule notice without dates" };
  if (!n.dates.result && !n.dates.choice_filling) return { ok: false, reason: "no result or choice-filling date" };
  if (!n.text) return { ok: false, reason: "no notice text to check the dates against" };
  const hay = squash(n.text);
  // 1. The printed date is in the notice, and the step label printed nearest before it is this step's — a result
  //    date of "18.11.2026" that the notice prints after "Reporting" is not the result date.
  const misplaced = steps.filter((k) => {
    const t = n.dates[k]?.text;
    if (!t) return true;
    // Zyn's schedule lines ("Choice filling / locking: 9 – 14 Nov"): a line carrying the date whose label names the step.
    if (n.lines.length) return !n.lines.some((line) => labelledLine(line, squash(t), k));
    return !printedUnder(hay, squash(t), k);
  });
  if (misplaced.length) return { ok: false, reason: `dates not found under their step in the notice text: ${misplaced.join(", ")}` };
  // 2. The machine-readable date says the same day as the printed one.
  const mismatched = steps.filter((k) => {
    const s = n.dates[k];
    return !!s && !!s.text && [s.from, s.to].some((d) => d && !sameDay(s.text as string, d));
  });
  if (mismatched.length) return { ok: false, reason: `dates do not match their printed text: ${mismatched.join(", ")}` };

  const shown = (k: StepKey) => {
    const s = n.dates[k];
    return s?.text ?? range(dayMon(s?.from), dayMon(s?.to)) ?? null;
  };
  const start = dayMon(n.dates.registration?.from ?? n.dates.choice_filling?.from ?? null);
  const end = dayMon(n.dates.result?.from ?? n.dates.result?.to ?? n.dates.choice_filling?.to ?? null);
  const window = range(start, end);
  if (!window) return { ok: false, reason: "dates without a machine-readable from/to" };
  const data: Record<string, string> = { aiq: window, source: `MCC notice${n.publishedOn ? ` of ${dayMon(n.publishedOn) ?? n.publishedOn}` : ""}` };
  const joinBy = dayMon(n.dates.reporting?.to ?? null);
  data.aiq_join_by = joinBy ?? "—";
  if (n.url) data.source_url = n.url;
  for (const k of steps) {
    const v = shown(k);
    if (v) data[k] = v;
  }
  return { ok: true, title, data };
}

/**
 * An MCC notice that changes a round's dates but could not be read into them — "rescheduled", "postponed", "revised",
 * "extended" (for a step the schedule shows), or any schedule notice whose dates did not check out. Its words go on the
 * round's schedule row (`revision`), and every page showing that round's dates says they may change and links MCC's
 * notice, until a schedule for the round is applied (owner, 2026-11-09: "MCC reschedule kardeta hai … kahi galat info
 * dikhate na rahe"). Null for anything else — an MCC result or a seat matrix leaves the dates alone.
 */
const CHANGE_WORDS = /re-?sched|postpon|revis|defer|modif\w*\s+(the\s+)?schedule|change\s+in\s+(the\s+)?schedule|extend|extension/i;
const DATE_STEP_WORDS = /choice|regist|locking|reporting|joining|schedule|date|counsel+ing/i;
// A revised seat matrix, merit list or result moves no date.
const NOT_DATES = /seat\s*matrix|merit|result|allot|vacan/i;
const STRONG_CHANGE = /re-?sched|postpon|defer|extend|extension|change\s+in\s+(the\s+)?schedule/i;
const DATES_NAMED = /schedule|date|choice|regist|locking|reporting|joining/i;
export function scheduleRevision(n: ZynNotice): { title: string; data: Record<string, string> } | null {
  if (!/\bMCC\b|medical counselling committee/i.test(n.authority ?? "")) return null;
  const title = scheduleTitle(n.round) ?? scheduleTitle(n.title);
  if (!title) return null;
  const words = barTitle(n.title);
  if (n.kind === "result" || n.kind === "seat_matrix") return null;
  if (!movesDates(words, n.text)) return null;
  if (n.kind !== "schedule") {
    if (!CHANGE_WORDS.test(words) || !DATE_STEP_WORDS.test(words)) return null;
    // "Postponed", "rescheduled", "extended" move a date whatever they name; "revised" may be a seat matrix or a list.
    if (!STRONG_CHANGE.test(words) && NOT_DATES.test(words) && !DATES_NAMED.test(words)) return null;
  }
  const on = [n.publishedOn, n.approvedAt].find((d) => d && /^\d{4}-\d{2}-\d{2}/.test(d))?.slice(0, 10) ?? "";
  return { title, data: { revision: words.slice(0, 240), revision_url: n.url ?? "", revision_on: on } };
}

/** Applying a round's dates clears any "may change" note on it: the new dates are MCC's latest word. */
const CLEAR_REVISION = { revision: "", revision_url: "", revision_on: "" };

/* ------------------------------------------------------------------ writing */

async function tellTeam(text: string) {
  for (const s of await staffList()) {
    const r = await sendText(s.phone, text, { purpose: "alert" }).catch((e) => ({ sent: false, error: String(e) }));
    if (!r.sent) logError(new Error(`notice alert to ${s.name} failed`), { route: "zynNotices.alert" });
  }
}

/**
 * A board's page furniture that comes along with a notice's title: Odisha's "… Software Solution Provided By - View PDF"
 * (8 Nov 2026), "Click here", "New". Only trailing boilerplate goes — the words the board wrote stay as written.
 */
export const barTitle = (t: string) =>
  t
    .replace(/\s*software solution provided by\b.*$/i, "")
    .replace(/(\s*[-–|:]?\s*(view|download)\s*(the\s*)?(pdf|file|notice)|\s*[-–|:]?\s*click here(\s+to\s+(view|download))?|\s*\bnew!?)+\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim() || t;

/** The words the alerts bar shows for a notice: the authority's name, then the notice's own title. */
function alertTitle(n: ZynNotice): string {
  const who = authorityName(n.authority);
  const words = barTitle(n.title);
  return who && !words.toLowerCase().startsWith(who.toLowerCase()) ? `${who}: ${words}` : words;
}

/** On the alerts bar, unless the same link is already live (the site's own feed may have it). */
async function publishAlert(n: ZynNotice): Promise<number | null> {
  if (n.url) {
    const live = (await db.execute(sql`
      SELECT id FROM live_alerts WHERE link = ${n.url} AND is_active AND (expires_at IS NULL OR expires_at > now()) LIMIT 1`)) as unknown as { id: number }[];
    if (live[0]) return Number(live[0].id);
  }
  // Published on the notice's own date — never after its approval: Zyn has given a deadline as the publication date
  // ("Resignation … upto 5:00 pm of 09/11/2026", approved on the 6th, dated the 9th), which put it at the top of the bar.
  const approved = n.approvedAt && !Number.isNaN(Date.parse(n.approvedAt)) ? new Date(n.approvedAt) : new Date();
  const printed = n.publishedOn && /^\d{4}-\d{2}-\d{2}/.test(n.publishedOn) ? new Date(n.publishedOn) : null;
  const published = printed && printed.getTime() <= approved.getTime() ? printed : approved;
  // Expires 14 days on (as the site's own feed), or two days after the last date the notice gives — its steps, or a
  // date its words name after the day it was published (a deadline; "dated 07.11.2026" is not one).
  const stepDates = STEPS.map((k) => n.dates[k]?.to ?? n.dates[k]?.from)
    .filter((v): v is string => !!v && /^\d{4}-\d{2}-\d{2}/.test(v))
    .map((v) => new Date(v).getTime());
  const named = datesIn(`${n.title} ${n.text}`)
    .map((d) => d.getTime())
    .filter((t) => t > published.getTime() + 86_400_000);
  const last = [...stepDates, ...named].sort((a, b) => a - b).pop();
  let expires = new Date(Date.now() + 14 * 86_400_000);
  if (last) {
    const after = last + 2 * 86_400_000;
    // A notice whose last date has passed is history: a day on the bar at most.
    expires = new Date(Math.max(after, Date.now() + 86_400_000));
  }
  const who = authorityName(n.authority);
  const title = alertTitle(n);
  // One source per authority: the alerts bar shows at most three per source, so MCC never crowds out a state board.
  const source = `zyn:${who ?? "notice"}`.slice(0, 60);
  const rows = (await db.execute(sql`
    INSERT INTO live_alerts (title, link, is_active, order_index, source, source_key, auto, published_at, expires_at)
    VALUES (${title.slice(0, 300)}, ${n.url}, true, 90, ${source}, ${`zyn:${n.id}`}, true, ${published.toISOString()}, ${expires.toISOString()})
    ON CONFLICT (source_key) WHERE source_key IS NOT NULL DO NOTHING
    RETURNING id`)) as unknown as { id: number }[];
  return rows[0] ? Number(rows[0].id) : null;
}

async function applySchedule(title: string, data: Record<string, string>) {
  await db.execute(sql`
    UPDATE content_blocks SET data = COALESCE(data, '{}'::jsonb) || ${JSON.stringify(data)}::jsonb, updated_at = now()
     WHERE collection = 'pg_schedule' AND title = ${title}`);
}

/** Words of a note to a person or a bot, never of an authority's notice title. */
const INSTRUCTION = /\b(banao|bana\s?do|bana\s?ke|banana|karo|kar\s?do|kardo|karna|iska|iske|isko|isme|yaha|poster|please\s+(make|create|post))\b/i;

/**
 * One notice: checked, published or held, its schedule applied or held. An id seen before is skipped — unless Zyn sends
 * it again corrected (zyn-3c, 2026-11-12: a notice whose title is fixed later comes again with the same id and a new
 * `updated_at`; replace it by id, never insert a second). Then a held notice is checked again with its new title and
 * published if it now passes; a published one gets its new title on the alerts bar; one an admin dismissed stays dismissed.
 */
async function take(n: ZynNotice, recheck = false): Promise<"published" | "held" | "seen"> {
  const prev = ((await db.execute(sql`
    SELECT title, url, status, alert_id, payload->>'updated_at' AS updated,
           COALESCE(payload->>'public_brief', '') || '|' || COALESCE((payload->'public_points')::text, '') AS public_text
      FROM zyn_notices WHERE id = ${n.id}`)) as unknown as {
    title: string;
    url: string | null;
    status: string;
    alert_id: number | null;
    updated: string | null;
    public_text: string;
  }[])[0];
  if (prev) {
    const raw = (n.raw ?? {}) as Record<string, unknown>;
    const updated = str(raw.updated_at);
    // A notice stored before Zyn sent `updated_at` counts as changed only if its words or link changed.
    const changed = prev.title !== n.title || prev.url !== n.url || (updated !== null && prev.updated !== null && updated !== prev.updated);
    // `recheck`: a held notice is judged again as it stands (the rules changed, not the notice).
    if (!changed && !(recheck && prev.status === "held")) {
      // The approved public summary (public_brief / public_points, 2026-11-17) reaches notices stored before it existed:
      // the payload is refreshed, nothing else about the notice or its alert changes.
      const publicText = `${str(raw.public_brief) ?? ""}|${raw.public_points == null ? "" : JSON.stringify(raw.public_points)}`;
      if (publicText !== "|" && publicText.replace(/\s+/g, "") !== prev.public_text.replace(/\s+/g, ""))
        await db.execute(sql`UPDATE zyn_notices SET payload = ${JSON.stringify(n.raw)}::jsonb WHERE id = ${n.id}`);
      return "seen";
    }
    if (prev.status !== "held") {
      // Published or dismissed: keep the decision, take the corrected words.
      await db.execute(sql`
        UPDATE zyn_notices SET title = ${n.title}, url = ${n.url}, payload = ${JSON.stringify(n.raw)}::jsonb WHERE id = ${n.id}`);
      if (prev.status === "published" && prev.alert_id)
        await db.execute(sql`UPDATE live_alerts SET title = ${alertTitle(n).slice(0, 300)} WHERE id = ${prev.alert_id} AND source_key = ${`zyn:${n.id}`}`);
      return "seen";
    }
    // Held: checked again below as if new, and the row replaced.
  }
  // CENTAC Puducherry posts its notices as Google Drive files linked from its own site (three PG Medical notices
  // were held on 6 Nov 2026 for it). A Drive file is anybody's, so the alert links the authority's own page instead.
  // DMER Haryana keeps some of its notice files in a cloud bucket (amazonaws.com): the same rule, and the link is its portal.
  if (n.url && /^(drive|docs)\.google\.com$|(^|\.)amazonaws\.com$/.test(hostOf(n.url) ?? "") && n.page && officialLink(n.page))
    n = { ...n, url: portalHome(n.page) };

  let status: "published" | "held" = "published";
  let reason: string | null = null;
  if (!n.approvedAt) [status, reason] = ["held", "not marked approved"];
  else if (!officialLink(n.url, n.page)) [status, reason] = ["held", "link is not on an official domain"];
  else if (offTopic(n.title, n.url)) [status, reason] = ["held", "not MBBS/BDS/NEET PG counselling (AYUSH, a university exam or similar)"];
  else if (barTitle(n.title).split(/[^A-Za-z]+/).filter((w) => w.length >= 3).length < 3)
    [status, reason] = ["held", "the title does not say what the notice is"];
  // A note to Zyn's poster bot sent as the title (2026-11-11: "Pdf is link par hai iske according banao iska poster
  // and link" reached the alerts bar and the notices page). Official titles are never Hinglish instructions.
  else if (INSTRUCTION.test(n.title)) [status, reason] = ["held", "the title reads like an instruction, not the notice's title"];

  // A held notice keeps the alert row it had before it was held (switched off by the hold, not by an admin): published
  // again, that row comes back with the corrected words rather than a second one being refused by its source key.
  let alertId: number | null = null;
  if (status === "published" && prev?.alert_id) {
    await db.execute(sql`
      UPDATE live_alerts SET title = ${alertTitle(n).slice(0, 300)}, link = ${n.url}, is_active = true
       WHERE id = ${prev.alert_id} AND source_key = ${`zyn:${n.id}`}`);
    alertId = Number(prev.alert_id);
  } else if (status === "published") alertId = await publishAlert(n);

  let scheduleStatus: string | null = null;
  let scheduleReason: string | null = null;
  const moves = movesDates(barTitle(n.title), n.text);
  const upd = moves ? scheduleUpdate(n) : null;
  // MCC's own PDF is read by the worker, not through Zyn's wording of it: applied or held (with the note and the alert)
  // from there, and by lib/mccScheduleFiles.ts's sweep if the worker has not got to it in half an hour.
  const queued = status === "published" && moves && isMccPdf(n.url) && (!!upd || !!scheduleRevision(n));
  if (queued) {
    const q = await queueSchedule(n.url as string, n.title, n.publishedOn);
    [scheduleStatus, scheduleReason] =
      q.status === "live" ? ["applied", q.reason] : q.status === "held" ? ["held", q.reason] : ["reading", "the website is reading the dates from MCC's PDF"];
  } else if (upd) {
    if (status !== "published") [scheduleStatus, scheduleReason] = ["held", "notice held"];
    else if (upd.ok) {
      await applySchedule(upd.title, { ...upd.data, ...CLEAR_REVISION });
      scheduleStatus = "applied";
      await tellTeam(
        `📅 Website updated from MCC's notice: ${upd.title} — ${upd.data.aiq}` +
          (upd.data.choice_filling ? `, choice filling ${upd.data.choice_filling}` : "") +
          (upd.data.result ? `, result ${upd.data.result}` : "") +
          `.\n${n.url ?? ""}`,
      );
    } else [scheduleStatus, scheduleReason] = ["held", upd.reason];
  }
  // A notice that moves a round's dates but could not be applied: the pages say the dates may change, with MCC's link.
  if (status === "published" && !queued && scheduleStatus !== "applied") {
    const rev = scheduleRevision(n);
    // The round the note belongs on: never one whose joining date has passed (a note on Round 1 stood there for weeks).
    const open = rev ? await roundStillOpen(rev.title, rev.data.revision_on || istDay(new Date())) : null;
    if (rev && open) {
      rev.title = open;
      await applySchedule(rev.title, rev.data);
      scheduleStatus ??= "flagged";
      scheduleReason = [scheduleReason, "pages now say the dates may change and link MCC's notice"].filter(Boolean).join("; ");
      await tellTeam(
        `⚠️ MCC notice for ${rev.title} could not be read into dates: "${rev.data.revision}".\n` +
          `The website now says the dates may change and links MCC's notice. Put the new dates in Admin → Content → ` +
          `NEET PG · MCC schedule and empty its "MCC notice: dates may change" line (or approve MCC's revised schedule ` +
          `in Zyn, which clears it).\n${n.url ?? ""}`,
      );
    }
  }

  await db.execute(sql`
    INSERT INTO zyn_notices (id, title, url, authority, state, kind, round, approved_at, payload, status, reason,
                             schedule_status, schedule_reason, alert_id, decided_at)
    VALUES (${n.id}, ${n.title}, ${n.url}, ${n.authority}, ${n.state}, ${n.kind}, ${n.round},
            ${n.approvedAt}, ${JSON.stringify(n.raw)}::jsonb, ${status}, ${reason},
            ${scheduleStatus}, ${scheduleReason}, ${alertId}, ${status === "published" ? new Date().toISOString() : null})
    ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, url = EXCLUDED.url, authority = EXCLUDED.authority, state = EXCLUDED.state,
           kind = EXCLUDED.kind, round = EXCLUDED.round, approved_at = EXCLUDED.approved_at, payload = EXCLUDED.payload,
           status = EXCLUDED.status, reason = EXCLUDED.reason, schedule_status = EXCLUDED.schedule_status,
           schedule_reason = EXCLUDED.schedule_reason, alert_id = EXCLUDED.alert_id, decided_at = EXCLUDED.decided_at
     WHERE zyn_notices.status = 'held'`);
  // A published notice changes the notices page, its state's pages, and — an MCC notice — every page that prints MCC's
  // dates: tell search engines at once (lib/notifyChange.ts; 2026-11-18, after the Round 2 hold went unseen by Google).
  if (status === "published") {
    const { notifyChange, schedulePaths, statePaths } = await import("@/lib/notifyChange");
    const mcc = /\bMCC\b/i.test(n.authority ?? "") || scheduleStatus === "applied" || scheduleStatus === "flagged";
    // The state's own round pages list this notice too (lib/stateRoundPages.ts).
    const rounds = n.state
      ? await import("@/lib/stateRoundPages").then((m) => m.getStateRoundLinks(n.state!)).then((r) => r.entries.map((e) => e.path)).catch(() => [] as string[])
      : [];
    await notifyChange(
      ["/neet-counselling-updates", ...(n.state ? statePaths(n.state) : []), ...rounds, ...(mcc ? await schedulePaths() : [])],
      `notice ${n.id}: ${n.title.slice(0, 80)}`,
    ).catch(() => undefined);
  }
  return status;
}

/* ------------------------------------------------------------------ the run */

/** The notice key: its own if one is saved, else the AH Counselor lead-sync key — Zyn uses the same key for both (2026-11-05). */
export async function noticeKey(): Promise<string | null> {
  return (await getIntegration("zyn.notices.key")) ?? (await getIntegration("counselor.sync_key"));
}

export interface RunSummary {
  at: string;
  ok: boolean;
  skipped?: string;
  error?: string;
  received: number;
  published: number;
  held: number;
  cursor: string | null;
}

async function fetchApproved(base: string, key: string, since: string | null, limit = 100) {
  const u = new URL(base);
  if (since) u.searchParams.set("since", since);
  u.searchParams.set("limit", String(limit));
  const res = await fetch(u, { headers: { "X-AH-Sync-Key": key, accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`Zyn answered ${res.status}`);
  const body = (await res.json()) as unknown;
  const list = Array.isArray(body) ? body : Array.isArray((body as { notices?: unknown }).notices) ? (body as { notices: unknown[] }).notices : [];
  const next = !Array.isArray(body) ? str((body as { next?: unknown }).next) : null;
  return { list: list.filter((x): x is Record<string, unknown> => !!x && typeof x === "object"), next };
}

export async function runZynNotices(opts: { force?: boolean } = {}): Promise<RunSummary> {
  const at = new Date().toISOString();
  const summary: RunSummary = { at, ok: true, received: 0, published: 0, held: 0, cursor: null };
  await sweepLateSchedules().catch((e) => logError(e, { route: "zynNotices.sweepLateSchedules" }));
  const [url, key, enabled, cursor] = await Promise.all([
    getIntegration("zyn.notices.url"),
    noticeKey(),
    getIntegrationFlag("zyn.notices.enabled"),
    getIntegration("zyn.notices.cursor"),
  ]);
  summary.cursor = cursor;
  if (!url || !key) return { ...summary, skipped: "no endpoint or key yet" };
  if (!enabled && !opts.force) return { ...summary, skipped: "switched off" };
  try {
    // The first read takes only the last week (as the site's own feed): with no cursor, weeks of approved notices would
    // otherwise land on the alerts bar at once, each for 14 days.
    const since = cursor ?? new Date(Date.now() - 7 * 86_400_000).toISOString();
    const { list, next } = await fetchApproved(url, key, since);
    summary.received = list.length;
    let newest = cursor;
    for (const r of list) {
      const n = normalise(r);
      if (!n) continue;
      const s = await take(n);
      if (s === "published") summary.published++;
      if (s === "held") summary.held++;
      // Zyn's cursor follows the later of approval and correction (2026-11-12); `next` is used when it comes.
      const upd = str(r.updated_at);
      const mark = upd && n.approvedAt && upd > n.approvedAt ? upd : n.approvedAt;
      if (mark && (!newest || mark > newest)) newest = mark;
    }
    const nextCursor = next ?? newest;
    if (nextCursor && nextCursor !== cursor) await setIntegration("zyn.notices.cursor", nextCursor);
    summary.cursor = nextCursor ?? cursor;
  } catch (error) {
    summary.ok = false;
    summary.error = error instanceof Error ? error.message : String(error);
    logError(error, { route: "zynNotices.run" });
  }
  await setIntegration("zyn.notices.last", JSON.stringify(summary));
  return summary;
}

/**
 * Notices held only because their link was "not on an official domain", judged again by today's rules — run once after a
 * host is added to PORTAL_HOSTS (`POST /api/cron/notices {"recheck": true}`). Only the last two weeks: an older notice
 * would reach the alerts bar already expired. Every other check (approved, on topic, a real title) still applies.
 */
export async function recheckHeld(days = 14): Promise<{ checked: number; published: number; held: number }> {
  const rows = (await db.execute(sql`
    SELECT payload FROM zyn_notices
     WHERE status = 'held' AND reason = 'link is not on an official domain' AND received_at > now() - make_interval(days => ${days})
     ORDER BY received_at`)) as unknown as { payload: unknown }[];
  const out = { checked: 0, published: 0, held: 0 };
  for (const r of rows) {
    const n = normalise((typeof r.payload === "string" ? JSON.parse(r.payload) : r.payload) as Record<string, unknown>);
    if (!n) continue;
    out.checked++;
    const s = await take(n, true);
    if (s === "published") out.published++;
    else out.held++;
  }
  return out;
}

/** The admin's "Test" button: one record, nothing written. */
export async function testZynEndpoint(): Promise<{ ok: boolean; message: string }> {
  const [url, key] = await Promise.all([getIntegration("zyn.notices.url"), noticeKey()]);
  if (!url || !key) return { ok: false, message: "Save the endpoint and the key first." };
  try {
    const { list } = await fetchApproved(url, key, null, 1);
    return { ok: true, message: list.length ? `Connected. Latest approved notice: “${str(list[0].title) ?? "untitled"}”.` : "Connected. No approved notices yet." };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : String(error) };
  }
}

/* ------------------------------------------------------------------ the admin's decisions */

export async function noticeList(limit = 60) {
  return (await db.execute(sql`
    SELECT id, title, url, authority, state, kind, round, approved_at, status, reason, schedule_status, schedule_reason,
           alert_id, received_at, decided_at
      FROM zyn_notices ORDER BY received_at DESC LIMIT ${limit}`)) as unknown as Record<string, unknown>[];
}

/** Publish a held notice anyway (the admin has looked at it), or dismiss it. */
export async function decideNotice(id: string, action: "publish" | "dismiss" | "apply-schedule"): Promise<{ ok: boolean; message: string }> {
  const rows = (await db.execute(sql`SELECT payload, status, schedule_status FROM zyn_notices WHERE id = ${id}`)) as unknown as {
    payload: unknown;
    status: string;
    schedule_status: string | null;
  }[];
  if (!rows[0]) return { ok: false, message: "No such notice." };
  const payload = typeof rows[0].payload === "string" ? JSON.parse(rows[0].payload) : rows[0].payload;
  const n = normalise(payload as Record<string, unknown>);
  if (!n) return { ok: false, message: "The stored notice cannot be read." };
  if (action === "dismiss") {
    await db.execute(sql`UPDATE zyn_notices SET status = 'dismissed', decided_at = now() WHERE id = ${id}`);
    return { ok: true, message: "Dismissed." };
  }
  if (action === "publish") {
    const alertId = await publishAlert(n);
    await db.execute(sql`UPDATE zyn_notices SET status = 'published', reason = NULL, alert_id = ${alertId}, decided_at = now() WHERE id = ${id}`);
    const { notifyChange, statePaths } = await import("@/lib/notifyChange");
    await notifyChange(["/neet-counselling-updates", ...(n.state ? statePaths(n.state) : [])], `notice ${id} published by an admin`).catch(() => undefined);
    return { ok: true, message: "On the alerts bar." };
  }
  if (isMccPdf(n.url) && scheduleUpdate(n)) {
    const q = await queueSchedule(n.url, n.title, n.publishedOn, true);
    if (q.status === "live") return { ok: true, message: "These dates are already on the website." };
    await db.execute(sql`UPDATE zyn_notices SET schedule_status = 'reading', schedule_reason = 'the website is reading the dates from MCC''s PDF' WHERE id = ${id}`);
    return { ok: true, message: "Reading MCC's PDF now. Refresh this page in two minutes." };
  }
  const upd = scheduleUpdate(n);
  if (!upd) return { ok: false, message: "Not an MCC schedule notice." };
  if (!upd.ok) return { ok: false, message: `Not applied: ${upd.reason}. Change the dates in Admin → Page content → MCC schedule.` };
  await applySchedule(upd.title, { ...upd.data, ...CLEAR_REVISION });
  await db.execute(sql`UPDATE zyn_notices SET schedule_status = 'applied', schedule_reason = NULL WHERE id = ${id}`);
  const { notifyChange, schedulePaths } = await import("@/lib/notifyChange");
  await notifyChange(await schedulePaths(), `${upd.title} dates applied by an admin`).catch(() => undefined);
  return { ok: true, message: `${upd.title} dates updated.` };
}

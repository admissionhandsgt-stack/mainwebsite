import { revalidateTag } from "next/cache";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { logError } from "@/lib/logger";
import { staffList } from "@/lib/staffList";
import { sendText } from "@/lib/waGateway";
import { addLatestLine } from "@/lib/cutUpdates";
import { getCounsellingYear } from "@/lib/mccResults";
import {
  NOT_PG_SCHEDULE,
  NO_SUCH_ROUND,
  SCHEDULE_ROUNDS,
  mergeSchedule,
  movesDates,
  readSchedulePdf,
  scheduleSentence,
  shownDays,
  type Grid,
  type Row,
  type ScheduleRoundName,
} from "@/lib/mccSchedulePdf";

/**
 * MCC's schedule PDFs onto the website by themselves (2027-01-02; owner: "aise updates check hoke automatic post hone
 * chahiye"). A file reaches `mcc_schedule_files` in two ways — the mcc-worker finds it on MCC's PG pages (every 15
 * minutes, every 2 in a result window), or a notice from Zyn names it and it is queued here, to be read within a minute —
 * and the worker stores the PDF's tables. `applyScheduleFile` reads them (lib/mccSchedulePdf.ts), changes the admin's
 * pg_schedule rows, adds a line to the cut-off page's updates, tells search engines, and tells the team.
 *
 * What cannot be read or does not fit is never guessed: the round's pages say the dates may change and link MCC's notice
 * (the `revision` note, lib/neetPgSchedule.ts), and the team is asked to put the dates in. Every change keeps the row as it
 * was in `changes`, so it can be put back.
 *
 * Server only.
 */

const rowsOf = <T,>(r: unknown) => r as T[];
const parsed = <T,>(v: unknown): T | null => (v == null ? null : ((typeof v === "string" ? JSON.parse(v) : v) as T));
const MCC_PDF = /^https:\/\/(cdnbbsr\.s3waas\.gov\.in\/s3e0f7a4d0ef9b84b83b693bbf3feb8e6e|mcc\.nic\.in)\/[^\s]+\.pdf$/i;
const SITE = "https://www.admissionhands.com";

async function tellTeam(text: string) {
  for (const s of await staffList()) {
    const r = await sendText(s.phone, text, { purpose: "alert" }).catch((e) => ({ sent: false, error: String(e) }));
    if (!r.sent) logError(new Error(`schedule alert to ${s.name} failed`), { route: "mccScheduleFiles.alert" });
  }
}

async function scheduleRows(): Promise<Partial<Record<ScheduleRoundName, Row>>> {
  const out: Partial<Record<ScheduleRoundName, Row>> = {};
  for (const r of rowsOf<{ title: string; data: unknown }>(await db.execute(sql`SELECT title, data FROM content_blocks WHERE collection = 'pg_schedule' AND is_active`))) {
    const name = SCHEDULE_ROUNDS.find((x) => x.toLowerCase() === (r.title ?? "").trim().toLowerCase());
    if (name) out[name] = Object.fromEntries(Object.entries(parsed<Record<string, unknown>>(r.data) ?? {}).map(([k, v]) => [k, String(v ?? "")]));
  }
  return out;
}

const saveRow = (round: ScheduleRoundName, data: Row) =>
  db.execute(sql`UPDATE content_blocks SET data = ${JSON.stringify(data)}::jsonb, updated_at = now() WHERE collection = 'pg_schedule' AND title = ${round} AND is_active`);

/**
 * The round a "dates may change" note belongs on: the one the notice names while its joining is still open, else the first
 * round still to finish. A note put on a finished round stood there from 7 Dec to 2 Jan, warning nobody about anything.
 */
export async function roundStillOpen(named: string | null, on: string): Promise<ScheduleRoundName | null> {
  const [rows, year] = [await scheduleRows(), await getCounsellingYear()];
  const open = SCHEDULE_ROUNDS.filter((r) => {
    const ends = shownDays(rows[r]?.aiq_join_by, year).pop();
    return !!rows[r] && (!ends || ends >= on);
  });
  return open.find((r) => r === named) ?? open[0] ?? null;
}

/** "MCC notice: dates may change" on a round, with MCC's link; cleared when a newer schedule is applied. */
async function flag(round: ScheduleRoundName, title: string, url: string, on: string) {
  const row = (await scheduleRows())[round];
  if (!row || (row.revision_on ?? "") > on) return;
  await saveRow(round, { ...row, revision: title.slice(0, 240), revision_url: url, revision_on: on });
}

async function refresh(why: string) {
  for (const tag of ["content", "mcc-results", "mcc"]) revalidateTag(tag);
  const { notifyChange, schedulePaths } = await import("@/lib/notifyChange");
  await notifyChange(["/neet-pg-cut-off-reduction", "/neet-counselling-updates", ...(await schedulePaths())], why).catch(() => undefined);
}

interface FileRow {
  url: string;
  year: number;
  title: string;
  on: string;
  status: string;
  tables: unknown;
  body: string | null;
  reason: string | null;
  told: boolean;
}
const fileRow = async (url: string) =>
  rowsOf<FileRow>(await db.execute(sql`SELECT url, year, title, posted_on::text AS "on", status, tables, body, reason, told_at IS NOT NULL AS told FROM mcc_schedule_files WHERE url = ${url}`))[0] ?? null;

async function hold(f: FileRow, rounds: ScheduleRoundName[], reason: string, status: "held" | "late") {
  await db.execute(sql`UPDATE mcc_schedule_files SET status = ${status}, reason = ${reason}, updated_at = now() WHERE url = ${f.url}`);
  await db.execute(sql`UPDATE zyn_notices SET schedule_status = 'held', schedule_reason = ${reason} WHERE url = ${f.url} AND schedule_status IS DISTINCT FROM 'applied'`);
  // Told once: a file first late and then held, or late again and again while MCC's site is down, is one message.
  if (f.told || reason === NOT_PG_SCHEDULE || !movesDates(f.title, f.body ?? "")) return;
  await db.execute(sql`UPDATE mcc_schedule_files SET told_at = now() WHERE url = ${f.url}`);
  const on: ScheduleRoundName[] = [];
  for (const r of reason === NO_SUCH_ROUND ? [] : rounds.length ? rounds : [null]) {
    const round = await roundStillOpen(r, f.on);
    if (!round || on.includes(round)) continue;
    await flag(round, f.title, f.url, f.on);
    on.push(round);
  }
  await tellTeam(
    `⚠️ MCC posted "${f.title}" and the website could not put its dates in by itself: ${reason}.\n` +
      (on.length ? `The ${on.join(" and ")} pages now say the dates may change and link MCC's notice. ` : "") +
      `Please put the dates in Admin → Content → NEET PG · MCC schedule.\n${f.url}`,
  );
  await refresh(`MCC notice held: ${f.title.slice(0, 80)}`);
}

/** The worker has stored a PDF's tables: read, check, apply. `dryRun` reports what it would do and writes nothing. */
export async function applyScheduleFile(url: string, opts: { dryRun?: boolean } = {}): Promise<{ ok: boolean; status: string; message: string }> {
  const f = await fileRow(url);
  if (!f) return { ok: false, status: "unknown", message: "no such file recorded" };
  if (!opts.dryRun && f.status !== "read") return { ok: f.status === "live", status: f.status, message: f.reason ?? "not waiting to be applied" };
  const pdf = { title: f.title, on: f.on, url, tables: parsed<Grid[]>(f.tables) ?? [], text: f.body ?? "" };
  const { updates, problems } = readSchedulePdf(pdf);

  // A file posted before the one a round's dates came from has nothing newer to say about it.
  const newer = rowsOf<{ changes: unknown }>(
    await db.execute(sql`SELECT changes FROM mcc_schedule_files WHERE status = 'live' AND posted_on > ${f.on}::date AND changes IS NOT NULL`),
  ).flatMap((r) => Object.keys(parsed<Record<string, unknown>>(r.changes) ?? {}));
  const rows = await scheduleRows();
  const m = mergeSchedule(rows, updates.filter((u) => !newer.includes(u.round)), pdf, f.year);
  const trouble = [...problems.map((p) => ({ round: p.round, reason: p.reason })), ...m.held];
  const why = [...new Set(trouble.map((t) => (t.round ? `${t.round}: ${t.reason}` : t.reason)))].join("; ").slice(0, 600);
  const named = trouble.map((t) => t.round).filter((r): r is ScheduleRoundName => !!r);
  if (opts.dryRun) return { ok: !trouble.length, status: "dry-run", message: JSON.stringify({ changes: m.changes, same: m.same, past: m.past, held: trouble }) };

  if (!m.changes.length && trouble.length && !m.same.length) {
    await hold(f, named, why, "held");
    return { ok: false, status: "held", message: why };
  }

  // Every round the file speaks for, changed or already right: a file read later but posted earlier leaves them alone.
  const kept = Object.fromEntries([...m.same.map((r) => [r, { same: true }]), ...m.changes.map((c) => [c.round, { before: c.before, after: c.after }])]);
  for (const c of m.changes) await saveRow(c.round, c.after);
  await db.execute(sql`UPDATE mcc_schedule_files SET status = 'live', changes = ${JSON.stringify(kept)}::jsonb, reason = ${why || null}, updated_at = now() WHERE url = ${url}`);
  await db.execute(sql`UPDATE zyn_notices SET schedule_status = 'applied', schedule_reason = ${why || null} WHERE url = ${url}`);
  // A round of the file that did not read while the others did: the pages say so, and the team is told below.
  for (const r of new Set(named)) {
    const round = await roundStillOpen(r, f.on);
    if (round === r) await flag(r, f.title, url, f.on);
  }
  if (!m.changes.length && !trouble.length) return { ok: true, status: "live", message: `already on the site (${[...m.same, ...m.past].join(", ") || "nothing open"})` };

  const main = m.changes.find((c) => updates.some((u) => u.round === c.round));
  const words = main ? scheduleSentence(main.round, main.after) : "";
  // The cut-off page's updates are about the rounds newly eligible candidates can still join.
  if (main && /round 3|stray/i.test(main.round)) await addLatestLine(f.on, words, url);
  await refresh(`MCC schedule applied: ${f.title.slice(0, 80)}`);
  await tellTeam(
    `📅 The website has put in MCC's new dates from "${f.title}":\n` +
      m.changes.map((c) => `• ${c.round}: ${c.after.aiq}${c.before.aiq !== c.after.aiq ? ` (was ${c.before.aiq || "blank"})` : ""}`).join("\n") +
      (words ? `\n${words}` : "") +
      (why ? `\n⚠️ Not put in: ${why}` : "") +
      `\n${url}\nCheck: ${SITE}/neet-pg-choice-filling`,
  );
  return { ok: true, status: "live", message: `${m.changes.map((c) => c.round).join(", ")} updated${why ? `; not put in: ${why}` : ""}` };
}

/** Is this link a PDF on MCC's own site? */
export const isMccPdf = (url: string | null): url is string => !!url && MCC_PDF.test(url);

/** A notice names an MCC schedule PDF: queue it for the worker (within a minute), or say what became of it. */
export async function queueSchedule(url: string, title: string, on: string | null, again = false): Promise<{ status: string; reason: string | null }> {
  const stamp = url.match(/\/uploads\/(20\d\d)\/(\d\d)\/\1\2(\d\d)\d*\.pdf$/i);
  const posted = stamp ? `${stamp[1]}-${stamp[2]}-${stamp[3]}` : on ?? new Date().toISOString().slice(0, 10);
  await db.execute(sql`
    INSERT INTO mcc_schedule_files (url, year, title, posted_on) VALUES (${url}, ${await getCounsellingYear()}, ${title.slice(0, 300)}, ${posted}::date)
    ON CONFLICT (url) DO NOTHING`);
  if (again) await db.execute(sql`UPDATE mcc_schedule_files SET status = 'detected', reason = NULL, updated_at = now() WHERE url = ${url} AND status <> 'live'`);
  const f = await fileRow(url);
  return { status: f?.status ?? "detected", reason: f?.reason ?? null };
}

/** Files the worker has not read in half an hour (it is down, or MCC's site is): the pages and the team are told meanwhile. */
export async function sweepLateSchedules(): Promise<number> {
  const late = rowsOf<FileRow>(
    await db.execute(sql`
      SELECT url, year, title, posted_on::text AS "on", status, tables, body, reason, false AS told FROM mcc_schedule_files
       WHERE status IN ('detected', 'read', 'error') AND told_at IS NULL AND detected_at < now() - interval '30 minutes'`),
  );
  for (const f of late) await hold(f, [], `not read within half an hour${f.reason ? ` (${f.reason.slice(0, 200)})` : ""}`, "late");
  return late.length;
}

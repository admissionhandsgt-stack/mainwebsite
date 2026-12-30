// Write official 2026-27 PG fees into `fees`, row by row (2026-12-30) — for a state's own order that prices many colleges at
// once, where the rows are already known by id. apply_state_fees.mjs does the same from quota classes and branch names.
//
//   node --env-file=.env.local scripts/apply_fee_rows.mjs <rows.json> [--backup <file.json> --apply]
//   node --env-file=.env.local scripts/apply_official_fees.mjs --restore <file.json>          (the same backup format)
//
// <rows.json>: { state, note, rows: [ { id, was, fee_inr, fee_usd?, period, label, currency?, source, reason? } ] }
//   was      the fee the row holds now; a row that holds anything else is refused, and nothing at all is written
//   fee_inr  null blanks the row, and then `reason` is what the college's page shows
//   period   'per year' | 'first year' | 'whole course' | 'not stated'
//   label    what the figure is (lib/chance.ts feeKind): "Tuition fee[ - note]" or "Fee (as printed) - note"
//   source   the order or notice, with its date: a row with a source is shown as official
//   listing  true: a correction to the listing's own figure (a dollar fee at an old rate, last year's order). The row stays
//            unofficial (no source, still an approximate bracket on the page), and the same seat's copy of the figure in
//            closing_ranks, which seat_options falls back to, is corrected with it; its old values go to <backup>.ranks.json.
// One transaction; the old values go to --backup first; then seat_options is refreshed. No row is ever inserted.
import { readFileSync, writeFileSync } from "node:fs";
import postgres from "postgres";

const argv = process.argv.slice(2);
const opt = (k) => (argv.includes(`--${k}`) ? argv[argv.indexOf(`--${k}`) + 1] : null);
const file = argv.find((a, i) => !a.startsWith("--") && !argv[i - 1]?.startsWith("--"));
if (!file) throw new Error("usage: apply_fee_rows.mjs <rows.json> [--backup <file> --apply]");
const APPLY = argv.includes("--apply");
const { state, rows } = JSON.parse(readFileSync(file, "utf8"));
const PERIODS = new Set(["per year", "first year", "whole course", "not stated"]);
for (const r of rows) {
  if (r.listing) {
    if (!Number.isInteger(r.id) || !(r.fee_inr > 0) || !(r.was > 0) || r.source) throw new Error(`row ${r.id}: a listing correction needs was and fee_inr, and no source`);
    continue;
  }
  if (!Number.isInteger(r.id) || !r.source?.trim()) throw new Error(`row ${r.id}: needs an id and a source`);
  if (r.fee_inr == null ? !r.reason : !(r.fee_inr > 0) || !PERIODS.has(r.period) || !r.label) throw new Error(`row ${r.id}: incomplete`);
}
if (new Set(rows.map((r) => r.id)).size !== rows.length) throw new Error("the same row is priced twice");

const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false });
const current = await sql`
  SELECT f.id, f.institute_id, f.course_id, f.quota_id, i.name AS institute, co.name AS course, q.code AS quota, f.fee_inr, f.fee_usd, f.fee_periodicity,
         f.fee_session, f.year, f.is_carried_forward, f.fee_null_reason, f.hostel_min_inr, f.hostel_max_inr, f.hostel_note,
         f.fee_source, f.fee_label, f.fee_currency, f.fee_components
    FROM fees f JOIN institutes i ON i.id = f.institute_id JOIN courses co ON co.id = f.course_id LEFT JOIN quotas q ON q.id = f.quota_id
   WHERE f.level = 'pg' AND f.id = ANY(${rows.map((r) => r.id)}::int[])`;
const byId = new Map(current.map((r) => [r.id, r]));
const wrong = rows.filter((r) => !byId.has(r.id) || Math.round(Number(byId.get(r.id).fee_inr ?? 0)) !== Math.round(r.was ?? 0));
if (wrong.length) throw new Error(`${wrong.length} rows do not hold the fee expected, e.g. ${JSON.stringify(wrong.slice(0, 3))}: nothing written`);

const moves = new Map();
for (const r of rows) {
  const k = `${r.was ?? "—"} → ${r.fee_inr ?? `blank (${r.reason})`}`;
  const m = moves.get(k) ?? { n: 0, colleges: new Set() };
  m.n++;
  m.colleges.add(byId.get(r.id).institute);
  moves.set(k, m);
}
console.log(`${state}: ${rows.length} rows at ${new Set(current.map((r) => r.institute_id)).size} colleges, ` +
  `${rows.filter((r) => (r.was ?? null) !== (r.fee_inr ?? null)).length} change value, the rest gain their source`);
for (const [k, m] of [...moves].sort((a, b) => b[1].n - a[1].n).slice(0, 40)) console.log(`  ${k}   ×${m.n} at ${m.colleges.size} colleges`);
if (moves.size > 40) console.log(`  … ${moves.size - 40} more`);

if (!APPLY) {
  console.log("dry run — nothing written (add --apply)");
} else {
  const backup = opt("backup");
  if (!backup) throw new Error("--apply needs --backup <file.json> for the old values");
  writeFileSync(backup, JSON.stringify(current, null, 1), { flag: "wx" });
  const official = rows.filter((r) => !r.listing);
  const listing = rows.filter((r) => r.listing).map((r) => ({ id: r.id, was: r.was, fee_inr: r.fee_inr, fee_usd: r.fee_usd ?? null }));
  if (listing.some((r) => byId.get(r.id).fee_source)) throw new Error("a listing correction names an official row: nothing written");
  if (listing.length) {
    const ranks = await sql`
      SELECT cr.id, cr.fee_inr FROM jsonb_to_recordset(${sql.json(listing)}) AS v(id int, was real, fee_inr real)
        JOIN fees f ON f.id = v.id
        JOIN closing_ranks cr ON cr.level = 'pg' AND cr.institute_id = f.institute_id AND cr.course_id = f.course_id
                             AND cr.quota_id IS NOT DISTINCT FROM f.quota_id AND cr.fee_inr = v.was`;
    writeFileSync(`${backup}.ranks.json`, JSON.stringify(ranks), { flag: "wx" });
    console.log(`listing corrections: ${listing.length} fee rows, ${ranks.length} copies in closing_ranks`);
  }
  await sql.begin(async (tx) => {
    if (listing.length) {
      await tx`UPDATE closing_ranks cr SET fee_inr = v.fee_inr
                 FROM jsonb_to_recordset(${tx.json(listing)}) AS v(id int, was real, fee_inr real) JOIN fees f ON f.id = v.id
                WHERE cr.level = 'pg' AND cr.institute_id = f.institute_id AND cr.course_id = f.course_id
                  AND cr.quota_id IS NOT DISTINCT FROM f.quota_id AND cr.fee_inr = v.was`;
      await tx`UPDATE fees f SET fee_inr = v.fee_inr, fee_usd = COALESCE(v.fee_usd, f.fee_usd), updated_at = now()
                 FROM jsonb_to_recordset(${tx.json(listing)}) AS v(id int, fee_inr real, fee_usd real) WHERE f.id = v.id`;
    }
    for (let i = 0; i < official.length; i += 500) {
      const part = official.slice(i, i + 500).map((r) => ({
        id: r.id, fee_inr: r.fee_inr ?? null, fee_usd: r.fee_usd ?? null, per: r.fee_inr == null ? null : r.period,
        label: r.label ?? null, cur: r.fee_inr == null ? null : r.currency ?? "INR", src: r.source, why: r.reason ?? null,
      }));
      await tx`
        UPDATE fees f SET fee_inr = v.fee_inr, fee_usd = v.fee_usd, fee_periodicity = v.per, fee_session = '2026', year = 2026,
               is_carried_forward = false, fee_null_reason = v.why, fee_source = v.src, fee_label = v.label, fee_currency = v.cur,
               fee_components = NULL, updated_at = now()
          FROM jsonb_to_recordset(${tx.json(part)}) AS v(id int, fee_inr real, fee_usd real, per text, label text, cur text, src text, why text)
         WHERE f.id = v.id`;
    }
  });
  if (!argv.includes("--no-refresh")) await sql`REFRESH MATERIALIZED VIEW CONCURRENTLY seat_options`;
  console.log(`applied; old values in ${backup}; seat_options ${argv.includes("--no-refresh") ? "NOT refreshed" : "refreshed"}`);
}
await sql.end();

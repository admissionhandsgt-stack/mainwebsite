// Official 2026-27 MBBS fees into `fees` (2026-12-30). The listing's MBBS rows are 2025's and name no quota; they stay in the
// table untouched, and getCollegeFees stops reading them at a college that has an official row.
//
//   node --env-file=.env.local scripts/load_ug_fees.mjs <rows.json> [--backup <file.json> --apply]
//   undo: DELETE FROM fees WHERE level = 'ug' AND fee_source IS NOT NULL (all of it), or load the backup's rows again
//
// <rows.json>: { state, rows: [ { slug, seat, amount, currency?, period, label, source } ] }
//   seat    state | private (the merit seat at a private college where management is a separate one: KEA) | management | nri | institutional | aiq | minority | all | paid | nonnri (every seat but NRI) | general
//   label   lib/chance.ts feeKind: "Tuition fee[ - note]" or "Fee (as printed)[ - note]"
//   source  the order or notice, with its date and address
// The colleges named in the file lose their earlier official MBBS rows first (written to --backup), so a re-run replaces.
import { readFileSync, writeFileSync } from "node:fs";
import postgres from "postgres";

const argv = process.argv.slice(2);
const opt = (k) => (argv.includes(`--${k}`) ? argv[argv.indexOf(`--${k}`) + 1] : null);
const file = argv.find((a, i) => !a.startsWith("--") && !argv[i - 1]?.startsWith("--"));
if (!file) throw new Error("usage: load_ug_fees.mjs <rows.json> [--backup <file> --apply]");
const APPLY = argv.includes("--apply");
const USD = 95.9832; // the rate the MD/MS dollar fees use (FEE_TABLE_NOTE)
const SEATS = {
  state: "State quota", private: "Private quota", management: "Management quota", nri: "NRI quota", institutional: "Institutional quota",
  aiq: "All India Quota", minority: "Minority quota", all: "All seats",
  paid: "Deemed/Paid quota", nonnri: "Non-NRI quota", general: "General quota",
};
const PERIODS = new Set(["per year", "first year", "whole course", "per semester", "not stated"]);
const { state, rows } = JSON.parse(readFileSync(file, "utf8"));
for (const r of rows) {
  if (!r.slug || !SEATS[r.seat] || !(r.amount > 0) || !PERIODS.has(r.period) || !r.source?.trim() || !/^(Tuition fee|Fee \()/.test(r.label ?? ""))
    throw new Error(`incomplete row: ${JSON.stringify(r)}`);
}
const key = (r) => [r.slug, r.seat, r.label].join("|");
if (new Set(rows.map(key)).size !== rows.length) throw new Error("the same seat of a college is priced twice under one label");

const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false });
const slugs = [...new Set(rows.map((r) => r.slug))];
const found = await sql`SELECT id, slug FROM institutes WHERE level = 'ug' AND slug = ANY(${slugs}::text[])`;
const idOf = new Map(found.map((r) => [r.slug, r.id]));
const missing = slugs.filter((s) => !idOf.has(s));
if (missing.length) throw new Error(`unknown colleges: ${missing.join(", ")}`);
const old = await sql`SELECT * FROM fees WHERE level = 'ug' AND fee_source IS NOT NULL AND institute_id = ANY(${[...idOf.values()]}::int[])`;
console.log(`${state}: ${rows.length} fees at ${slugs.length} colleges (replacing ${old.length} official rows)`);

if (!APPLY) console.log("dry run — nothing written (add --apply)");
else {
  const backup = opt("backup");
  if (!backup) throw new Error("--apply needs --backup <file.json>");
  writeFileSync(backup, JSON.stringify(old, null, 1), { flag: "wx" });
  await sql.begin(async (tx) => {
    for (const [k, label] of Object.entries(SEATS))
      await tx`INSERT INTO quotas (code, label) VALUES (${`MBBS-FEE-${k.toUpperCase()}`}, ${label}) ON CONFLICT (code) DO NOTHING`;
    await tx`DELETE FROM fees WHERE id = ANY(${old.map((r) => r.id)}::int[])`;
    const part = rows.map((r) => ({
      inst: idOf.get(r.slug), code: `MBBS-FEE-${r.seat.toUpperCase()}`, usd: r.currency === "USD" ? r.amount : null,
      inr: r.currency === "USD" ? Math.round(r.amount * USD) : r.amount, cur: r.currency ?? "INR", per: r.period, label: r.label, src: r.source,
    }));
    await tx`
      INSERT INTO fees (level, institute_id, course_id, quota_id, fee_session, fee_inr, fee_usd, fee_periodicity, fee_label, fee_currency,
                        year, is_carried_forward, fee_source, updated_at)
      SELECT 'ug', v.inst, (SELECT id FROM courses WHERE name = 'MBBS' ORDER BY id LIMIT 1), q.id, '2026', v.inr, v.usd, v.per, v.label, v.cur,
             2026, false, v.src, now()
        FROM jsonb_to_recordset(${tx.json(part)}) AS v(inst int, code text, usd real, inr real, cur text, per text, label text, src text)
        JOIN quotas q ON q.code = v.code`;
  });
  console.log(`applied; ${old.length} earlier official rows in ${backup}`);
}
await sql.end();

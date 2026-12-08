// MCC extended the reopened resignation of Round 1 and Round 2 seats to 6 PM of 7 Dec 2026 ("The Resignation for Round 1
// and Round 2 of PG 2026 further extended till 6:00 PM, 07.12.2026.", mcc.nic.in, listed 7 Dec). Round 3's hold and its
// "dates may change" line still said 12 noon. The window has closed; MCC has not given Round 3's new dates yet (8 Dec, 4 PM),
// so the hold stays, worded for that.
// When MCC posts Round 3's new dates: put them back and empty hold, hold_url, hold_on, revision, revision_url, revision_on.
//
//   node --env-file=.env.local scripts/sql/pg_schedule_round3_hold_extended_2026_12_08.mjs            dry run
//   node --env-file=.env.local scripts/sql/pg_schedule_round3_hold_extended_2026_12_08.mjs --apply    writes; backup first
//   node --env-file=.env.local scripts/sql/pg_schedule_round3_hold_extended_2026_12_08.mjs --restore  puts the backup back
import fs from "node:fs";
import postgres from "postgres";

const BACKUP = "D:/Admisson Hands/content_backups/pg_schedule_before_round3_hold_extended_2026_12_08.json";
const EXT = "https://mcc.nic.in/the-resignation-for-round-1-and-round-2-of-pg-2026-further-extended-till-600-pm-07-12-2026/";
const apply = process.argv.includes("--apply");
const restore = process.argv.includes("--restore");
const sql = postgres(process.env.DATABASE_URL, { max: 1 });
const parse = (d) => (typeof d === "string" ? JSON.parse(d) : d || {});

if (restore) {
  const saved = JSON.parse(fs.readFileSync(BACKUP, "utf8"));
  for (const r of saved) await sql`UPDATE content_blocks SET data = ${sql.json(r.data)}, updated_at = now() WHERE id = ${r.id}`;
  console.log("restored", saved.length);
  await sql.end();
  process.exit(0);
}

const rows = await sql`SELECT id, title, data FROM content_blocks WHERE collection = 'pg_schedule' AND title = 'Round 3'`;
const PATCH = {
  hold:
    "every candidate step was paused while MCC reopened the resignation of Round 1 and Round 2 seats after the Delhi High Court's order of 3 Dec (W.P.(C) 17874/2026), from 5 PM of 4 Dec to 6 PM of 7 Dec 2026 (extended from 12 noon); MCC has not yet given Round 3's new dates",
  // hold_url stays Notice No. 16 (the hold's own source); the "dates may change" line quotes MCC's notice word for word.
  revision: "The Resignation for Round 1 and Round 2 of PG 2026 further extended till 6:00 PM, 07.12.2026.",
  revision_url: EXT,
  revision_on: "2026-12-07",
};
for (const r of rows) {
  const d = parse(r.data);
  console.log("==", r.title);
  for (const [k, v] of Object.entries(PATCH)) if (d[k] !== v) console.log(`  ${k}: ${JSON.stringify(d[k] ?? null)}\n    →  ${JSON.stringify(v)}`);
}
const alerts = await sql`SELECT id, title, is_active, expires_at FROM live_alerts WHERE id = 372 OR title ILIKE '%Round 3 on hold%'`;
console.log("alerts:", alerts);
if (apply) {
  fs.mkdirSync("D:/Admisson Hands/content_backups", { recursive: true });
  if (!fs.existsSync(BACKUP)) fs.writeFileSync(BACKUP, JSON.stringify(rows.map((r) => ({ id: r.id, title: r.title, data: parse(r.data) })), null, 1));
  await sql.begin(async (tx) => {
    for (const r of rows) await tx`UPDATE content_blocks SET data = ${tx.json({ ...parse(r.data), ...PATCH })}, updated_at = now() WHERE id = ${r.id}`;
    await tx`UPDATE live_alerts SET title = 'MCC: NEET PG Round 3 on hold — resignation of Round 1 & 2 seats closed 7 Dec, 6 PM (extended); new Round 3 dates awaited' WHERE id = 372 AND source_key = 'zyn:03b0b827'`;
  });
  console.log("applied; backup", BACKUP);
} else console.log("dry run — pass --apply");
await sql.end();

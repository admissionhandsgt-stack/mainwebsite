// MCC put NEET PG 2026 Round 3 on hold and reopened resignation of Round 1 and Round 2 seats.
// MCC Notice No. 16, Ref. U-12021/09/2026-MEC, dated 04.12.2026 (read from MCC's own PDF, listed on mcc.nic.in/pg-medical-counselling):
// "In view of the order dated 03/12/2026 issued by the Hon'ble High Court of Delhi in W.P. No (C). 17874/2026 … Resignation
// facility is being re-opened … from 05:00 PM of 04.12.2026 upto 12:00 Noon of 07.12.2026. Hence all other activity of candidates
// will be kept on hold till resignation is completed. Counselling process will resume once resignation process is completed."
// Zyn published the notice on the alerts bar (live_alerts 372) but filed it under Round 1, so Round 3's row kept the
// 16 Nov dates (AIQ 26 Nov – 4 Dec, join by 12 Dec), which no longer stand.
//
// Round 3 gets the hold + the "dates may change" line; its dates and the stray round's become "awaited", worded as the
// Round 2 rescheduling of 2026-11-05 was (they sit in "Round 3 of MCC's counselling runs {window}." and in tables).
// When MCC posts Round 3's new dates: put them back and empty hold, hold_url, hold_on, revision, revision_url, revision_on.
//
//   node --env-file=.env.local scripts/sql/pg_schedule_round3_hold_2026_12_05.mjs            dry run
//   node --env-file=.env.local scripts/sql/pg_schedule_round3_hold_2026_12_05.mjs --apply    writes; backup first
//   node --env-file=.env.local scripts/sql/pg_schedule_round3_hold_2026_12_05.mjs --restore  puts the backup back
import fs from "node:fs";
import postgres from "postgres";

const BACKUP = "D:/Admisson Hands/content_backups/pg_schedule_before_round3_hold_2026_12_05.json";
const URL16 = "https://cdnbbsr.s3waas.gov.in/s3e0f7a4d0ef9b84b83b693bbf3feb8e6e/uploads/2026/12/20261204391808519.pdf";
const apply = process.argv.includes("--apply");
const restore = process.argv.includes("--restore");
const sql = postgres(process.env.DATABASE_URL, { max: 1 });
const parse = (d) => (typeof d === "string" ? JSON.parse(d) : d || {});

const rows = await sql`SELECT id, title, data FROM content_blocks WHERE collection = 'pg_schedule' AND title IN ('Round 3', 'Stray vacancy')`;

if (restore) {
  const saved = JSON.parse(fs.readFileSync(BACKUP, "utf8"));
  for (const r of saved) await sql`UPDATE content_blocks SET data = ${sql.json(r.data)}, updated_at = now() WHERE id = ${r.id}`;
  console.log("restored", saved.length);
  await sql.end();
  process.exit(0);
}

const PATCH = {
  "Round 3": {
    aiq: "later than planned — MCC is rescheduling it (new dates awaited)",
    aiq_join_by: "—",
    state: "as each state notifies — MCC's revised dates awaited",
    state_join_by: "—",
    hold:
      "every candidate step is paused while MCC reopens the resignation of Round 1 and Round 2 seats, from 5 PM of 4 Dec to 12 noon of 7 Dec 2026, after the Delhi High Court's order of 3 Dec (W.P.(C) 17874/2026); MCC will resume the counselling and give new Round 3 dates once the resignation window closes",
    hold_url: URL16,
    hold_on: "2026-12-04",
    revision:
      "Resignation facility is being re-opened from 05:00 PM of 04.12.2026 upto 12:00 Noon of 07.12.2026; all other activity of candidates will be kept on hold till resignation is completed, and the counselling process will resume once resignation process is completed (Notice No. 16)",
    revision_url: URL16,
    revision_on: "2026-12-04",
  },
  "Stray vacancy": {
    aiq: "after Round 3 — MCC's revised dates awaited",
    aiq_join_by: "—",
    state: "as each state notifies",
    state_join_by: "—",
  },
};

for (const r of rows) {
  const d = parse(r.data);
  const p = PATCH[r.title];
  console.log("==", r.title);
  for (const [k, v] of Object.entries(p)) if (d[k] !== v) console.log(`  ${k}: ${JSON.stringify(d[k] ?? null)}  →  ${JSON.stringify(v)}`);
}

if (apply) {
  fs.mkdirSync("D:/Admisson Hands/content_backups", { recursive: true });
  if (!fs.existsSync(BACKUP)) fs.writeFileSync(BACKUP, JSON.stringify(rows.map((r) => ({ id: r.id, title: r.title, data: parse(r.data) })), null, 1));
  await sql.begin(async (tx) => {
    for (const r of rows) await tx`UPDATE content_blocks SET data = ${tx.json({ ...parse(r.data), ...PATCH[r.title] })}, updated_at = now() WHERE id = ${r.id}`;
    await tx`UPDATE live_alerts SET title = 'MCC: NEET PG Round 3 on hold — resignation of Round 1 & 2 seats reopened, 4 Dec 5 PM to 7 Dec 12 noon (Notice No. 16)' WHERE id = 372 AND source_key = 'zyn:03b0b827'`;
  });
  console.log("applied; backup", BACKUP);
} else console.log("dry run — pass --apply");
await sql.end();

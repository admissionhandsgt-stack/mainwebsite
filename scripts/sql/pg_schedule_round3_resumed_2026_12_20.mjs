// MCC's PG page has said "Choice filling is available now …" since 10 Dec 2026 (https://mcc.nic.in/choice-filling-is-available-now/,
// still listed on 20 Dec), with no last date and no new Round 3 schedule. Round 3's page still said every candidate step was
// paused. The hold stays (it keeps the old dates out of the search answers); `resumed` says what MCC has posted since.
// Safe before the release that reads `resumed` (an older release ignores it and prints the hold).
// When MCC posts Round 3's new dates: put them in and empty hold*, resumed*, revision*.
//
//   node --env-file=.env.local scripts/sql/pg_schedule_round3_resumed_2026_12_20.mjs [--apply | --restore]
import fs from "node:fs";
import postgres from "postgres";

const BACKUP = "D:/Admisson Hands/content_backups/pg_schedule_before_round3_resumed_2026_12_20.json";
const sql = postgres(process.env.DATABASE_URL, { max: 1 });
const parse = (d) => (typeof d === "string" ? JSON.parse(d) : d || {});

if (process.argv.includes("--restore")) {
  for (const r of JSON.parse(fs.readFileSync(BACKUP, "utf8"))) await sql`UPDATE content_blocks SET data = ${sql.json(r.data)}, updated_at = now() WHERE id = ${r.id}`;
  console.log("restored");
  await sql.end();
  process.exit(0);
}

// No "10 Dec" in aiq: roundSchedule() reads the last date in it as the day the result is due.
const PATCH = {
  aiq: "choice filling has reopened; MCC has not posted its last date or the result date",
  hold:
    "every candidate step was paused from 4 Dec 2026 while MCC reopened the resignation of Round 1 and Round 2 seats after the Delhi High Court's order of 3 Dec (W.P.(C) 17874/2026); that window closed at 6 PM on 7 Dec",
  resumed: "MCC reopened choice filling on 10 Dec 2026; its last date and the result date are not posted",
  resumed_url: "https://mcc.nic.in/choice-filling-is-available-now/",
  resumed_on: "2026-12-10",
};
const rows = await sql`SELECT id, title, data FROM content_blocks WHERE collection = 'pg_schedule' AND title = 'Round 3'`;
if (rows.length !== 1) throw new Error(`expected one Round 3 row, found ${rows.length}`);
const d = parse(rows[0].data);
for (const [k, v] of Object.entries(PATCH)) console.log(`${k}: ${JSON.stringify(d[k] ?? null)}\n  ->  ${JSON.stringify(v)}`);
const [c] = await sql`SELECT slug, fields, jsonb_typeof(fields) AS t FROM content_collections WHERE slug = 'pg_schedule'`;
const list = parse(c.fields);
const fields = [...list, ...["data.resumed", "data.resumed_url", "data.resumed_on"].filter((f) => !list.includes(f))];
console.log("form fields:", c.t, list.length, "->", fields.length);
if (process.argv.includes("--apply")) {
  fs.mkdirSync("D:/Admisson Hands/content_backups", { recursive: true });
  if (!fs.existsSync(BACKUP)) fs.writeFileSync(BACKUP, JSON.stringify(rows.map((r) => ({ id: r.id, title: r.title, data: parse(r.data) })), null, 1));
  await sql.begin(async (tx) => {
    await tx`UPDATE content_blocks SET data = ${tx.json({ ...d, ...PATCH })}, updated_at = now() WHERE id = ${rows[0].id}`;
    // Kept in the shape it is stored in (a JSON string, or an array).
    await tx`UPDATE content_collections SET fields = ${tx.json(c.t === "string" ? JSON.stringify(fields) : fields)} WHERE slug = 'pg_schedule'`;
  });
  console.log("applied; backup", BACKUP);
} else console.log("dry run: pass --apply");
await sql.end();

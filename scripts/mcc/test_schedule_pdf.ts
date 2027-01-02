/**
 * Reads every real MCC NEET PG schedule PDF of 2026-27 (their tables, as the mcc-worker takes them) through
 * lib/mccSchedulePdf.ts and replays the season: after each notice the rows have to say what MCC's PDF says.
 *   npx tsx scripts/mcc/test_schedule_pdf.ts
 */
import { readFileSync } from "node:fs";
import { datesOf, mergeSchedule, movesDates, readSchedulePdf, scheduleSentence, type Row, type SchedulePdf, type ScheduleRoundName } from "../../src/lib/mccSchedulePdf";

const pdfs = JSON.parse(readFileSync("scripts/mcc/fixtures/mcc_schedule_pdfs.json", "utf8")) as SchedulePdf[];
const by = (on: string) => pdfs.find((p) => p.on === on)!;
let bad = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log(ok ? "ok   " : "FAIL ", name, ok ? "" : `\n   got  ${JSON.stringify(got)}\n   want ${JSON.stringify(want)}`);
};
const has = (name: string, row: Row | undefined, want: Row) => eq(name, Object.fromEntries(Object.keys(want).map((k) => [k, row?.[k] ?? ""])), want);

const empty = (): Record<ScheduleRoundName, Row> => ({ "Round 1": { aiq: "—" }, "Round 2": { aiq: "—" }, "Round 3": { aiq: "—" }, "Stray vacancy": { aiq: "—" } });
let rows: Partial<Record<ScheduleRoundName, Row>> = empty();
const post = (on: string, from = rows) => {
  const p = by(on);
  const read = readSchedulePdf(p);
  const m = mergeSchedule(from, read.updates, p, 2026);
  return { read, m, next: { ...from, ...Object.fromEntries(m.changes.map((c) => [c.round, c.after])) } as typeof rows };
};
const play = (on: string) => {
  const r = post(on);
  rows = r.next;
  return r;
};

// 8 Oct: the first schedule, four rounds in one file.
let r = play("2026-10-08");
eq("8 Oct reads whole", [r.read.updates.map((u) => u.round), r.read.problems], [["Round 1", "Round 2", "Round 3", "Stray vacancy"], []]);
// 29 Oct: posted again with round 2's verification moved. Round 1 is what the site's row, typed by hand, says.
r = play("2026-10-29");
eq("29 Oct changes nothing the rows print", [r.read.problems, r.m.changes.length, r.m.held], [[], 0, []]);
has("Round 1 as typed by hand", rows["Round 1"], {
  aiq: "12 – 24 Oct", aiq_join_by: "2 Nov", registration: "12 – 21 Oct, till 12 noon of 21 Oct (fee payment till 3 PM)",
  choice_filling: "13 – 22 Oct, till 10 AM of 22 Oct", choice_locking: "4 PM of 21 Oct to 10 AM of 22 Oct", result: "24 Oct", reporting: "26 Oct – 2 Nov",
});
has("Stray round of October", rows["Stray vacancy"], { aiq: "16 – 24 Dec", aiq_join_by: "31 Dec", registration: "16 – 21 Dec, till 12 noon of 21 Dec (fee payment till 3 PM)", choice_locking: "4 PM of 21 Dec to 11:55 PM of 21 Dec", result: "24 Dec", reporting: "24 – 31 Dec" });

// 7 Nov: round 2's own schedule, one event a line, over two pages.
r = play("2026-11-07");
eq("7 Nov touches round 2 only", [r.m.changes.map((c) => c.round), r.read.problems], [["Round 2"], []]);
has("Round 2 of 7 Nov", rows["Round 2"], {
  aiq: "7 – 17 Nov", aiq_join_by: "24 Nov", registration: "7 – 14 Nov, till 3 PM of 14 Nov (fee payment till 6 PM)", choice_filling: "10 – 15 Nov, till 11:55 PM of 15 Nov",
  choice_locking: "4 PM of 14 Nov to 11:55 PM of 15 Nov", result: "16 Nov (provisional), 17 Nov (final)", reporting: "18 – 24 Nov",
});

// 16 Nov: AIQ & State. Round 1 is over; round 2's old AIQ window must not replace its own dates; 3 and stray get both.
r = play("2026-11-16");
eq("16 Nov leaves round 1", [r.m.past, r.m.held, r.read.problems], [["Round 1"], [], []]);
has("Round 2 keeps its dates, gains the state's", rows["Round 2"], { aiq: "7 – 17 Nov", result: "16 Nov (provisional), 17 Nov (final)", state: "14 – 24 Nov", state_join_by: "30 Nov" });
has("Round 3 of 16 Nov", rows["Round 3"], { aiq: "26 Nov – 4 Dec", aiq_join_by: "12 Dec", result: "4 Dec", state: "4 – 12 Dec", state_join_by: "18 Dec" });
has("Stray of 16 Nov", rows["Stray vacancy"], { aiq: "16 – 24 Dec", aiq_join_by: "31 Dec", state: "22 – 25 Dec", state_join_by: "31 Dec" });

// 20 Nov: the last date of reporting, in a sentence.
r = play("2026-11-20");
has("Round 2's last date of reporting", rows["Round 2"], { reporting: "till 25 Nov, 10 PM", aiq_join_by: "25 Nov", result: "16 Nov (provisional), 17 Nov (final)" });

// 1 Dec: closing times only; the opening days are the row's own.
r = play("2026-12-01");
has("Round 3 of 1 Dec", rows["Round 3"], {
  aiq: "26 Nov – 4 Dec", registration: "26 Nov – 1 Dec, till 4 PM of 1 Dec (fee payment till 6 PM)", choice_filling: "27 Nov – 3 Dec, till 12 noon of 3 Dec", choice_locking: "4 PM of 2 Dec to 12 noon of 3 Dec",
  result: "3 Dec (provisional), 4 Dec (final)", reporting: "5 – 12 Dec", state: "4 – 12 Dec",
});

// 4 Dec: the court's hold, set by hand; 1 Jan: new dates, a month on. The hold goes, December's state and stray dates go.
rows["Round 3"] = { ...rows["Round 3"]!, hold: "on hold", hold_on: "2026-12-04", resumed: "moving again", resumed_on: "2026-12-10", revision: "may change", revision_on: "2026-12-15" };
const older = mergeSchedule({ ...rows, "Round 3": { ...rows["Round 3"]!, hold_on: "2027-01-03" } }, readSchedulePdf(by("2027-01-01")).updates, by("2027-01-01"), 2026);
eq("a hold newer than the schedule stands", [older.changes.length, older.held.map((h) => h.round)], [0, ["Round 3"]]);
const held = { ...rows };
r = play("2027-01-01");
has("Round 3 of 1 Jan", rows["Round 3"], {
  aiq: "1 – 9 Jan", aiq_join_by: "16 Jan", registration: "1 – 6 Jan, till 2 PM of 6 Jan (fee payment till 5 PM)", choice_filling: "2 – 7 Jan, till 11:30 AM of 7 Jan", choice_locking: "5 PM of 6 Jan to 11:30 AM of 7 Jan",
  result: "9 Jan", reporting: "10 – 16 Jan", state: "as each state notifies", state_join_by: "—", hold: "", resumed: "", revision: "",
});
has("December's stray dates are not left standing", rows["Stray vacancy"], { aiq: "after Round 3 — MCC's revised dates awaited", aiq_join_by: "—", state: "as each state notifies", result: "", registration: "" });
r = play("2027-01-02");
// The row as it was typed by hand on 2 Jan 2027, word for word.
has("Round 3 of 2 Jan is the row typed by hand", rows["Round 3"], {
  aiq: "1 – 9 Jan", state: "9 – 16 Jan", result: "9 Jan", source: "MCC's Round 3 schedule of 1 Jan 2027 and the AIQ & State schedule of 2 Jan 2027", reporting: "10 – 16 Jan",
  source_url: by("2027-01-01").url, aiq_join_by: "16 Jan", registration: "1 – 6 Jan, till 2 PM of 6 Jan (fee payment till 5 PM)", state_join_by: "25 Jan", choice_filling: "2 – 7 Jan, till 11:30 AM of 7 Jan", choice_locking: "5 PM of 6 Jan to 11:30 AM of 7 Jan",
});
console.log("     ", scheduleSentence("Round 3", rows["Round 3"]!));
// The same two in the other order: the state file first over December's dates, then the round's own.
let other = post("2027-01-02", held).next;
has("2 Jan first: old steps and the hold go", other["Round 3"], { aiq: "1 – 9 Jan", aiq_join_by: "16 Jan", state: "9 – 16 Jan", state_join_by: "25 Jan", result: "", registration: "", hold: "" });
other = post("2027-01-01", other).next;
has("… then 1 Jan: the same dates", other["Round 3"], { aiq: "1 – 9 Jan", result: "9 Jan", state: "9 – 16 Jan", state_join_by: "25 Jan", aiq_join_by: "16 Jan" });
// Read again, nothing changes.
eq("read twice, nothing changes", [post("2027-01-01").m.changes.length, post("2027-01-02").m.changes.length], [0, 0]);
// An old schedule read after a newer one moves nothing.
eq("December's notice after January's", mergeSchedule(rows, readSchedulePdf(by("2026-11-07")).updates, { ...by("2026-11-07"), on: "2027-01-02" }, 2026).changes.length, 0);

// What must not be read.
const jan = by("2027-01-01");
const spoil = (f: (s: string) => string): SchedulePdf => ({ ...jan, tables: jan.tables.map((t) => t.map((x) => x.map((c) => (c == null ? c : f(c))))) });
const reason = (p: SchedulePdf) => [readSchedulePdf(p).updates.length, readSchedulePdf(p).problems[0]?.reason];
eq("a broken month is not half a range", reason(spoil((c) => c.replace("10th Jan, 2027 to", "10th J an, 2027 to"))), [0, "reporting does not read as a window"]);
eq("a result before choice filling", reason(spoil((c) => (c === "9th Jan, 2027" ? "5th Jan, 2027" : c))), [0, "the result is before choice filling closes"]);
eq("a deadline on another day", reason(spoil((c) => c.replace("02:00 P.M of 6th Jan.", "02:00 P.M of 8th Jan."))), [0, "registration does not read as a window"]);
eq("last year's dates", reason(spoil((c) => c.replace(/2027/g, "2025"))), [0, "the dates are far from the day the schedule was posted"]);
eq("the UG schedule", reason({ ...jan, title: "NEET-UG Schedule- 2026 for MBBS AIQ & State Second Stray Round" }), [0, "a round the site's schedule has no row for"]);
eq("an MDS schedule", reason({ ...jan, title: "Schedule for Round 3 of MDS Counselling 2026" }), [0, "not a NEET PG (MD/MS/DNB) schedule"]);
eq("a notice without a table", reason({ ...jan, tables: [], text: "PG Counselling 2026 schedule will be notified soon." }), [0, "no schedule table in the PDF that the site can read"]);
const clash = { ...rows, "Round 3": { ...rows["Round 3"]!, result: "12 Jan", aiq_join_by: "20 Jan" } };
eq("two sets of dates wait for a person", mergeSchedule(clash, readSchedulePdf(by("2027-01-02")).updates, by("2027-01-02"), 2026).held.length, 1);
eq("year inferred", datesOf("28th Dec. to 3rd Jan., 2027"), ["2026-12-28", "2027-01-03"]);

// Which notices can move a date (MCC's own titles, Nov 2026 – Jan 2027).
const MOVES: [boolean, string, string?][] = [
  [true, "Schedule for Round-2 dated 07.11.2026."],
  [true, "The Registration for Round-3 of PG Counselling has been extended upto 04:00 P.M of 01.12.2026"],
  [true, "Notice for Re-Opening of Resignation of Round-1 & 2, PG-2026 dated 04.12.2026", "Hence all other activity of candidates will be kept on hold till resignation is completed."],
  [true, "AIQ & Sate Schedule for Round 3, PG Counselling 2026 dated 02.01.2027"],
  [true, "Seat matrix for newly approved seats … Therefore round 2 counselling schedule will be rescheduled from 07/11/2026 onwards."],
  [false, "The PwD portal for NEET PG Counselling for Round 3-2026 has been further extended till 06:00 PM on 15.12.2026 for the Primary Assessment Board (Disability Centres)"],
  [false, "Resignation for round 1 joined candidates will be available upto 5:00 pm of 09/11/2026."],
  [false, "Notice for Not Reported candidates of Round-1", "MCC will open Reporting Portal as a last measure for Round-1 tomorrow"],
  [false, "Notice for Resignation dated 24.12.2026", "a Final Opportunity is being provided to resign the seats"],
  [false, "CLEAR VACANCY ROUND 3 (MD/ MS/ DNB) – PG COUNSELLING 2026 dated 02.01.2027.pdf"],
];
for (const [want, title, text] of MOVES) eq(`moves a date? ${title.slice(0, 60)}`, movesDates(title, text), want);

console.log(bad ? `${bad} FAILED` : "all passed");
process.exit(bad ? 1 : 0);

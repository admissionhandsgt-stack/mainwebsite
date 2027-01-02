/**
 * The site's own reader of the state boards: dates printed over a block of links (Gujarat), a January notice still dated
 * last year (Madhya Pradesh), the round and the kind a title names, and what must stay off the MD/MS round pages.
 * Every title is a real one of 2026-27.
 *   npx tsx scripts/mcc/test_state_notices.ts
 */
process.env.DATABASE_URL ||= "postgres://nobody@127.0.0.1:1/none"; // nothing here asks the database
import type { AlertSource } from "../../src/lib/alertFeed";

async function main() {
  const { ALERT_SOURCES, extractItems } = await import("../../src/lib/alertFeed");
  const { mergeNotices, noticeKind, roundNoticesOf, roundOrder } = await import("../../src/lib/stateRoundPages");
  let bad = 0;
  const eq = (name: string, got: unknown, want: unknown) => {
    const ok = JSON.stringify(got) === JSON.stringify(want);
    if (!ok) bad++;
    console.log(ok ? "ok   " : "FAIL ", name, ok ? "" : `\n   got  ${JSON.stringify(got)}\n   want ${JSON.stringify(want)}`);
  };
  const src = (id: string): AlertSource => ALERT_SOURCES.find((s) => s.id === id)!;
  const now = new Date("2027-01-02T12:00:00+05:30");
  const read = (id: string, html: string, at = now) =>
    extractItems(html, src(id).url, src(id), at).map((i) => [i.title, i.publishedOn?.toISOString().slice(0, 10) ?? null, i.exact]);

  eq("Gujarat: the date over the block is every link's date", read("gj-pg", `
    <div>[Date: 02-Jan-2027 01:30 PM]</div><a href="/files/a.pdf">AIQ and STATE schedule for 3rd Round</a>
    <a href="/files/b.pdf">Advertisement for 3rd Round Online Registration</a>
    <div>[Date: 30-Nov-2026 06:00 PM]</div><a href="/files/c.pdf">Advertisement for 2nd Round of Online Allotment &amp; Reporting</a>`),
  [["AIQ and STATE schedule for 3rd Round", "2027-01-02", true], ["Advertisement for 3rd Round Online Registration", "2027-01-02", true], ["Advertisement for 2nd Round of Online Allotment & Reporting", "2026-11-30", true]]);

  const mp = (first: string, second: string) => `<ul><li><a href="/f/1.pdf">Notice Regarding lowering of Qualifying Percentile/Cutoff for NEET PG 2026-27 (${first})</a></li>
    <li><a href="/f/2.pdf">Notice Regarding Extension of last Date of Admission (Second Round) NEET PG counselling 2026 - (Dated-${second})</a></li></ul>`;
  eq("Madhya Pradesh: 01.01.2026 above 15.12.2026 is 2027", read("mp-pg", mp("01.01.2026", "15.12.2026")).map((x) => x[1]), ["2027-01-01", "2026-12-15"]);
  eq("An old January notice keeps its year", read("mp-pg", mp("01.01.2026", "15.12.2025")).map((x) => x[1]), ["2026-01-01", "2025-12-15"]);

  eq("A date written with underscores", read("mp-pg", '<a href="/f/3.pdf">Notice Regarding Resumption of Admission Process of First Round MP State combined NEET PG counselling 2026(26_11_2026)</a>').map((x) => x[1]), ["2026-11-26"]);

  const ROUNDS: [string, number | null][] = [
    ["List of candidates … due to Cancel Seat in Round-02 (MD/MS/DIPLOMA 2026)", 2],
    ["AIQ and STATE schedule for 3rd Round", 3],
    ["Tentative round- II counselling schedule for PG degree/diploma courses", 2],
    ["PG MEDICAL COURSES 2026-Second Phase Allotment Published", 2],
    ["Notice : round 2 registration & resignation of round 1 admitted seat for PG medical (m.d./m.s) courses", 2],
    ["PG NEET Medical Stray Round registration", 4],
    ["Seat Matrix 2026", null],
  ];
  for (const [t, want] of ROUNDS) eq(`round of "${t.slice(0, 60)}"`, roundOrder(t), want);

  const KINDS: [string, string][] = [
    ["List of candidates whose Refundable Security Deposit is forfeited and removed from the Merit list due to Non Reporting in Round-02", "notice"],
    ["PG MEDICAL COURSES 2026- The final allotment list for the second phase will be published later.", "notice"],
    ["Revised Merit list of MD/MS/DNB 3rd Round Counselling 2026-27", "merit"],
    ["Round 2 provisional allotment list of PG medical courses - (2026 - 2027)", "result"],
    ["Non Converted Vacant Seats of Government Quota (SC,ST,SE,EWS) / NRI / PWD Quota After Round-02", "matrix"],
    ["AIQ and STATE schedule for 3rd Round", "schedule"],
    ["Advertisement for 3rd Round Online Registration", "registration"],
  ];
  for (const [t, want] of KINDS) eq(`kind of "${t.slice(0, 60)}"`, noticeKind(t), want);

  const row = (source: string, title: string, pub: string | null, first_read = false) => ({ source, title, url: null, pub, seen: "2027-01-02T06:00:00Z", first_read });
  const shown = (r: ReturnType<typeof row>) => roundNoticesOf([r]).length;
  eq("MD/MS round notice shows", shown(row("py", "Round 2 provisional allotment list of PG medical courses - (2026 - 2027)", "2026-12-05")), 1);
  eq("A PG board's notice need not say PG", shown(row("gj-pg", "AIQ and STATE schedule for 3rd Round", "2027-01-02")), 1);
  eq("NEET MDS stays off", shown(row("py", "Notice : stray round registration for PG dental (m.d.s.) courses", "2026-11-17")), 0);
  eq("Ayurveda stays off", shown(row("hp", "Merit list of MD/MS Ayu. 1st Round Counselling 2026-27", "2026-11-26")), 0);
  eq("Last year's refund lists stay off", shown(row("gj-pg", "List of the successful candidates whose Tuition fee is Refunded in Round 1", "2026-09-16")), 0);
  eq("MBBS stays off", shown(row("gj-ug", "Advertisement for 3rd Round Online Registration", "2026-11-17")), 0);
  eq("Undated and already there when first read: nobody knows its day", shown(row("mh-pg", "PROVISIONAL SELECTION LIST FOR NEET(PG) Round1", null, true)), 0);

  const n = (title: string, day: string, url: string, state = "Puducherry") =>
    ({ state, title, url, on: `${day}T12:00:00+05:30`, exact: true, authority: "CENTAC Puducherry", kind: noticeKind(title), order: roundOrder(title)!, brief: null, points: [] });
  const zyn = [n("[12-12-2026] - NOTICE : EXTENSION OF LAST DATE FOR ROUND 3 REGISTRATION FOR PG MEDICAL (M.D./M.S) COURSES", "2026-12-12", "https://a/1.pdf")];
  const merged = (own: ReturnType<typeof n>[]) => mergeNotices(zyn, own).length;
  eq("One notice from two readers is listed once", merged([n("Notice : extension of last date for round 3 registration for PG medical (m.d./m.s) courses", "2026-12-12", "https://b/2.pdf")]), 1);
  eq("A later extension is another notice", merged([n("Notice : extension of last date for round 3 registration for PG medical (m.d./m.s) courses", "2026-12-18", "https://b/3.pdf")]), 2);
  eq("The same file under http and www is listed once", merged([n("PG round 3 registration extended", "2026-12-12", "http://www.a/1.pdf")]), 1);

  console.log(bad ? `\n${bad} failed` : "\nall good");
  process.exit(bad ? 1 : 0);
}
main();

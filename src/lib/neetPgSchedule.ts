/**
 * MCC's NEET PG counselling schedule, typed in from its own notices (read
 * 2026-10-09). /neet-pg-process said "we do not publish dates here", while every
 * page ranking for "neet pg counselling process" led with this schedule.
 *
 * Tentative by MCC's own word, and revised mid-cycle in most years: when the
 * alert feed carries a "revised schedule" notice, update this file from it.
 * Replace the whole object each cycle. No imports.
 */

export type ScheduleRound = {
  round: string;
  aiq: string;
  aiqJoinBy: string;
  state: string;
  stateJoinBy: string;
  /**
   * MCC's own steps for the round, as its schedule prints them (admin's pg_schedule, 2026-11-05): "neet pg round 2
   * choice filling date" is the largest cluster of searches the site had no answer for. Optional — a round without
   * them shows only the window and the joining date.
   */
  registration?: string;
  choiceFilling?: string;
  choiceLocking?: string;
  result?: string;
  reporting?: string;
  source?: string;
  sourceUrl?: string;
  /**
   * An MCC notice about this round that could not be read into dates (a reschedule, a postponement, an extension, a
   * schedule whose dates did not check out) — set by lib/zynNotices.ts, cleared when a schedule is applied. While it is
   * set, every page showing the round's dates says they may change and links MCC's notice (owner, 2026-11-09: "kahi
   * galat info dikhate na rahe").
   */
  revision?: { title: string; url?: string; on?: string };
  /**
   * MCC has put the round on hold (2026-11-17: Round 2's result "kept on hold" after the Madras High Court's interim
   * stay, MCC Notice No. 10). Set in Admin → Content → "NEET PG · MCC schedule" (`hold`, `hold_url`, `hold_on`); while it
   * is set, the round's page says "on hold" with MCC's reason instead of "expected" or "later than MCC's schedule".
   */
  hold?: {
    text: string;
    url?: string;
    on?: string;
    /**
     * The counselling moves again but MCC has given no new dates (2026-12-20: Round 3's choice filling was back on 10 Dec
     * with no schedule). Set with `resumed`, `resumed_url`, `resumed_on` beside `hold`: the pages say "not out yet" with
     * this line instead of "on hold", while the old dates stay out of the search answers, as under any hold.
     */
    resumed?: { text: string; url?: string; on?: string };
  };
};

export const NEET_PG_SCHEDULE = {
  year: 2026,
  notified: "7–8 October 2026",
  sessionStarts: "20 November 2026",
  sources: [
    {
      label: "NEET-PG schedule 2026 — AIQ, deemed, central and state quota (MCC)",
      url: "https://cdnbbsr.s3waas.gov.in/s3e0f7a4d0ef9b84b83b693bbf3feb8e6e/uploads/2026/10/202610081115756031.pdf",
    },
    {
      label: "Tentative schedule, AIQ and deemed PG counselling 2026, round by round (MCC)",
      url: "https://cdnbbsr.s3waas.gov.in/s3e0f7a4d0ef9b84b83b693bbf3feb8e6e/uploads/2026/10/202610071411981089.pdf",
    },
  ],
  rounds: [
    { round: "Round 1", aiq: "12 – 24 Oct", aiqJoinBy: "2 Nov", state: "21 Oct – 2 Nov", stateJoinBy: "10 Nov" },
    { round: "Round 2", aiq: "6 – 14 Nov", aiqJoinBy: "23 Nov", state: "14 – 23 Nov", stateJoinBy: "30 Nov" },
    { round: "Round 3", aiq: "26 Nov – 4 Dec", aiqJoinBy: "12 Dec", state: "4 – 12 Dec", stateJoinBy: "18 Dec" },
    { round: "Stray vacancy", aiq: "16 – 24 Dec", aiqJoinBy: "31 Dec", state: "22 – 25 Dec", stateJoinBy: "31 Dec" },
  ] as ScheduleRound[],
};

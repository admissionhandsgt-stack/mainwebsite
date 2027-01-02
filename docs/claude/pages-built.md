# Page families built for search — detail moved from CLAUDE.md (2026-12-18)

Covers: Page families built for search: branch x state, cut off reduction, qualifying marks, Hinglish guide, city pages, journey pages, ads landing page, counselling by state, NIRF, login, low score, statistics, PG state / fee / SS pages.
Moved word for word; the hard rules from here are also summarised in CLAUDE.md.

## A PG branch in a state — `/md-ms-india/branches/[slug]/[state]` (2026-10-26)

**Sections before pages (2026-11-12, owner: "itne pages banana sahi hai? … sub section … easy tarika").** The competitor
sitemap study (scratchpad `competitor_page_gap.md`: Formity 9,326 college × branch pages, Careers360 ~11,600, Sartha 439
branch × state) tempted ~10,000 new pages; 1,211 of ours were already "Discovered – not indexed". Measured demand first:
90 days of Search Console + autocomplete gave a few hundred impressions across every branch × state pair, mostly
"<branch> seats in <state>" / "dnb <branch> seats in <state>". So: a page only where a real search exists **and** the page
has its own data; otherwise a section with an anchor on the page Google already ranks. Built: **"<branch> seats in each
state"** on every PG branch page (`lib/branchSeatsByState.ts`, `components/seats/BranchSeatsByState.tsx`, copy
`page.pg_branch.seats_state`) — NMC's approved MD/MS seats per state (colleges, government share) and MCC's running-year
MD/MS and DNB seats of the same specialty (DNB twins matched by `specialtyKey`, e.g. "DNB Dermatology & Venereology" ↔
"MD Dermatology, Venereology & Leprosy", "DNB Orthopedics Surgery" ↔ "MS Orthopaedics"), each row `#seats-<state>`,
plus a FAQ. Seat counts only. Do not widen `BRANCH_STATE_COURSES` without a demand check
(`scripts/tmp/harness/branch_state_demand.ts`).

"MD Radiology cutoff Rajasthan", "MS Orthopaedics seats in Maharashtra": a competitor (Sartha) ranks for these with one
page per state × branch carrying one rank table. Ours, from `lib/branchStateQueries.ts`: the latest live MCC round's last
rank per category in the state (AIQ and deemed paid seats, 3+ colleges, with the score from `score_ranks`), the state's
own results by quota (open merit, each counselling's code, 3+ colleges), the fee per quota as a median and the middle
80% (one figure per college, from `seat_options`, so an official 2026-27 fee wins), MCC's seats in the state, the
state's stipend median and bond (the `pg_seat_terms` caveat), the colleges by name (no rank), FAQs, and links to the
same branch in other states and other branches in the state.

- **Which pages exist:** `BRANCH_STATE_COURSES` (7 clinical branches: Radiology, General Medicine, Dermatology,
  Paediatrics, General Surgery, OBG, Orthopaedics) × every state with `MIN_STATE_COLLEGES` (5) colleges offering the
  branch — 143 pages. Any other pair is a 404. Owner's choice: ~150 first, then more once Google indexes them (492 pairs
  have 3+ colleges). Widen the list in that one constant; sitemap, links and the 404 follow it.
- Linked from the branch page ("<branch> by state" chips) and the PG state page (its branch list links the state page).
  Since 2026-11-09 also from `components/cutoffs/BranchStateIndex` on `/neet-pg-cutoff` and `/md-ms-india/branches`
  (all 143, running comma-separated links — 1,727px on a 390px phone, 778px on a laptop; as pills it was 2,337px):
  the index map of 8 Nov had 68 of the 143 not indexed (22 never discovered) while the strongest PG pages linked none.
  `SEARCH_NAME` gives titles the words people type ("MD Radiology", "MS OBG"). Copy: `page.pg_branch_state.*`.
- **PG closing ranks are All India Ranks everywhere since migration 0045 (2026-10-27).** Every state counselling's
  rows (`rank_basis = 'State/Counselling rank'`, 111,302 of 230,484 PG rows) had carried the state's merit number in
  `closing_rank` — which the predictor, `seat_options`, branch/state ranges and college bands compared with a
  candidate's AIR (a Maharashtra seat closing at merit no. 3,332, AIR 41,327, read as out of reach for AIR 30,000).
  Verified first against Gujarat's own "Institutewise Last Rank of PG-2025" (Compiled_Closure_PG_2025-26_PGMDMS.pdf,
  medadmgujarat.ncode.in): over 1,579 matched cells `ai_rank` = the official NEET rank in 99.6% and `closing_rank` =
  the official general merit no. in 99.7%. So `closing_rank` := `ai_rank` for those rows; the state number stays in
  `counselling_rank`; `rank_basis` still says the state allotted it; UG untouched (no UG state row has an AIR).
  `import_neetpg.mjs` applies the same rule. In bonus-mark states (AP Govt, Odisha, Haryana, UP, Rajasthan, Punjab,
  Bihar — Spearman 0.37–0.77 between state order and AIR) the last admitted may have held an in-service bonus; the
  pages' footnote says so. Undo: `closing_rank = counselling_rank` for those rows, then refresh `seat_options`.
  The "state rank" labels on the state and branch × state pages show only while a figure is still a state number
  (`closing_rank = counselling_rank`), i.e. never after 0045.

## NEET PG cut off reduction — /neet-pg-cut-off-reduction (2026-11-26)

Owner: *"cut off reduction 2026-2027 session ka page bhi banado, kabhi bhi update aa sakta hai … koi bhi advance ya galat
dawa nhi thokna … previous year ka dal denge, is saal ka abhi update nhi hai, jab hoga automatic dal jaye"*.
`lib/cutoffReduction.ts` reads NBEMS's and MCC's notice lists as the alert feed records them (`alert_feed_seen`, sources
`nbems` and `mcc-pg`, every two hours) and the owner-approved Zyn notices: a title that lowers or revises the year's NEET PG
qualifying percentile / cut off (dental, SS, UG and internship "cut-off date" notices excluded) is this year's notice, and
the page turns to "Notice Out" with its link by itself; a state's notice after it is listed once a central one exists. Until
then the page says "no notice lowering it is listed here yet" — never that one is coming or that none will. Figures:
`lib/neetPgQualifying.ts` (NBEMS's notices: 2026 262/244/226 of 720; 2025 276/255/235 of 800, lowered on 13.01.2026 to
103/90/−40 for round 3) — checked twice on 2026-11-26: AMRU Himachal's official copy prints NBEMS's notice word for word
(incl. "no change in the NEET-PG 2025 rank as published"), and NBEMS's own score_ranks put every one of those scores at its
stated percentile. "Candidates at or above" counts score_ranks. natboard.edu.in answers bots 403 (its human check) — never
try to get past it; read an official state copy instead. NEET MDS 2026 (lowered 14 Oct 2026) is a section of its own. A
revised 2026 table, once NBEMS posts one, goes into `NEET_PG_QUALIFYING` as a "lowered" row (the page then prints it beside
the result's). Copy: "Page: NEET PG cut off reduction". Linked from /neet-pg-cutoff and /neet-pg-marks-vs-rank; hubs sitemap,
dated by its newest notice.
**The cut off WAS lowered: 31 Dec 2026.** NBEMS's notice (dated 31-12-2026, on the Health Ministry's letter
U-110011/02/2026-MEC of 30.12.2026) lowers every category by 10 percentile: General/EWS 50th → 40th (262 → **226**), General
PwBD 45th → 35th (244 → **209**), SC/ST/OBC incl. PwBD 40th → 30th (226 → **191**), out of 720; no change in ranks, candidature
provisional, no Round 3 date in it. Read page by page on natboard.edu.in. Counts from NBEMS's result: 1,59,944 at or above 226
(+26,288), 1,72,895 at 209 (+26,325), 1,86,540 at 191 (+26,596).
- **How the wording switches by itself:** `lib/neetPgQualifyingLive.ts` `getMarksInForce()` gives `{now, result, lowered}`; when
  the year has a lowered row, `withLoweredCopy()` puts every `<field>_low` of the page's copy in place of its plain twin. The
  five pages (reduction, qualifying marks, /neet-pg-cutoff, marks vs rank, Round 3 strategy) read it. `{l_*}` tokens = the marks
  in force, `{o_*}` / the plain ones = the marks declared with the result. **A new cycle needs nothing undone**: with no lowered
  row for the year the plain copy shows again.
- **Which row wins:** the marks typed in Admin → Content → "NEET PG: lowered qualifying marks" are live within a minute and win over
  the code's row only when their date is newer (2024 was lowered twice). A second cut in the 2026 cycle is typed there.
- `components/reduction/RevisedMarks.tsx` is the before/after table; `EligibilityCheck` takes `before` and says who is newly in.
- SQL: `neet_pg_2026_lowered_2026_12_31.sql` (admin fields, minutes after the notice) and
  `neet_pg_2026_lowered_after_release_2026_12_31.sql` (hand-typed interim lines back to tokens, Round 3 row, alert bar).
- **Next:** MCC's new Round 3 dates → `pg_schedule` block 199 (`aiq`, `resumed`).

**The question as typed (2026-12-02).** At the end of November the page drew ~7,000 impressions a day, the biggest search
"will neet pg 2026 cut off be reduced" (~1,800 a day at #8.7, 0.1% clicked) — answered only in the FAQ at the foot. While no
notice is listed, the status heading asks it word for word (`status_title`; `status_title_out` "Has … been reduced?" once a
notice is out), its answer gives the record without a forecast ("lowered for every NEET PG from 2021 to {prev_year}, each
time after counselling had begun … known only from NBEMS's notice"), and the title ("NEET PG Cut Off Reduction 2026: Will It
Be Reduced? Latest") and description lead with it. The record was checked: 2021 (−15 percentile), 2022 (20 Oct 2022), 2023
(zero percentile, Sep 2023 — Akashvani's government report), 2024 (15th/10th in Jan 2025, then the 5th percentile in Feb
2025, NBEMS's notice as the press quotes it), 2025 (13 Jan 2026). The earlier-notices intro names 2023's and 2024's, which
the feed does not hold. Copy carries `was` — re-run `seed_page_copy.mjs` after a deploy that changes it.
**The page made the season's offer (same day, owner: "sabse hot selling item … personalised plan … non eligible whi
becomes eligible … state, branch, category, college, year").** Demand first (`scripts/tmp/suggest_reduction.mjs`, Google +
Bing autocomplete, and 90 days of Search Console): ~22,000 impressions on "will … be reduced / reduction 2026" variants,
plus year variants (2022–2027), when / date, news, the court case, zero percentile, −40, registration reopening, Hindi —
and **no search at all for cut off reduction by state, branch, college or category**, so those are sections of this page,
never pages of their own. Added: a personal-plan block under the status (WhatsApp, call, `QuickPgForm` source "Cut off
reduction page — personal plan", the refund strip; points built from the figures below, no success rate, no seat
promise); "who got a seat after last year's reduction" (`lib/cutoffReductionSeats.ts`, tags `mcc` `seat-data`): an
allotment in MCC's rounds after round 2 at an AIR beyond the last rank holding the lowest original cut off of any category
(2025: 235/800 → AIR 1,38,678; rounds 1–2 stopped at 1,38,628) is a seat only the reduction made possible — 2,525 in 2025
at 349 colleges, 850 clinical, 1,066 AIQ, 847 deemed paid, 409 NRI — by branch (linked; last rank only over 3+ colleges),
seat type, category and state, the states' own rounds after round 2 (6,944 seat options beyond that rank, 28 states), and
710 more General/EWS seats between 276 and 235 counted apart so the main figure is a floor; the record 2021–2025
(`hist_rows`, admin lines: 2022's amount is not stated because no source we could check gives it); FAQs for when, how
much, zero percentile, −40, registration, state quota, clinical, which colleges, the court case (Akashvani, Feb 2026),
next year's cut off, Hindi, and Hinglish lines (`site.faq_hinglish.cut_reduction`). No college is named with a count —
a college's count of seats beyond a rank tells its closing rank. Round 3, stray and low-score pages link here; the research
bot's season seeds carry the reduction searches. When NBEMS lowers 2026's, add its rows to `NEET_PG_QUALIFYING` and a line
to `hist_rows`; the seats section keeps showing the year before the counselling year (2025) until the page's year
moves on, so a 2026 version of it would need `getAfterReduction(year)` once 2026's late rounds are in `mcc_allotments`.

**Ready for the day NBEMS lowers it (2026-12-02, owner: "cut off reduction par main focus … ajkal mai down hogi … 1 week
wait nhi kar sakta").** (1) NBEMS's and MCC's PG lists are read every 15 minutes (server crontab
`/api/cron/alerts?only=nbems,mcc-pg`, beside the two-hourly full run); a title `isPgCutReduction()` (lib/cutoffReduction.ts:
a lowering word + a cut off word + NEET PG, not MDS/SS/UG, no other year) seen for the first time re-reads and announces the
reduction, qualifying-marks, cut off, marks-vs-rank and home pages (`notifyChange`: IndexNow, sitemap resubmit, the edge's
old copy dropped) and sends the team one WhatsApp + the owner one Telegram line (`announceCutReduction` in lib/alertFeed.ts,
once per notice via an `alarm.cut-reduction.<hash>` integrations row). **NBEMS's notice list answers the server HTTP 403 (its bot check) since about 29 Oct 2026** (last new `alert_feed_seen` row then) — never try to get past it; so the notice reaches the page through MCC's PG list (read fine), Zyn's owner-approved notices (every 5 minutes after approval) or the admin's typed marks below. Checked on the real titles: it flags "Revised cut-off
scores of NEET-PG 2025 after lowering of qualifying percentiles" for 2025 only. (2) **The revised marks are typed in the admin,
no deploy**: Admin → Content → Text & numbers → "NEET PG: lowered qualifying marks" (`page.pg_qualifying_lowered`: three
scores, three percentiles, the notice's date YYYY-MM-DD, its official link, its title). `lib/neetPgQualifyingLive.ts` uses
them only when whole and plausible (each score ≤ the result's, an official address); then the reduction page shows the
lowered table and "Notice Out" (the typed notice stands in until the feed has NBEMS's), the eligibility checks compare with
the new marks, and /neet-pg-cutoff's table lists it. Later, move the figures into `NEET_PG_QUALIFYING` (code wins) and a
line into `hist_rows`. (3) Both pages are in the edge's and the watcher's `LIVE_PAGE` (crawlers get a copy ≤10 minutes old,
re-read every 10 minutes). (4) A hand-written alerts-bar row (live_alerts 356, `auto = false`, expires mid-January) links
/neet-pg-cut-off-reduction on every page. `/api/cron/revalidate` accepts the `alerts` tag.
**A denial is not a reduction (2026-12-05).** MCC's Notice No. 15 of 03.12.2026, "Advisory for Fake Notice regarding
Percentile Reduction" (no decision taken, the news is fake), matched the lowering words: from 3 Dec 17:37 IST the page said
"Yes, reduced" with "Notice Out" in its title, and the alarm went to the team. `DENIAL` in lib/cutoffReduction.ts (fake,
advisory, rumour, refuted, no decision, not reduced…) now keeps such a title out of `isPgCutReduction` and `current`; it is
kept as `advisories`, and while one is the year's latest word the page says "Not yet" with it (title "… Will It Be
Reduced? MCC, 3 Dec", status, hero, FAQs "is the news true", "vacant seats", Hindi). MCC's files are dated by the day in
the file name (`fileDay`: …/uploads/2026/12/20261203….pdf = 3 Dec), not the upload month the feed stores. A "latest
updates" list (`#latest`) shows MCC's and NBEMS's counselling notices of three weeks plus the admin's lines (`latest_lines`:
"YYYY-MM-DD | what it says | link" — a line whose link is a listed notice explains it, MCC's double listings matched by
`alt`). Round 3's lists of 30 Nov 2026: clear vacancy 10,382, virtual 21,095 (the printed totals at the foot of MCC's
PDFs; news sites add them to "31,000+ vacant"). Search Console, 18 Nov – 3 Dec: the page took 39,545 impressions at
#7.5 (it began at #3–4 on 26 Nov), "neet pg cutoff reduction" 9,193 at #8.0, "will neet pg 2026 cut off be reduced"
7,814 at #8.7, "neet pg revised cut off 2026" variants ~2,500 at #8–9. Before a new reduction-page title, read
`scripts/tmp/red_study_1205.mjs` (site-wide queries on the theme, by page) and `red_qdaily_1205.mjs` (positions by day).
**What the competitors do not have (same day, after reading Careers360, Sartha, ProSyllabus, ZyNerd, CaderaEdu and
ShikshaMed's reduction pages — all print the 262/244/226 table, a 2023–25 history, Round 3 news and the MCC advisory).**
(1) `#percentile-marks`: every percentile 50th → 0th in marks and last AIR for the running year and the year before,
from `score_ranks` (`lib/percentileMarks.ts`). The rule — a score's percentile is the share who scored the same or less;
the cut off at P is the lowest score whose share reaches P — gives back all nine of NBEMS's figures (2026 262/244/226; 2025
276/255/235 and the lowered 103/90/−40), so the table checks itself. It is arithmetic on the result, never a forecast: never
label a 2026 row "expected" or "likely". (2) The eligibility checker prints the score's percentile and, below the cut off,
the lowest percentile that would include it (`check_pct`, `check_pct_below`; both pages). (3) `#round3-vacancy`: MCC's
Round 3 clear (10,382) and virtual (21,095) vacancy lists of 30 Nov 2026 counted by branch, seat type, state and
category — `python scripts/mcc/vacancy_summary.py <clear.pdf> <virtual.pdf> src/data/mccVacancy2026Round3.json …` refuses
to write unless the rows add up to MCC's printed totals; no college is named. **Since 2 Jan 2027 the mcc-worker counts MCC's
new lists by itself** (`lib/mccVacancy.ts`, `mcc-nmc-data.md`; 2 Jan: 11,313 clear, 20,356 virtual); the JSON is the fallback. The Round 3
page links it (`vacancy_link`). (4) FAQs: how the percentile is calculated, the 7th/5th/0th percentile in marks, which
branches are vacant, and the rank-based system the expert committee proposed (Centre to the Supreme Court, 3 Nov 2026 —
LiveLaw, Medical Dialogues; NMC in-principle approval, regulations not drafted). Not used: a "next hearing 19 Jan 2027"
one site printed and nothing else confirmed.

## NEET PG qualifying marks — /neet-pg-qualifying-marks (2026-12-02)

Owner: *"not eligible candidates jo eligible hona chahte hai unke liye personalised counselling + expert seat strategy &
analysis + college fee … targeting karo"*. Searched as "neet pg 2026 qualifying marks" (+ for general / obc / sc, reduced,
pdf), "counselling eligibility criteria 2026", "passing marks", "200 / 250 marks", "direct admission", "failed / not
qualified" — which had landed on /neet-pg-cutoff (closing ranks) at #7–10 (`scripts/tmp/suggest_notqual.mjs`). The page:
the marks category wise with candidates at or above (NBEMS's result; 1,06,016 below every category's mark in 2026); "Did I
qualify?" (`components/reduction/EligibilityCheck`, shared with the reduction page); what else MCC's 2026 bulletin asks
(MBBS, internship by 30 Sep 2026, registration, FMGE — `elig_points`, re-check each year); below the marks: one-to-one
counselling, seat strategy for the rank band, fee terms with college offices **where the college offers them**, documents —
never a promise of eligibility or a seat ("No college can make you eligible, and no one can promise a seat"); the readiness
check (the reduction page's `ready_*` copy); `ExpertPromise variant="fraud"` (seat booking / direct admission, PGMER-2023
4.3 and 4.5: no seat, management or NRI included, without qualifying and counselling); FAQs incl. "Is 200 / 250 marks
qualified" built from NBEMS's marks, and Hinglish lines (`site.faq_hinglish.qualifying`). Copy: "Page: NEET PG qualifying
marks (and below them)". Linked from /neet-pg-cutoff's qualifying section and the reduction page; hubs sitemap, dated like
the reduction page. When this year's cut off is lowered, the page uses the lowered table (`lowered ?? result`).

## Hinglish questions, the Hinglish counselling guide, branch money, city pages (2026-11-11, owner: "bnao jo nhi bana hai")

- **Hinglish FAQs on 10 page types** (`lib/hinglishFaq.ts`, words in Admin → Content → "Site: Hinglish questions on data
  pages", one "Question | Answer" per line): bond, stipend hub and state, marks vs rank, NEET PG cutoff (general view
  only), PG branches, fee hub and state, low score clinical, MD vs DNB, choice filling. Each line's `{tokens}` are the
  page's live figures and **a line whose figure is missing on a page is dropped** (`faqLines`), so nothing prints a
  gap. They join the page's own FAQ list and its FAQPage markup. Latin-script Hinglish, `en-IN`, no hreflang, no `/hi/`.
- **`/neet-pg-counselling-kaise-hoti-hai`** — the beginner's guide in Hinglish (copy "Page: NEET PG counselling kaise
  hoti hai (Hinglish)"): six steps, AIQ vs state with MCC's matrix, round-by-round rules, Freeze/Float, dates from
  `pg_schedule`, deposits, FAQs. Rules only from `lib/choiceFillingRules.ts`; linked from /neet-pg-process, the choice
  filling page and the round pages; in the hubs sitemap dated by the schedule. `lib/pgRoundNow.ts` holds the running
  round and last year's upgrades for both pages. The UG guide waits for the UG 2026 import.
- **A branch's fees, stipend and bond, as searched (owner, mid-task: "md radiology fees… har branch ka… city + state +
  college ke sath jodke")** — `lib/branchMoney.ts`, routed from `pickDraft` before the old college/stipend/bond paths:
  every branch in `BRANCH_WORDS` × fees / stipend / bond × India, a state, a city, one college. Kinds
  `branch-fees[:-state|-city|-college]:<branch>[:<where>]` (the scoped ones are STATE_AWARE in `searchFaq.ts`). Fees: one
  figure per college per kind of college and seat, spread over 3+ colleges, official 2026-27 notice first, whole-course
  and DNB seats out, cheapest/dearest management seat named with its quota; a city or a small state lists each college
  quota by quota. **Slips are never named**: a management/NRI fee under the same college's state-quota fee for the same
  branch, or under a tenth of the branch's middle for that kind of seat. Government colleges show state and AIQ seats
  only. Stipend and bond are `pg_seat_terms` (the caveat in every source line). A college, city or state named gets its
  own figures or nothing. DNB/diploma and INI-CET searches are not answered. "pg fees in pune" (a city, no branch) →
  `cityMoneyDraft`, never one college. Research seeds: branch × fees/stipend/bond, × 8 states, × 10 cities, × 20 colleges.
  QA: `scripts/tmp/harness/money_try.ts "<search>" …`.
- **"Institutional Preference" is a merit (state) quota** in `familyOf` / `FAMILY_SQL` (`lib/pgFeeMatrix.ts`): Gujarat's
  government colleges charge it the government fee; it had been filed as management. The state fee pages' cheapest /
  dearest seat now skips the same two kinds of slip (SDM's ₹25,000, Parul's ₹1,000).
- **City pages — `/medical-colleges` and `/medical-colleges/<city>`** (`lib/cityKey.ts` the cities and their spellings,
  `lib/cityQueries.ts` the data). A college is in a city when a city word is in its name or `institutes.city` and its
  state matches. 3+ MD/MS colleges → a page; 5+ with 3+ publishing a yearly fee → indexed (17 cities on 2026-11-11),
  else `noindex, follow`; under 3 → 404. Each page: every MD/MS college (type from NMC, NMC MD/MS and MBBS seats, fee by
  kind of seat lowest–highest branch with * for a listing figure, stipend), fee bands, MCC's seats, the state authority,
  stipend and bond, branches taught, MBBS colleges, DNB hospitals apart, FAQs (copy "Page: medical colleges in a city").
  In the states sitemap (indexed cities only); linked from the PG state page ("By city") and the state fee page's city
  headings. Menu rows: `scripts/sql/nav_city_kaise_2026_11_11.sql` (after the release). Add a city in `CITIES` when a
  search or a new college needs one.

- **The consent notice was every phone page's LCP (fixed 2026-11-11, commit 1b16508).** `components/analytics/MetaPixel`
  drew its "We use Meta's pixel…" notice after hydration, and on a phone that paragraph was the largest late-painted
  text: PG college page LCP 4.1 s with the content at 1.4 s, PSI 72–85. It now appears only after the first scroll, tap
  or key (LCP stops at the first input; the pixel still waits for consent): LCP 1.4 s, PSI 91–97. **Anything fixed to
  the viewport that a client component draws on load is an LCP candidate** — check `largest-contentful-paint-element`
  in PSI before blaming JS weight. Also checked: the PG college page's HTML is 576 KB (67 KB gzip), half of it the RSC
  payload repeating the tree — the framework's cost, not a component's.
  **Not on `pointerdown`/`touchstart` (same day):** drawn between press and release, the notice landed under the
  finger and the release went to it, so the browser sent the click to `<body>` — a visitor's first tap near the foot of
  the screen did nothing (caught on the notices page's filter chips). It waits for `scroll`, `click` (a finished tap)
  or `keydown`; LCP has already stopped at the pointerdown. **Nothing may appear under the pointer between a press and
  its release.**
- **Search Console "Host status: problems last week" (owner's CSV export, 2026-11-11)** was one request: the apex
  `admissionhands.com` (82 crawls in 90 days, 99% the 301 to www) got a 5xx after 19.5 s around 7 Nov; www (26,448)
  had none and the server was up. **Done 2026-11-12 (owner's OK):** Redirect Rule "Apex to www at the edge (keeps
  /.well-known on origin)" — `(http.host eq "admissionhands.com" and not starts_with(http.request.uri.path, "/.well-known/"))`
  → dynamic `concat("https://www.admissionhands.com", http.request.uri.path)`, 301, query string kept. 77k apex requests a
  month (mostly bots) no longer reach the server; http apex is one hop to https www (was 308 then 301). The ACME path
  still reaches Caddy, so certificate renewals are untouched. Made in the dashboard (Admissionhands.gt profile).

## The NEET PG journey pages (2026-11-12, owner: "candidates unke guardians kin conditions se gujarte honge… target set karo")

The journey study (90 days of GSC + ~4,500 autocomplete searches by stage, `D:/Admisson Hands/seo_data/research_2026_11/
neet_pg_journey_keywords.md`, harness `scripts/tmp/harness/journey*.ts`): the site was seen where it holds data (stipend,
cut off, DNB, fees) and absent where families look for help (counsellor/fraud 4 impressions in 90 days, documents 37,
loans 14, what-next 74). Built the same day, every rule from the authority's own document (an agent's research file,
`official_research.md` in that session's scratchpad; PDFs in `official_pdfs/`):
- **/counselling** — `components/counsel/ExpertPromise.tsx` (copy "Counselling: why an expert counsellor"): not agents,
  not tied to a few colleges, every counselling and seat type, how an expert works the case (profile → strategy → choice
  list → round by round → reporting), "How to choose a NEET PG counsellor" (good signs / walk away if), "Direct admission
  or seat booking: real or fraud?" citing **PGMER-2023 reg. 4.3** ("no medical college/ institution will admit any candidate
  themselves") and **4.5** (₹1 crore per seat, student discharged), FAQ + FAQPage. The `state` variant (choosing + fraud)
  is on every /counselling/neet-pg/<state>. Title "NEET PG Counsellor 2026: Expert Counselling Guidance, All India".
  No self-awarded "best"; the FAQ tells a family how to judge any counsellor.
- **"Where are you right now?" (2026-11-16, owner's OK)** — `components/counsel/WhereNow.tsx` right after the hero on
  /counselling (NEET PG cards + a line to the MBBS states), every /counselling/neet-pg/<state> and /counselling/mbbs/<state>:
  six situations (PG: result out, got a seat, no seat yet, low rank, a budget, reporting; MBBS: rank in hand, state vs AIQ,
  got a seat, private/deemed budget, NRI, next year's NEET UG), each with its free guide (an inline link) and a WhatsApp
  chat prefilled with the situation and the state. All cards shown (no tabs). The running round (Telegram cue) names "No
  seat yet"'s link and messages; a state page's fee link goes to its fee page when it has one. Words: Admin → Content →
  "Counselling: where are you right now?", one line per situation ("situation | text | link words | link | message"; only
  site paths are linked). Taps: `whatsapp_click` with placement `<page>_where_<n>` — read which situation brings leads.
- **/neet-pg-open-states** and **/neet-pg-in-service-quota** — `lib/pgEligibility.ts`: the PG source's "Open States (Private
  Institute seats available for all candidates)" counselling by state, and every quota/category matching `SERVICE_QUOTA_RE`
  by state (MCC's DNB sponsored seats apart). Counts are colleges and **college × branch options, never seats**. No
  "domicile only" list: a state missing from the open list may still open its management seats (Maharashtra's private
  universities do), so the page names only what the results show. In-service rules for six states (Maharashtra 20%, TN
  50% of GQ, Kerala 10%, Gujarat 10% in ten subjects, Rajasthan bonus marks + 50% post-MBBS diploma/DNB, UP weightage +
  DNB) are Admin lines "State | rule | source" with the clause; Karnataka and MP were not verified.
- **/neet-pg-seat-increase** — `lib/seatIncrease.ts`: MCC's matrix as first published (31,708) and the seats its "newly
  added seats" notices added (3,479 in round 2 → 35,187), by matrix, branch, state, college; NMC's approved seats beside.
- **/neet-pg-documents** — MCC's list (bulletin Ch. 12.2 and FAQ 6, essentials marked) and Maharashtra, UP, Rajasthan, TN,
  Kerala, Gujarat (Karnataka = KEA's procedure only; its bulletin was not posted). Admin collection
  **`pg_documents_official`** (one row per authority; `[E] ` marks essential, `## ` a sub-heading), seeded by
  `scripts/seed_pg_documents.mjs` from `lib/pgDocuments.ts`. **Not `pg_documents`** — that is the MD/MS page's own short
  checklist (since Sept), which now links here. The MCC bulletin as posted is "DRAFT – V10 05102026": re-check when MCC revises it.
- **Every document checklist, re-checked against MCC's own 2026 bulletins (2026-11-19, owner: "documents required checklist
  … galat chije … ekdum ache se verify karke sahi karo").** Sources (downloaded and read, never a coaching or news site):
  NEET UG Counselling 2026 Information Bulletin (`uploads/2026/08/20260801170630.pdf`, Q. 32 + chapter 3), NEET UG 2026
  Candidate User Guide (section 8), NEET PG Counselling 2026 Information Bulletin (chapter 4 + 12.2 + FAQ 6). What was wrong:
  the MD/MS page's list (`pg_documents`) had a "NEET PG attempt certificate" no authority asks for, "10–15 photos" / "3
  self-attested copies", domicile as a blanket rule, and no allotment letter or admit card; the MBBS page's (`mbbs_documents`)
  put transfer and migration certificates on MCC's list (they are a college's or state's — now in the note under it); the NRI
  page (`nri_documents` + "Page: NRI documents") described 2025 (documents by email every round, the candidate's passport
  "optional", a self-attested declaration, a "two priority groups" MD/MS rule and an NRI = "182 days abroad" definition) —
  2026 is four categories, upload at registration, MCC's NRI Document Verification Committee before choice filling, passport
  mandatory, the Anshul Tomar rule for sponsors; the MD/MS FAQ (#28 internship by 30 Sep 2026 and the 2026 percentiles,
  #35 Freeze/Float, #36 what a missed deadline costs) and the NRI FAQ (#38, #39, #41, #42). /neet-pg-documents gained MCC's
  "essential" mark on the internship and OBC certificates and the Gazetted Officer rule for translations. Database rows by
  `scripts/sql/documents_facts_2026_11_19.mjs` and `faq_facts_2026_11_19.mjs` (guarded on the old text); the code fallbacks
  match. State lists on /neet-pg-documents were already from each state's 2026 document and were left as they are.
- **/md-vs-dnb** — "Is DNB equal to MD? What the law says": NMC Act 2019 **s. 37(2)** quoted (equivalent in all respects when
  trained in a medical institution with an attached hospital or a 500+ bed hospital; otherwise a year of senior residency
  for teaching), NMC faculty regulations 2025 reg. 7, FNB not for teaching (NBEMS gazette 14 Nov 2022).
- **/neet-pg-choice-filling#security-deposit-refund** — refunds only after every round, within 15/30 days of MCC's notice, to
  the paying account, no interest; forfeited for an unjoined round 2+ seat or a cancelled admission.
- **Low-score page "Drop karein ya seat lein?"** (copy "Page: NEET PG low score — drop or take the seat") — a way to decide,
  MCC's round rules, never a verdict.
- Menu rows `scripts/sql/nav_journey_pages_2026_11_12.sql` (applied). The bot's `JOURNEY_SEEDS` and `JOURNEY_HUBS`
  (lib/serpSuggest.ts, lib/serpResearch.ts) target these pages.
- **Research bot fixes the same day** (lib/huntAnswers.ts): a college answer must fit the city/state/kind the search names
  (`fitsSearch` — "bj medical college pune" had been answered as BJ Ahmedabad, "bharath medical college" as Viswabharathi);
  names match from the start of a word; a fee question gets a fee (last year's listing as a bracket with * when there is no
  2026-27 notice: `college-fee-listed`), never the stipend; a search naming a college we cannot find gets no national figure.
- **MCC's added-seat revisions replace each other** (lib/mccAddedSeats.ts): round 2's list came on 10 Nov and was revised
  three times on 11 Nov, each a new URL — all four were added (45,679 seats in the matrix instead of 35,187) from about
  16:00 IST on 11 Nov until the repair at ~01:45 IST on 12 Nov. Now a newer file of the same round deletes the older
  files' rows; an older one read later is skipped. Superseded files keep status `live` (the worker skips live files)
  with `error = 'superseded by …'` and `imported = 0`.
- **Zyn notices sent again corrected** (lib/zynNotices.ts, zyn-3c's feed change): the same id with a new `updated_at`
  replaces a held copy (re-checked, published if it passes, its old alert row switched back on with the new title); a
  published one takes the new title; a dismissed one stays dismissed. The 00:29 IST run of 12 Nov took both re-sent notices
  with the old code, so the cursor was rewound once by hand to bring DME Chhattisgarh's back.
- **Indexing loop rhythm (owner):** on any quota limit wait 5 min, retry, twice, then a 30-minute break, and again —
  5, 5, 30 — until the queue is done (scratchpad `ah_gsc_loop.js`); a half-hourly session watchdog re-injects it after a
  frozen tab. The queue was rebuilt PG-first: new PG pages, branch × state, DNB/diploma branches, 401 MD/MS colleges.

## The Google Ads landing page after Round 2 — `/neet-pg-round-3-strategy` (2026-11-16)

Owner: "ek dedicated page… Round 2 bhi khtam hogya still not got seat ya jo bande eligible hone ka wait kar rahe hai unko
target kare… mai google ads chala dunga", then "ek dum marketing page chaiye without number claims… aggressive claims +
language + words", then the same evening "english mai karo… Top clinical branches, Top medical colleges… compact". So:
**English** selling copy (no Hinglish), an "Aim higher" block (top clinical branches, top medical colleges, government-fee
seats, budget seats: what the strategy goes after, never a promised result), MCC's dates inside the hero, no ExpertCompare,
and **no figures** (only MCC's dates from `pg_schedule` and round numbers).
Strong but true: every rule is MCC's (`lib/choiceFillingRules.ts` — round 3 no resignation or upgrade, a round 2+ seat not
joined costs the deposit, the stray round only for candidates holding no seat, a state seat joined by the state's round 3
removes you before MCC's stray), the way of working is the team's own, and nothing on it claims a seat, eligibility or a
result. Google Ads' misrepresentation policy (and India's 2024 coaching-ad rules) forbid *claiming* a guarantee; neither
asks for a "nobody can guarantee" disclaimer, so since 2026-12-02 (owner: "are we claiming to guarantee a seat? no") the
page says what we commit to instead (`promise_note`, the FAQ "Do you guarantee a seat?" answered with the work and the refund). Never add "guaranteed", "direct admission",
"100%" or a typed count here — the one exception is the owner's refund promise (`RefundPromise` strip under the form,
linked to its terms; see "The refund promise" above). `noindex, follow`, not in the sitemap or menus (no data of its own; the round pages answer
"neet pg round 3" for search). Sections: hero with the call-back form (`#plan`) and the round clock (dates +
`ScheduleRevisionNote`), aim higher, four situations each with a prefilled WhatsApp, six mistakes, five steps + why us,
FAQs, a closing ask (desktop ~3,400px). Words: Admin → Content → "Page: NEET PG after Round 2 (ads landing page)". Leads: source "Ads landing — NEET
PG after Round 2 (…)"; taps `r3_*` placements. No bottom bar of its own: the site's floating WhatsApp already sits there
on a phone. zyn-92 is researching competitors' ads (Meta Ad Library, Google Ads Transparency Center) for the campaign.

## Counselling by state, NIRF ranks, the login page, UG leads (2026-11-11)

- **`/counselling`, `/counselling/neet-pg/<state>`, `/counselling/mbbs/<state>`** (owner: "best NEET (PG) counsellor in
  <state>… MBBS ke sath + PG alag"): service pages beside the state data pages, which keep the cut off intent. PG: states
  with 3+ MD/MS colleges (24); MBBS: states on NMC's register (34). Each carries the state's own data — its authority
  (used on PG pages only when its scope is "UG and PG") and latest notices, the two counsellings that fill its seats
  (MCC's AIQ / deemed / DNB split for PG), fee middles, stipend and bond with the caveat (PG), the counsellings in our
  results (MBBS) — then how the team works, the playbook, Expert Counselling, FAQs and the enquiry form. The FAQ "Who is
  the best NEET PG counsellor in <state>?" answers with what to look for, never a self-awarded "best". Every word in
  Admin → Content ("Page: NEET PG / MBBS counselling by state", "Page: counselling by state (the index)"); a FAQ whose
  figures a state lacks is left out. `lib/counselStates.ts`, `components/counsel/CounselBlocks.tsx`. In the states
  sitemap (dated by the state's newest notice); linked from both state data pages.
- **NIRF** (`src/data/nirfMedical2025.json`, `lib/nirf.ts`): the official Medical list (top 50, parameter scores) from
  nirfindia.org, each rank mapped by hand to our UG and PG pages — 47 of 50, 88 pages; a university goes to its medical
  college (Amrita → Amrita School of Medicine Kochi, SRM → SRM Medical College, SOA → IMS & SUM, KIIT → KIMS, Datta
  Meghe → JNMC Wardha, AMU → JNMC Aligarh, BHU → IMS BHU). College FAQs answer "<college> rankings" (3,011 impressions a
  month on UG pages, 468 on PG) with the rank, else NMC's facts; and "<college> admissions" (995 + 307) with the
  counsellings and quotas. Add the next year's list as its own file when NIRF publishes it.
- **The login page** is a split screen (`components/auth/LoginShowcase.tsx`): a narrow form, and a panel of preview
  cards — chance words with placeholder names, the newest official notice (live), a counsellor (chosen in Admin by card
  address, default gulshan-tomar, "Admission Counsellor & Strategist") and the document list. Every word in "Page: sign in
  / create account", the form's too (`AuthFlow` `copy`, `LoginFlow` `tabs`).
- **UG leads to the AH Counselor app** — see "The counsellors' Google Sheet": MBBS/BDS students go as NEET UG, kept on
  the app's MBBS side, behind `counselor.ug_enabled` / `counselor.ug_batch`.
- **zyn-3c's complete NEET UG 2026 data** (MCC 70,476 and 34 state counsellings' 3,60,050 allotments; paths in the
  ah-counselor-app memory) is to be imported after its special-stray rebuild (11–13 Nov). The owner's rule for it
  (2026-11-11): never the exact college × seat × round rank in public — bands, group figures over 3+ colleges and counts
  only, so pages rank and families still need a counsellor. Only NEET AIR lines may reach the predictor.

## Low score clinical branches and the statistics page (2026-11-10)

Owner: *"NEET PG / medical seats statistics 2026 banado + Low Score Clinical Branches… sab cheej khullam khulla nhi likhni,
candidate ko counselor par depend karana hai… Just Eligible ko bhi badi clinical branch jaise MD medicine"*.

- **`/neet-pg-low-score-clinical-branches`** (`lib/lowRankClinical.ts`): 13 clinical branches × the last rank admitted in
  MCC's AIQ (open), deemed universities' paid seats and DNB (open), last complete year and the running year so far, each with
  the score it held (`score_ranks`) — over 3+ colleges, no college named. A "What this table cannot tell you" block (which
  colleges, fee, bond, round) sends the reader to WhatsApp / call / predictor. Copy `page.pg_low_clinical.*`.
  **Rewritten as a landing page the same evening** (owner: "marketing ads ki trh banana tha… keywords target kare…
  counselors ne strategy ke sath ye seat dilwayi"): searched words from GSC ("neet pg rank vs branch", "50k rank in neet pg",
  "1 lakh rank", "neet pg 300 marks", "rank required for md medicine", "clinical branches in neet pg"). Order: hero "NEET PG
  low rank? A clinical branch is still possible." → the running round's choice-filling strip (dates from `pg_schedule`) → one
  card per rank milestone (`RANK_MILESTONES` 25K…2L: branches whose last seat went at that rank or later, per family, with the
  score, and a WhatsApp button prefilled with the rank) → "How our counsellors find a clinical seat" (six steps, the team's
  own account of its work) → **students' seats** → the table → routes → counsellor block → `ExpertCompare` → FAQs → lead form
  (`#get-plan`). **Students' seats come only from Admin → Content → "Low rank clinical: students' seats"
  (`low_rank_cases`, `scripts/sql/low_rank_cases_collection_2026_11_10.sql`): real students, with permission; no rows → no
  section. Never write one in code or copy.** Re-run `seed_page_copy.mjs` after the deploy (the hero fields carry `was`).
  Later the same night: "Just eligible or just qualified" block (deepest clinical seat, MCC's stray count, checklist),
  marks cards (400/350/300/250/200 → rank → branches last year), AIQ last rank per category (Open/EWS/OBC/SC/ST,
  `aiqByCategory`), "Lowest NEET PG rank for <branch>" ×13, and **example plans** (AIR ~40K govt-fee, ~1 lakh paid,
  ~1.6 lakh just qualified — each a round-by-round plan built from the data, labelled "Example plan", never a student).
  The owner asked for invented "we got this seat at this rank" stories; the answer was the example plans plus the
  real-cases slot — a made-up student outcome stays out.

### Search pages from the keyword research (2026-10-08)

14,100 Google + Bing autocomplete phrases for ~80 NEET UG / PG / super-speciality seeds, clustered by
intent. Biggest by weight: counselling intent (AIQ vs state quota), **fees** (private/deemed/management/
NRI/stipend), rounds and schedules, **branch-wise cutoffs**, predictor, national cutoffs, BDS/AYUSH, NEET SS.
Four pages answer the clusters our data covers and nothing did — all in `lib/cutoffHubQueries.ts`,
linked from the header dropdowns and footer (`scripts/sql/nav_search_pages_2026_10.sql`):

| Route | Answers |
|---|---|
| `/neet-ug-cutoff` | AIQ MBBS + BDS closing ranks by category; the year in progress shown apart |
| `/neet-pg-cutoff` | AIQ PG by category, then branch-wise for `?category=` (own canonical per category) |
| `/md-ms-india/stipend` | Monthly first-year stipend by state, govt vs private, top 25 colleges |
| `/bds-india` | All 326 BDS colleges by state + AIQ BDS cutoff |

- **Ranges over a named group, never a seat row** — category / branch / state, both ends labelled
  ("round 1 close", "last admitted"). No gate needed; per-college rows stay behind it.
- **A year's cutoff comes from `closing_ranks` for that year**, never `seat_options` — the view keeps a
  seat's *latest* year, so seats with 2026 rounds vanish from a 2025 summary. "Complete" year = has R3.
- The AIQ filter is the quota label (`All India%` / `AIQ%`): the same counselling also allots ESI, DU,
  NRI and management seats that close at entirely different ranks.
- Stipend: `per_month` rows only, latest year per college. No bond data exists (`fees.bond_years` empty).
- **Not built, and why:** UG marks-vs-rank needs a score–rank table NTA does not publish (PG's is
  built since 2026-10-26, see "NEET PG marks vs rank"). Counselling news needs someone to write it — the biggest cluster.

### PG state, PG fee and NEET SS pages (2026-10-08)

| Route | From | Rule worth knowing |
|---|---|---|
| `/md-ms-india/states` + `/[slug]` (35) | `lib/pgStateQueries.ts` | Each counselling's **own open-category code** — GEN almost everywhere, but Karnataka GM, J&K OM, Tamil Nadu "OC Open", Kerala SM, Gujarat GQ-OP/UQ-OP/IQ-OP, Goa "Group 1 - GEN" (`OPEN_CATEGORY_CODES`). A state with an empty quota table has an unmapped code. Grouped by quota alone: Karnataka files its private seats under both KEA and "Open States" |
| `/md-ms-india/private-college-fees`, `/md-ms-india/deemed-universities` | `lib/pgFeeQueries.ts` | **Median and 10th–90th percentile**, labelled so. The extremes of published PG fees hold slips (a ₹1,000 private PG fee) — a percentile reports without inventing a floor. Quota families as in quotaQueries, plus DNB/NBEMS apart (₹1.25 L flat) |
| `/neet-ss-cutoff` + `/neet-ss/[slug]` (74) | `lib/ssQueries.ts`, table `ss_allotments` (migration 0027) | **Group ranks** — each NEET SS group has its own merit list. No quota or category exists in SS results |

**NEET SS data** comes from MCC's result PDFs (SS archive: `mcc.nic.in/archive-super-spl/`): SS 2024 R1/R2/Stray,
SS 2023 R1/R2/Mop-up — 16,456 allotments. `python scripts/ss/extract_ss_pdf.py <pdf> <year> <round> <csv>`
then `PYTHONIOENCODING=utf-8 python scripts/ss/build_ss_sql.py <dir> > load.sql` and `ora_psql < load.sql`
(the env var matters: Windows Python otherwise writes cp1252 and Postgres rejects it). Later-round PDFs
repeat earlier rounds' columns; **the last block is that round's allotment**. Wrapped cells split words
("Endocrinolog y"), so names with the same letters take their most common spelling. SS 2025's R1/R2 results
are no longer public — only its special stray round, which alone would mislead. Raw PDFs/CSVs:
`D:/Admisson Hands/ss_data` (outside the repo). NEET **MDS** results (R1–R3, stray) are in MCC's main
archive too — not loaded yet.


## Cut off reduction and Round 3 pages for the December searches (2026-12-20)

Owner: "I want to be in top 3 … extensive questions answers". `/neet-pg-cut-off-reduction` held most of the site's
unclaimed impressions (about 25,000 in 15 days, positions 4–10). Google's AI Overview answers these searches first, so
clicks stay low even at a good position; a higher place is worth less here than its impressions suggest.

- **Title and description** now carry "Revised Cut Off" (the biggest searches: "neet pg 2026 revised cut off", "neet pg
  revised cut off 2026", "neet pg 2026 cut off reduction") and the marks in force. The advisory's day ("MCC, 3 Dec") left the title: it read as an old page.
- **New questions:** the revised cut off, how to check a notice is real, how long after the result earlier reductions came
  (the record, never a forecast), and the expert committee's view. No line says a reduction will or will not come.
- **Updates list:** MCC's "Choice filling is available now" was dropped as trivia (`TRIVIA` in `lib/cutoffReduction.ts`);
  a choice-filling notice is always kept. `newest` counts the latest update, so the sitemap date follows a real notice.
- **A hold that has moved on:** Round 3's page said every step was paused ten days after MCC reopened choice filling.
  `resumed`, `resumed_url`, `resumed_on` sit beside `hold` in Admin → Content → "NEET PG · MCC schedule": the pages then
  say "not out yet" with that line and answer result / date / choice filling / why. `hold` stays set, because it keeps the old
  dates out of the search answers. When MCC posts new dates, fill them in and empty `hold*`, `resumed*` and `revision*`.
  Never put a day ("10 Dec") in `aiq` while no date is known: `roundSchedule()` reads the last date there as the result day.


## Top / best medical colleges — `/top-medical-colleges` and the pages under it (2026-12-31)

Owner: "we dont have top colleges or like keyword data to search for … best radiology college in UP, Maharashtra etc …
private, government, deemed etc for all the branches". Autocomplete (3,179 suggestions read) is full of "best / top
medical colleges in <state>" and "best colleges for MD radiology in India"; Search Console had almost no impression of
ours for them.

| Page | What it answers |
|---|---|
| `/top-medical-colleges` | NIRF's 50, then the leaders by type, by branch, by state |
| `/top-medical-colleges/government`, `/private`, `/deemed-universities`, `/dnb-hospitals` | one type, all India (private and deemed with the ten lowest fees) |
| `/top-medical-colleges/<branch>` (22) | best colleges for the branch: government, private, deemed, and per state |
| `/top-medical-colleges/<state>` (23) | best colleges in the state by type, and for each branch |
| `/md-ms-india/branches/<branch>/<state>` (widened to 14 branches, ~272 pages) | "best radiology college in UP": the typed tables were **added here**, not on a new URL — these pages already rank (143 of them: 1,01,347 impressions, 2,155 clicks in 92 days, position 5.4; titles kept) |

- **The order is printed on every page:** NIRF 2025 rank first (the year is printed; the 2026 list was not out on
  31 Dec), then NMC's approved seats, then how long the college has had them. **Never by closing rank** — ordering by a
  cut publishes the cuts. Do not add a "best cut" column or a score of our own.
- **Counts:** NMC for colleges, MCC for DNB. "902 colleges" here = colleges with MBBS or MD/MS seats; the 911 elsewhere
  includes DM/MCh-only institutes. A stipend or fee marked \* is a listing's figure, not an official one.
- **A state or branch with too little data has no page** (404), so nothing thin is published; its colleges are still named
  on the wider page. Before adding a family member check the same floor in `lib/topColleges.ts`.
- **The hub's branches are one table, not cards** (same day): 22 cards named the same six NIRF colleges over 8,000 phone
  pixels. The table names the largest department of each kind instead, which differs by branch.
- **Code:** `lib/topColleges.ts` (data, cache key `top-colleges-base-v4`; `NAMED` = the name people know a college by),
  `lib/topWords.ts`, `lib/topEnd.ts`, `components/top/*`. Copy: Admin → Content, groups `page.top*` and
  `page.pg_branch_state.body` (`best_*`). `TopCue` is the link card other pages carry.
- `siteStateSlug` exists because NMC says Puducherry and the site's older pages say `pondicherry`.
- Judge it on Search Console from about 20 Jan 2027: impressions for "best / top … colleges", and whether the branch ×
  state pages kept their positions.

## MBBS fees — `/mbbs-india/fees`, its state pages and its four kinds of seat (2027-01-01)

Owner (31 Dec 2026): *"yes build it … follow most of the keywords target right to get the SEO at the right track"*. The words
people type ("mbbs fees in karnataka", "government medical college fees", "low fee private medical colleges", "management quota
mbbs fees", "deemed university mbbs fees") had one page each on competitors and none here; our 2026-27 official MBBS fees sat
only on college pages.

| Page | Answers |
|---|---|
| `/mbbs-india/fees` | the middle fee for each kind of seat, state by state |
| `/mbbs-india/fees/<state>` (23) | every college with an official 2026-27 fee, by kind of seat; the ones without, with last year's bracket (*) |
| `/mbbs-india/fees/government-colleges`, `low-fee-private-colleges`, `management-quota`, `nri-quota` | one kind of seat across India |
| `/mbbs-india/deemed-universities` | rewritten on the same tables (was a client page of listing cards) |

- **Data:** `lib/mbbsFeeTables.ts` (`getFeeBase`, cache key `mbbs-fee-base-v5`, tags seat-data + nmc) reads `fees` for the year;
  official rows only. `lib/mbbsFeeWords.ts` makes the copy tokens. A state gets a page with **three or more** official fees.
- **A middle figure is said only when it is solid** (`solid()` in the tables module): enough of the state's colleges, one
  period. Otherwise the range is printed, or nothing. West Bengal is per **semester**, Punjab and Haryana NRI for the **course** —
  never turned into a year's fee. Course cost = 4½ × this year's fee, labelled as arithmetic.
- **Columns are kinds of seat**, not ranges across them (one row, one seat). A lettered note under the table when several figures
  share it, in the cell when it is one college's own.
- **Phone layout: `dt-stack`** (`styles/components.css`): below 640px a `table.dt.dt-stack` reads as a list — name, then each
  figure under its `data-l` label; `data-none` leaves an empty cell out, `data-wide` gives a lone figure the full width,
  `dt-stack-1` puts a single figure beside the name. Rows stay the table's rows, so DataTools works. Use it for any wide table
  whose figures fall off the right edge.
- Copy: `page.ug_fees`, `page.ug_fees_state`, `page.ug_fees_kind`, `page.ug_deemed_fees`. Menu: `scripts/sql/nav_mbbs_fees_2027_01_01.sql`.
- Linked from the MBBS hub, state and college pages, MBBS counselling pages, the top-colleges state pages, llms.txt; fee searches
  go to them in `hunt.ts` / `serpResearch.ts`.
- **After a fee import:** `revalidate_tags.sh --purge seat-data nmc sitemap content`, then `notify_change.sh` for the states touched.

## NEET cut off by state — `/neet-ug-cutoff/<state>` and the state tables on the hub (2027-01-02)

Owner: *"do the next job required in the website, what about the SEO and website visibility"*. Google suggests "<state> neet cut
off 2026 for mbbs government college" for nearly every state, "state wise neet cut off 2026", "which state has lowest cut off
for mbbs", "bds cut off 2026 for government colleges"; the 2026 state results were in `closing_ranks` and no page answered.

| Page | Answers |
|---|---|
| `/neet-ug-cutoff/<state>` (13) | the state's government and private colleges, category by category; AIQ in its government colleges; management and NRI seats; every college as a band; BDS |
| `/neet-ug-cutoff` | the 13 states in one table (nearest General rank first), then the All India Quota state by state (23), then the national tables it had |
| `/bds-india` | BDS state by state, government and private apart |

- **Data:** `lib/ugStateCuts.ts` (cache `ug-state-cuts-v4`, tag `seat-data`). Only `rank_basis = 'All India Rank'` rows of the
  newest year that reached round 3: a state's own merit number never sits beside an AIR. States without them (Tamil Nadu,
  Andhra Pradesh, Kerala, Assam…) have no page and answer 404; they appear in the AIQ table.
- **Rules:** a rank only over one owner + one quota + one category in **three or more colleges**; the middle college over five or
  more, as a band; a college only as bands, in order of name. States may be ordered by rank (a state is a group). The
  national tables (`aiqByCategory`) now drop a category held by one or two colleges too — BDS EWS PwD was one college's rank.
- **Dental colleges** are not in the register that gives `ownership`; `GOVT_DENTAL` knows the government ones by name.
- **Private colleges in Uttar Pradesh have no management or NRI quota** (owner, 2027-01-02; the 2025 and 2026 allotments agree:
  an open list and a minority list). `site.ug_quota_facts` lists such states, `lib/ugQuotaFacts.ts` reads it: the cut off page,
  the MBBS state page's seats answer and the MBBS counselling page follow it. MBBS/BDS college pages name only the kinds of seat in
  their own allotments (`otherSeats` in `lib/cutoffBands.ts`), for every state.
- Words: `page.ug_cut_state`, `page.neet_ug_cutoff.states`, `page.bds.states`. Words that name a missing figure drop out whole.
- Linked from MBBS state pages (`UgCutCue`), MBBS college pages, MBBS counselling pages, llms.txt, the sitemap's states file, menus
  (`scripts/sql/nav_neet_ug_cut_off_by_state_2027_01_02.sql`).
- **After a UG import:** `revalidate_tags.sh --purge seat-data sitemap`, then read a changed state's page against a direct query
  (`scripts/tmp/` keeps none; the check is: every rank printed must be a 3+ college figure of `closing_ranks`).

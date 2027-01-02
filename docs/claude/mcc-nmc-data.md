# MCC and NMC data, rounds and fees — detail moved from CLAUDE.md (2026-12-18)

Covers: NMC's register, MCC's seat matrix and seat terms, the round schedule and holds, MCC round results (worker, posters, college matching), the state fee documents and official 2026-27 fee imports, marks vs rank, the year in progress on college pages.
Moved word for word; the hard rules from here are also summarised in CLAUDE.md.

## The NMC register and live figures (2026-10-18)

**`nmc_courses` mirrors the National Medical Commission's college-and-course register** (migration 0035):
11,578 rows — every MBBS, MD, MS, Diploma, DM and M.Ch. course at 906 colleges, with approved seats,
ownership ("Government" 442 / "Private" 391 / "Trust" 1 for MBBS — NMC files deemed universities as
Private), university, founding year and recognition status. Source: NMC's public search,
`nmc.org.in/information-desk-college-and-course-search/search?page=&per_page=500` (robots allows it;
`course_type` is exactly `M.B.B.S.`, `MD`, `MS`, `Diploma`, `DM`, `M.Ch.`).

- **Sync:** `lib/nmcSync.ts` — weekly from the server crontab (`POST /api/cron/nmc`, Sundays 21:45 UTC = Monday 03:15 IST,
  ~1.5 min), from **Admin → Data sync (NMC)**, or `npx tsx --env-file=.env.local scripts/sync_nmc.ts`.
  It replaces the register in one transaction **only after sanity checks** (≥600 MBBS colleges, ≥90% of
  the last row count), and every run is a row in `nmc_sync_runs`.
- **Matching (`nmc_institutes`):** our UG and PG institutes are separate rows, so one NMC college maps to
  up to two. Automatic pairs use a rarity-weighted name score within the state (`makeScorer`), accept at
  ≥0.70 with a 0.15 margin, and two guards found on the real data: a candidate with no
  college/institute word is never an NMC college (a district hospital holding DNB seats), and when the only
  shared words are place names both must agree on "Government" ("GMC Kadapa" ≠ "Fathima Institute,
  Kadapa"). 664/834 MBBS and 504/639 MD/MS matched automatically, 30/30 sampled correct. The rest are
  matched by a person in the admin; `admin` / `admin-none` rows are never touched by a sync.
- **Every NMC college is decided since 2026-10-20: MBBS 834/834, MD/MS 639/639.** The matcher was fixed
  first, then the remainder decided by hand (`scripts/data/nmc_decisions_2026_10_20.json`, applied by
  `scripts/apply_nmc_decisions.ts`, which checks level, state and MD/MS seats and writes nothing without
  `--apply`; each pair carries its evidence). What the matcher had wrong, all in `nmcSync.ts`:
  - **States spelt two ways** (`STATE_ALIASES`): NMC's "Chattisgarh" left all 21 Chhattisgarh colleges with
    no candidate; our "Pondicherry" and "Dadra Nagar Havelli" missed NMC's spellings. `nmcAdmin` now uses
    the same `stateKey`.
  - **Former names** in NMC's brackets ("GMC Kadapa ( previously RIMS Kadapa)") are tried — but **last**,
    because our lists can hold the old and new name side by side; tried first they broke four good pairs.
  - "Employees State Insurance Corporation" ≡ "ESIC"/"ESI"; an **identical name** (every word, initials
    kept — "S N" vs "F H Medical College, Agra" differ only in initials, and dropping them paired "L.N.
    Medical College" with "Bhopal Memorial Hospital") pairs when exactly one of ours has it.
  - **Two NMC colleges with one name in one state are never auto-paired.** IMS & SUM Hospital,
    Bhubaneswar is OD/010 (2007) and OD/009 (its 2024 campus at Phulnakhara); the matcher had given the
    2007 college's institutes to the 2024 code.
  - Re-check any matcher change with a simulation against the stored pairs (added / changed / dropped)
    before a real sync — the first version of these fixes looked right and dropped six correct pairs.
- **"None of ours" is per level** (migration 0037, `nmc_institutes.level`): Kiran Medical College, Surat is
  one of our MD/MS colleges but its MBBS seats are in no list we hold. A level-less row still closes both.
- **Our PG data lists many colleges twice** — the MD/MS entry (MCC's name) and a DNB/Diploma entry for the
  same hospital (NBEMS's name, ending in a PIN code). NMC's register is about MD/MS, so the MD/MS entry is
  the pair. GMC Shahjahanpur and RINPAS have only the DNB entry and are paired to it.
- **38 MBBS "none" decisions to revisit after the next UG import:** 34 colleges NMC permitted in 2026 that
  no counselling list we hold contains yet (inception 2026), Rajalakshmi (2024), Kiran and Dhanalakshmi
  Srinivasan Institute (their MBBS side), and MES Medical College — our UG source files its MBBS rows
  under "MES Dental College" and its BDS rows under "MES Medical College" (known gaps, #1). Undo them in
  Admin → Data sync → Decided by hand once the data holds them.
  **2026-11-09 (owner's OK): MBBS 834/834 again.** Seven of them are in MCC's NEET UG 2026 results and are paired
  (`scripts/data/nmc_decisions_2026_11_09.json`: GMC Piduguralla, the five 2026 Chhattisgarh GMCs, Chettinad
  Karnataka), plus Raja Rajeshwari (Girls), Telangana, which NMC added later; MES Medical College is paired by the
  twin merge below. `apply_nmc_decisions.ts` now removes the code's earlier admin-none row when it pairs it.
  **AIIMS, JIPMER and CAPFIMS are not in NMC's register** (institutes under their own Acts) — their pages have no
  NMC card by design.
- **Read side:** `lib/nmcData.ts` (`getNmcFacts(slug, level)`, `getNmcUgIndex()`, tag `nmc`).
  `components/colleges/NmcRecord.tsx` is the "Official record" card on both college templates, and
  `collegeSnippet.ts` takes seats, type and founding year from NMC (`summary.fromNmc`), so the summary
  box, the title and the meta description quote the regulator's numbers. A curated "Deemed" beats NMC's
  "Private". The MBBS directory badges every matched college Govt/Private.

**Live `{tokens}` in CMS copy — `lib/liveFigures.ts`.** Typed figures drift ("1 lakh+ seats", "750+
colleges", "₹10K–₹50K a year", "most private colleges pay no stipend" — all wrong by 2026-10). CMS text may
carry `{mbbs_seats}`, `{govt_mbbs_fee}`, `{govt_stipend_median}`, `{top_state_1}` … (the full list is in the
file's header), filled at render by `fillLive()`: the MBBS page through `getMbbsContent()` (every string),
the MD/MS FAQ in `md-ms-india/page.tsx`. Fees are the middle 80%; a government college's MBBS fee is its
lowest published fee, a private or deemed college's is every block it publishes. An unknown token is left
as written so it shows in review.

- **Apply token SQL only after the code that fills tokens is live.** The CMS rows are read by the running
  release; `scripts/sql/live_figures_2026_10_18.sql` went in first and `/mbbs-india` showed raw
  `{mbbs_seats}` for ~8 minutes until the deploy finished.
- A new page that wants live figures calls `getLiveFigures()` + `fillLive()` on its own blocks — the
  filling is per resolver, not global.

**Two researched collections the team keeps current (2026-10-18)**, both seeded from an import-free
shipped list that is also the fallback, and both written only into an empty collection:

| Collection | Shown on | Shipped list / seed | Source |
|---|---|---|---|
| `nri_documents` | `/nri-quota/documents` (title = document, subtitle = its group) | `lib/nriDocuments.ts`, `scripts/seed_nri_documents.mjs` | MCC's 2025 NEET UG notices (Jul, Sep) and NEET PG 2025 bulletin, as reported by Careers360 — the notice PDFs are scanned images |
| `state_authorities` | "Who runs counselling here" on `/mbbs-india/[state]` and, for scope "UG and PG", `/md-ms-india/states/[slug]` | `lib/stateAuthorityList.ts`, `scripts/seed_state_authorities.mjs` | 15 states, each site loaded in Oct 2026; Rajasthan's board changes its domain yearly, so RUHS is linked |

Re-check both against each year's notices; a row's `data.checked` is printed on the page.

## MCC's seat matrix, and the PG bond / stipend / seat-leaving terms (2026-10-20)

Two datasets from the PG data session (`pg-4f`), handed over as CSV in `D:/Admisson Hands/pg_handoff/from_pg`
(outside the repo). **Different provenance, and the pages must keep them apart:**

| Table (migration) | What | Provenance | Load |
|---|---|---|---|
| `mcc_seat_matrix` (0038) | MCC's NEET PG 2026 seat matrix: 31,708 seats, AIQ 14,113 · deemed 7,537 · central universities' quotas 857 · DNB + NBE diploma 9,201 | **Official** — MCC's PDFs | `npx tsx --env-file=.env.local scripts/import_mcc_handoff.ts [dir] [--dry-run] [--show-decisions]` |
| `mcc_allotments` (0038) | MCC's AIQ results 2024 + 2025, every round (ranks included) | **Official** | same script |
| `pg_seat_terms` (0039) | Per college × course × seat type: stipend Y1–Y3, service bond (years, penalty), seat-leaving penalty / debarment, hostel. 27,478 rows, 2,007 colleges | **Third-party compilation** (the owner's subscription), as listed for the 2026 counselling | `npx tsx --env-file=.env.local scripts/import_seat_terms.ts [file] [--dry-run]` |

- **Never call `pg_seat_terms` figures official or verified**, and never show the compiler's written remarks
  (none are stored). Every surface carries the caveat ("as listed for the counselling … not an official notice …
  confirm with the state's notice or the college before you pay a fee or sign a bond") — it is inside `SeatTerms`,
  not an option. **The words "third-party data service" are gone from every page (owner, 2026-10-21: "ye sab
  bharosa girata hai clients ka")** — the caveat stays, and so does the rule that it is never presented as
  official, verified or our own compilation. No CiteThis on the bond page: we do not invite others to cite a
  third party's compilation as ours.
  Spot-checked 2026-10-20 against public reporting: Uttarakhand 2 years / ₹2.5 Cr, Delhi 1 year / ₹20 L,
  Kerala ₹50 L to leave the seat — all three match.
- **The listing's seat-leaving terms never reach a page (2026-11-25, owner: "galat claim na ho and khali bhi na rahe …
  bich ka rasta").** A doctor called the Jalaun DNB hospital, which said it has no penalty, while its page showed the
  listing's "₹5 L penalty · Stipend received is paid back". `pg_seat_terms` carries rupee penalties no official 2026
  document backs: ₹5 L + stipend on 1,307 DNB / NBE lines (MCC's 2026 bulletin sets no money penalty; WB's 2026 notice: "no
  discontinuation bond for DNB courses at present"), Goa ₹50 L, Jharkhand ₹30 L + stipend, Uttarakhand ₹15 L, Gujarat ₹1–5 L.
  Now `lib/officialLeaving.ts` gives each listed seat the **official** rule for its counselling instead: an MCC seat
  (counselling "AIQ - MCC 2026") → MCC's 2026 rules (free exit in Round 1; from Round 2 the deposit is forfeited, with the
  amounts from the official file; no resigning a joined Round 3 / stray seat; MCC sets no money penalty for leaving the
  course); a state's counselling (or "Open States", the college's own state) in the official bond file → that state's
  course-leaving rule (`course_leaving_penalty`) or its latest round rule that says something, with a link to its bond page —
  on a DNB seat only the round rule, plus "the hospital's own terms are not in an official document we hold, so ask in
  writing"; anything else (NBEMS-sponsored DNB, Manipur, NEIGRIHMS, Haryana's empty file) → "Not in an official 2026-27
  document we hold" + what to ask for in writing. `listedExitText` returns null (bond box, bond tables, the college page's
  meta), the bond hub's and stipend page's listing "Leaving the seat" columns and tiles are gone (the hub's note and the
  stipend tile say to ask in writing), and the bot's answers never quote a listing leaving figure. The listing's stipend,
  service bond and hostel still show, under their caveat. Copy: `terms_intro`, `terms_caveat` (college page),
  `other_intro` (bond hub), all with `was` — re-run `seed_page_copy.mjs` after the deploy.
  **Per seat, the same evening:** the PG tool session's `pg_handoff/from_pg/seat_leaving_terms_2026-27.json` (`public_text`
  built from official_bond_2026_27.json: English, no source notes, no listing figure; statuses official 1,956 /
  official_none_stated 151 / dnb_no_sum_set 2,269 / not_confirmed 36, public_text "") is loaded into `pg_seat_leaving`
  (migration 0069; `npx tsx --env-file=.env.local scripts/import_seat_leaving.ts [file] [--apply --backup <f>]`, refuses
  any text with a source bracket or the tool's Hinglish words) and read by `lib/seatLeaving.ts` (tag `seat-leaving`). It
  matched 3,914 of the site's 4,117 college × seat types. `leavingFor(…, { perSeat })`: an "official" or DNB row gives that
  seat's own words (first sentence, ≤460 characters, linked to the state's bond page) — e.g. Rajasthan's ₹10 L PG surety
  bond on private seats; MCC seats keep MCC's rule; a "none stated" row keeps the state rule; any row adds "The college's
  own terms (…): …" where the college's own document says something (589 rows); a not-confirmed row is never used.
  **A DNB seat never leads with a degree seat's sum** (`dnbSentences`): a per-seat or state row that sets ₹5 L for PG
  degree seats and then says "No discontinuation bond for DNB courses at present" (West Bengal) shows only its DNB
  sentence on a DNB seat, and a state round rule naming a sum without saying DNB falls back to "ask in writing". The
  per-seat words show only where the college has no official bond block of its own (DNB hospitals, MCC-less private
  seats): 2,067 listed seats take MCC's rule, 844 the state's or the per-seat words, 174 the fallback
  (`scripts/tmp/harness/leaving_sweep.ts` flags a sum on a DNB seat or a note word; 0 on 2026-11-25).
- **No allotment row's rank reaches a page** (the chance-view rule). `mcc_allotments` feeds round counts,
  and since 2026-10-21 the round pages' branch figures — the last rank admitted per branch × seat family ×
  category, only over three or more colleges (`groupRank`'s rule). A round's list is its fresh allotments plus
  its upgrades (`status ILIKE 'Upgraded%'`); round 1 is all fresh. Also there for QA of our own closing ranks.
- **College matching** (both imports): the handoff's `our_id` + `alt_our_ids` at confidence ≥ 0.80, and a
  DNB / NBE-diploma row goes to the candidate institute holding DNB seats, any other row to the one holding
  MD/MS seats — our PG data often lists one hospital twice. Hand decisions for the MCC names are
  `scripts/data/mcc_name_decisions.json` (letters-only pattern, optional state, kind `mdms|dnb|any`; a
  kind-specific decision beats `any`, a longer pattern wins). The import prints every unused decision;
  `--show-decisions` prints what each one caught, so a pattern that reaches too far shows up. MCC course
  labels map to our course names through `lib/mccCourses.ts` (`ourCourseFor`).
- **Two traps in the matrix data:** (1) **PwD is 0 in every AIQ, deemed and central-quota row** — only DNB rows
  carry PwD figures. A PwD column/row is shown only where it has something in it; never print "0 seats for
  candidates with a disability". (2) **No college total across matrices** — a hospital with an MD/MS entry and
  a DNB entry is two institutes here, so a cross-matrix count double-counts it. Count colleges per matrix.
- **Read side:** `lib/pgSeatData.ts` (server only; tags `mcc`, `seat-terms`): `getCollegeSeatMatrix(slug)`,
  `getCollegeSeatTerms(slug)` (one entry per counselling × seat type, modal values, `bondVaries`),
  `getBranchSeatMatrix(course)`, `getSeatMatrixOverview()`, `getBondByState()`. A college "has a bond" when
  any of its AIQ/state seats lists one (a mode over every seat called a college unbonded wherever its
  in-service seats outnumbered the rest — Andhra Pradesh read 13 of 18 instead of 18 of 18). Government =
  `institute_type` "Government Institute" or AFMS; GMERS and municipal colleges are "State Society/PPP" and
  sit with private and deemed. A state's penalty figure needs three colleges.
- **Where it shows:** PG college pages — `components/colleges/MccSeats.tsx` (after the cutoff bands) and
  `SeatTerms.tsx` (after the fee table, `#seat-terms`); PG branch pages — "seats in MCC's 2026 counselling";
  `/neet-pg-seat-matrix` (matrix by matrix, AIQ by category, by branch, by state, rounds 2024–25);
  `/md-ms-india/bond` (government bond by state, private/deemed by state, every government college under its
  state). Copy: `page.college_pg.mcc`, `page.pg_branch.mcc`, `page.pg_seat_matrix.*`, `page.pg_bond.*`.
  Menu rows: `scripts/sql/nav_seat_matrix_bond_2026_10_20.sql` (run after the deploy).

## The admin's round schedule follows MCC's latest word (2026-11-05)

`pg_schedule` (Admin → Content) drives the round pages' dates, titles, FAQ and the MCC worker's 2-minute window. On 4 Nov MCC
rescheduled Round 2 (new NMC seats of 3 Nov verified till 6 Nov; the schedule "rescheduled from 07/11/2026 onwards"), so the
29 Oct tentative steps came off Rounds 2, 3 and stray (`scripts/sql/pg_schedule_round2_rescheduled_2026_11_05.sql`): their
`aiq` reads "later than planned — MCC is rescheduling it (new dates awaited)" — worded to sit in "Round 2 of MCC's counselling
runs {window}." and in tables, and with no date-shaped text, so nothing reads a false expected date (the worker drops to
30-minute checks). **When MCC posts the revised schedule, put the dates and steps back the same day.** A round whose
reporting date has passed now says so on its page (`joinPassed`: "Round 1 reporting is over. Plan round 2 now.").
**Done 2026-11-08** from MCC's Notice No. 5 of 7 Nov (`scripts/sql/pg_schedule_round2_revised_2026_11_08.sql`: 7 – 16 Nov,
choice filling 10–15 Nov, result 16 Nov provisional / 17 final, reporting 18–24 Nov). Zyn had delivered it approved on 7 Nov,
but the dates were held a day because MCC writes "Round-2" and `scheduleTitle` matched only "Round 2" (fixed). MCC's PG
schedule PDFs are scanned images — read the pages, never trust a text extract of them. Round 3 and stray are still awaited.

**MCC moves a date we cannot read → the pages say so (2026-11-09, owner: "MCC reschedule kardeta hai … kahi galat info
dikhate na rahe").** `scheduleRevision()` in `lib/zynNotices.ts`: an approved MCC notice that is a schedule we could not
apply, or whose title says rescheduled / postponed / deferred / extended (any step) or "revised" + a date word (not a revised
seat matrix, merit list or result), writes `data.revision`, `.revision_url`, `.revision_on` on that round's `pg_schedule` row
and WhatsApps the team. `components/mcc/ScheduleRevisionNote` then shows "MCC posted a notice for Round 2 on <date>: '…'.
The dates shown here may change — MCC's notice is the final word" with the link, above every table of MCC dates (choice
filling, process, year hub, round page). Applying a schedule (Zyn or Admin → Notices "apply") clears it; by hand, empty the
three fields in Admin → Content → "NEET PG · MCC schedule" (`scripts/sql/pg_schedule_revision_fields_2026_11_09.sql` adds
them to the form — run after the release). Words: "Site: MCC dates may change".

**A round on hold (2026-11-17, owner: "website par update daldo notice aya hai MCC round 2 on hold").** MCC Notice No. 10
of 17.11.2026 kept the Round 2 result's seat processing on hold after the Madras High Court's interim stay (WP No. 46350 of
2026, Sri Venkateshwaraa Medical College v. Govt. of India — all further admission and joining by MCC and CENTAC stayed;
result only after the court's clarification). `pg_schedule` rows take `hold`, `hold_url`, `hold_on` (Admin → Content →
"NEET PG · MCC schedule"): while `hold` is set, the round's page title says "On Hold", the hero says "on hold" with that
reason (copy `accent_hold`, `subtitle_hold`, `chip_hold`), and the year page's badge reads "On hold". The same notice sits
in `revision` (the "dates may change" line above every table of MCC dates). `scripts/sql/pg_schedule_round2_hold_2026_11_17.sql`
set Round 2's, and retitled the alerts-bar item. **When MCC lifts the hold, empty `hold`, `hold_url`, `hold_on` and the
three `revision` fields the same day.** Zyn's notice came as kind "result", so `scheduleRevision()` did not catch it.

**Every change tells Google at once, and the page says when it changed (2026-11-18, owner: "jo bhi page hamara update hota
hai page par timestamp & date lagado … google notify hoke recrawl karle — jaise kal MCC hold par humko search visibility miss
hogyi").** `lib/notifyChange.ts` `notifyChange(paths, reason)`: refreshes the `sitemap` tag, sends IndexNow for the paths, and
resubmits the sitemap index to Google Search Console (`PUT webmasters/v3/sites/sc-domain…/sitemaps/…`, the site's service
account; at most every 20 minutes, `integrations` `gsc.sitemap.submitted_at` — the hourly IndexNow job resubmits too when it
sent anything, which catches a change inside that gap). Never the Indexing API (job postings only) and never the retired
sitemap ping. Never throws. Called by: a published Zyn notice (the updates page, its state's four pages, and — MCC — every
page that prints MCC's dates, `schedulePaths()`), an admin publishing or applying a notice, MCC's round result going live,
MCC's added seats, and an admin save of a `pg_schedule` block. **A change made by hand (an SQL file) needs
`bash scripts/notify_change.sh --schedule "<reason>"` or `… /path … "<reason>"`** (`POST /api/cron/notify`, cron secret on
the server; after any `revalidate_tags.sh --purge`). The sitemap's lastmod for pages that follow live events is an exact IST
time (`istStamp` in lib/sitemapData.ts: the schedule rows' and applied notices' last change, the newest notice, a round's
own update), and ReviewedBy prints it — "Updated 17 Nov 2026, 7:49 pm IST" with `<time dateTime>` and the JSON-LD
dateModified — on every DataHero page and, since this change, under /neet-pg-process's PageHero. The hourly IndexNow job keeps
the whole lastmod, so a second change on the same day is sent again.

**…and every word is watched, whoever changed it (same day, owner: "agar ek word bhi change hota hai page par to wo recrawl
ho … bot add kar raha hai kuch bhi tb bhi … perfect timing ke sath … fail na ho").** `lib/pageWatch.ts` renders each sitemap
page from the app itself (127.0.0.1:8150), hashes what it says (`lib/pageFingerprint.ts`: title, meta description, robots,
canonical, and every word, link and alt text inside `<main>` — not the header, alerts bar or footer, and not elements marked
`data-nohash`: the "Updated" time itself, which would loop, and the weekly-rotating "More on…" block), and when the hash moves
— confirmed by a second render (a third when the first two disagree), so a page that differs on every render is counted `unstable`, never changed — sets
`page_fingerprints.changed_at` (migration 0068; each change also in `page_change_log`, 120 days). That moment becomes the
sitemap lastmod (`overlayWatched` in lib/sitemapData.ts, the later of it and the data's own date), the page's "Updated … IST"
line and JSON-LD dateModified; IndexNow is sent at once (and `indexnow_sent` recorded so the hourly job does not repeat it);
the sitemap is resubmitted to Google; and **the edge stops serving any copy stored before that moment** — to visitors and
crawlers alike (`/api/edge/changes`, edge key only, read by deploy/edge/_worker.js at most once a minute per isolate, fail
open). A first sight of a page is a baseline, never a change; a failed render (5xx, timeout, under 200 characters in
`<main>`) is never a change and is retried. Sweep: `POST /api/cron/page-watch` every 10 minutes (server crontab, lease
`lease.page-watch`, heartbeat `page-watch` 40 min in /api/health) — live pages (the edge's LIVE_PAGE list) every 10 minutes and
always first, other hubs hourly, state and branch pages every 6 hours, college pages daily between 01:00 and 07:00 IST (or
when 36 h overdue); 3-minute budget by day, 7 at night. A page is due two minutes before its interval is up (`SLACK`,
2026-11-23): a page re-read three seconds into one sweep was 9 m 57 s old when the next began, so live pages were in
fact read every 20 minutes and hourly ones every 70. Event-driven on top: `notifyChange` now drops the `alerts` and
`mcc-results` caches and has the watcher re-read its pages (a page that reads the same is not announced; one that cannot be
rendered is sent to IndexNow anyway); the research bot's run re-reads every page whose answers it touched; Remove / Put back
of an answer re-reads that page; a related-links rebuild queues the pages whose list changed; `/api/cron/revalidate` (the
import scripts' `revalidate_tags.sh`) queues the page families each tag feeds (`FEEDS`); any admin save except leads queues
hubs, states and branches (`lib/adminEditWatch.ts`). By hand: `POST /api/cron/page-watch` with `{"check":[…]}` (now, ≤60) or
`{"queue":[…]}` (next sweeps). A new block that changes on every render (a random pick, a clock) must carry `data-nohash` or
it will show up as `unstable` in the sweep's summary.
Two details that make the timing exact: after a change the watcher **waits for the sitemap and the page dates to be
rebuilt** (`getPageDates.fresh()` — `fastOrLast` would otherwise hand the next render the earlier "Updated" time) and only
then sets `announced_at` and pings; the edge drops copies stored before `GREATEST(changed_at, announced_at)`. And a Google
resubmit skipped inside the 20-minute gap (or refused) is **owed**, not dropped (`gsc.sitemap.pending`): the next sweep sends
it once the gap has passed (`resubmitPending`).
The "Updated" line and the datasets' dateModified also read the page's own `changed_at` per render (`lib/pageChanged.ts`,
one indexed row) — after a restart Next serves an expired cached build once while rebuilding, and a page changed at 1:38 pm
still said 11:37 am in the edge test. The edge **waits** (≤800 ms) for its change list when it is over a minute old instead
of answering from the older list.
**Edge cases closed the same evening (owner: "koi edge case to nahi … jisme ye date and time update na ho and google par page
cache mai fasa rahe"):** (1) Google re-read the sitemap *index* within seconds of every resubmit but had not read
/sitemaps/hubs.xml since 13 Nov — so `resubmitSitemap(force, groups)` now submits the index **and each child sitemap listing a
changed page**, each on its own 20-minute gap, and every one not sent is owed (`gsc.sitemap.pending`, a list of URLs, set
before anything is attempted) until a sweep sends it. (2) Engines are pinged 45 s after a change is announced (`PING_DELAY_MS`)
and the edge re-reads its change list every 30 s, so no edge location can hand a crawler the copy from before the change;
IndexNow lost to a restart is the hourly job's (it is recorded only when sent). (3) A page that turns 404 or a redirect — or
comes back — is a change, so the edge drops its old copy. (4) MCC's round result and added seats queue hubs, branches, states
and PG colleges; the NMC sync queues every family — instead of waiting for the night sweep. (5) `page-watch` fails its
heartbeat (and so /api/health, which emails the owner) when any page is `unstable` (differs on every render — it could never
be recorded as changed: add `data-nohash` to the moving part) or not re-read for three times its interval.
(6) A page that appears in a family already watched (90% fingerprinted) is **new** — announced like a change, so the child
sitemap that gained it is resubmitted — while a family's first look is a baseline. (7) `checkPaths` queues anything past
its 60-page cap; a change is written only if the stored hash is still the one compared (`WHERE hash = prev`), so a sweep
and an event check on the same page record it once. (8) **One odd render is not `unstable` (2026-11-23).**
`/neet-pg-choice-filling` and the Hinglish guide had been flagged 29 and 54 times in five days by a render that differed
once and did not repeat — which kept /api/health red and would have hidden a real failure — while their real changes
were recorded fine. Now: a first render that differs from the stored page, followed by one that reads as stored, is an
**odd render** — logged, not counted; two new readings get a third render, and two that agree are the page (a change
that met an odd render is still recorded); only three renders with no two alike are `unstable`. Every such event writes
what differed into `page_change_log` (source "odd render (…)" or "unstable (…)", with the words each render had at the
first difference; "same words" means the links, alt text, title or description differed), and the heartbeat's words
count the last day's odd renders without failing. **The cause: Next 15's streaming metadata.** It could not be
reproduced by hand (0 of ~860 renders straight from the app, 0 of 783 live pages, 40 checks on the server), but the first
logged odd render (the Hinglish guide, 17:02 IST) read "same words", 10,691 characters both times — only the `<head>`
part differed. Since 15.2 Next renders the title, description, canonical and share tags inside a hidden `<div>` under
Suspense for every user agent outside its own list of HTML-limited bots (the watcher, visitors, Googlebot, GPTBot…;
`node_modules/next/dist/lib/metadata/metadata.js`), and when `generateMetadata` finishes after the page — its
`getPageSeo` is a database read on every render, while a light page's body reads only caches — the tags go out at the
end of the body, not in `<head>`. The edge keeps one copy of a page for everybody, so such a copy could also reach
Bingbot and WhatsApp's link preview. **`htmlLimitedBots: /.*/` in `next.config.mjs` puts metadata in `<head>` for every
request, as Next 14 did; never remove it, and re-check it at each Next upgrade** (a response with no `<title>` before
`<main` is the symptom; `scripts/tmp/meta_place.mjs` and `meta_wild.mjs` count them). A row now also names the part
that differed (in `<head>`: title / description / robots / canonical; a link; an alt text). Read the rows before adding
`data-nohash` anywhere:
`SELECT at, path, source FROM page_change_log WHERE source LIKE 'odd render%' OR source LIKE 'unstable%' ORDER BY at DESC`.
**What no code can do:** make Google recrawl at once. These are the strongest legitimate signals (accurate lastmod, child
sitemap resubmits, a fresh page at the edge); the Indexing API is for job postings and live streams only, and Search Console's
Request indexing is a daily quota used by the watchdog loop.

**The choice-filling page follows the running round** (same day): title/H1/description name the round the Telegram cue names
(`getTelegramCue`, the first round 1–4 whose result is not out) with its choice-filling and locking dates —
"NEET PG Round 2 Choice Filling 2026: Dates, Locking & Upgradation". `components/lead/ChoiceStrategy` ("Filling choices is the
form. The order is the strategy.") sits after its dates: five facts about how MCC allots, each checked against
`lib/choiceFillingRules.ts` (fresh list each round, upgrade cancels the old seat at once, Freeze = join and no upgrade), the
live round-2 upgrade count, what a counsellor does, Expert Counselling on WhatsApp/call, and the no-promise note. Words:
"Page: NEET PG choice filling — strategy" (a line whose token has no value is dropped).

**State pages carry the authority's latest notices** (`lib/stateNotices.ts`, `components/states/StateNotices`, both MBBS and
MD/MS state pages, after the hero): owner-approved Zyn notices by `zyn_notices.state` + the site's own state-board feed by
`FEED_STATE` (source id → state), last 75 days, newest first, six, linked to the authority's file. A notice an admin switched
off stays off; an expired one is still listed. Level from Zyn's `level` or the title's words ("post MBBS" counts as PG);
dental PG (MDS, PGDAC) is off both pages; other courses (optometry, OT, nursing, pharmacy, AYUSH, B.Sc/M.Sc, veterinary)
never show. Words: "Site: latest notices on state pages".

**Notices from Zyn (built 2026-11-05, waits on Zyn's endpoint):** the owner approves each counselling notice in Zyn's
Telegram flow (Zyn — zyn-c9, AH Counselor — watches MCC PG, NMC, NBEMS and 36 state authorities every 15 min, 4 on result
days; rules, no LLM; owner: no paid AI spend before Dec 2026). `lib/zynNotices.ts` takes the approved ones every 5 min
(`POST /api/cron/notices`, server crontab) from the endpoint saved in **Admin → Notices (Zyn)** (`zyn.notices.url`, the key
`zyn.notices.key` write-only and pasted by the owner, the switch `zyn.notices.enabled`, cursor `zyn.notices.cursor`), records
each in `zyn_notices` (migration 0049) and: puts it on the alerts bar (`live_alerts`, source `zyn`) when its link is on an
official domain (`*.gov.in`, `*.nic.in`, NBEMS, NMC, every board in `ALERT_SOURCES`); an MCC schedule with a PDF is read from
MCC's own tables (since 2027-01-02, "apply themselves" at the end of this file); for one without a PDF and with a round,
writes the round's `pg_schedule` dates **only when every date is printed in the notice text under its own step label (the
nearest label before it) and its machine date is the same day** — a result date of "18.11" printed after "Reporting" is
held. Held notices wait in the admin (publish, dismiss, apply dates); the team gets one WhatsApp line when a round's dates
change. Zyn's endpoint (`GET /api/integrations/website/notices?since=`, X-AH-Sync-Key, approved only; record shape in the
2026-11-05 message to zyn-c9) needs the owner's OK in zyn-c9's session. UG stays on the site's own feed (`lib/alertFeed.ts`).

**An authority's portal that is on no government domain (2026-11-24).** Every DMER Haryana PG notice and every ACPPGMEC
Gujarat file had been held as "link is not on an official domain" — 12 notices in three weeks — because the file's host
is not the page Zyn reads (Haryana: `hry.online-counselling.co.in` read through the portal's `hryapi` host, some files in
an amazonaws.com bucket; Gujarat: `medadmgujarat.ncode.in`, linked 158 times from medadmgujarat.org/pg). Both are in
`PORTAL_HOSTS` (lib/zynNotices.ts), **each checked against the authority's own site first** (dmer.haryana.gov.in links the
Haryana portal) — add a host there only after the same check. A file in a cloud bucket or on Google Drive links the
authority's portal instead (`portalHome()`, which also turns a notices-API address into the site's home: Rajasthan's and
Haryana's `page` is an API). After adding a host: `POST /api/cron/notices {"recheck": true}` judges the last two weeks'
domain-held notices again (`recheckHeld`). Still held for the domain, unverified: Manipur's RIMS notice (rims.edu.in),
CENTAC's older Drive files. **Check `scripts/tmp/held_notices.mjs` whenever a state's page shows no notices.**

**Who runs a state's PG counselling — `lib/pgAuthority.ts` (same day).** `getPgAuthority(state)` is what the PG counselling,
PG state and city pages read: the admin's "State counselling authorities" row when its scope covers PG, else — for the
states in `FROM_NOTICES` only (Haryana, J&K, Jharkhand, Tripura; each a government body on its own counselling page) — the
body whose page the state's newest approved PG notice came from. Haryana's row sent PG candidates to UHSR Rohtak's
uhsr.ac.in; the MD/MS counselling runs on DMER Haryana's portal (dmer.haryana.gov.in: uhsrugcounselling.com for MBBS, DMER's
portal for MD/MS; UHSR Rohtak carries out the document verification there), so the row is scope "UG" now
(`scripts/sql/haryana_pg_authority_2026_11_24.sql`, shipped list too). Rajasthan's PG body (pg.neetrajasthan.com) is
not in either list yet: no government page was found linking it — its PG pages show notices but no authority card.
Odisha's is since 2026-11-28: DMET Odisha's government page dmet.odisha.gov.in/en/light/sub-subpage/pg-medical-counselling
links dmetodisha.in (PGMCC Odisha), so it is in `PORTAL_HOSTS` and Odisha in `FROM_NOTICES`.

## NEET PG round results, published by themselves (2026-10-21)

Owner's request: *"page automatic ban jaye… result aa jayega wahan fetch karta rahe… har 2-2 min… turant banade"*.
MCC posts a round's allotment result as one PDF (1,300–3,000 pages); within minutes a page on the site shows it.

| Piece | Where |
|---|---|
| Worker (Python, pdfplumber) | `deploy/oracle/mcc-worker/worker.py`, compose service `mcc-worker` (≤3 cores, `cpu_shares` 256 — behind the app) |
| Its state | `mcc_round_results`, `mcc_allotments_staging`, `mcc_worker_log` (migration 0041) |
| App half | `lib/mccResults.ts` (`ingestRound`, `getRoundState`, `getRoundResult`), `POST /api/cron/mcc-results` (`x-cron-secret`) |
| Pages | `/neet-pg-counselling/<year>` and `/<year>/<round-slug>` (`round-1-result` … `special-stray-vacancy-round-result`); `/neet-pg-counselling` 307s to the running year |
| Copy | `page.pg_round.*`, `page.pg_counselling.*` (Admin → Content). Dates from the admin's `pg_schedule` |

- **The loop.** Every 2 min from 2 days before to 3 days after a round's last AIQ date in `pg_schedule` (and
  for 5 days after any provisional or unread result), every 30 min otherwise. It reads MCC's PG page **and**
  the two full lists behind its "View More" (`current-events-pg`, `news-events-pg`) — the front page shows
  four items per box. On a result: `mcc_round_results` row → the app's `detected` (page shows MCC's link, team
  gets one WhatsApp per PDF) → download (≤200 MB) → parse → staging → the app's `ingest` (courses and colleges
  mapped, the round replaced in `mcc_allotments` in one transaction, `revalidateTag`, IndexNow, "page is live"
  alert). A final result replaces a provisional one. A PDF that yields fewer rows than the round's floor is
  `parse_failed` (never published); a download or app error is `error`, retried after 10 minutes.
- **Reading the PDF** — checked against MCC's 2024 and 2025 PDFs, every count exact (R1 26,889, R2 20,787,
  R3 18,673, stray 2,798; 2024 R2 16,182, special stray 558). The header row says where Rank is — round 1 has
  a serial column before it, later rounds do not — and **the header is printed once**, on page 2: it is read
  first and handed to every page chunk (the version that guessed read 2,425 of R2's 20,787 rows). Later rounds
  repeat earlier rounds' columns: the last block of seven cells is this round's; "-" there (kept the old seat)
  is not an allotment.
- **Recognising a result** — titles from MCC's 2021–25 archive: "Final Result of Round 1 for PG Counselling
  2025", "Provisional Allotment Result Round 1 of PG Counselling 2024" are results; "Notice for Final Result…"
  is not. **The upload path is the upload date, not the counselling**: 2025's round 3 result sits under
  `/uploads/2026/02/`. A year in the title must be the counselling's; with none, the path must be July–Dec of
  that year or Jan–Jun of the next (`of_year`). Run against the archive, it picks exactly the right final PDF
  for every round of 2022–2025.
- **Matching colleges** — the whole MCC name (normalised) + DNB-or-not against earlier rounds and the seat
  matrix: on 2025 R1 with only 2024 + the matrix to go on, 95.7% of rows with **zero** disagreements. The
  fallback on the name before its first comma is taken only when one college has that start (unguarded it put
  84 rows at the wrong college — "Government Medical College" is dozens) **and** that college's state is named
  in MCC's wording (a chain hospital known only in Hyderabad is not the one in Aurangabad). Unmatched rows are
  kept, without a state.
- **What a page prints:** counts by quota, category, programme and state; per branch, per seat family (AIQ,
  deemed paid seats, DNB — matched by family, since MCC renames them yearly) the last rank admitted in each
  category, **only over 3+ colleges**; last year's same round under each figure. **No college total across
  families** (the twin-entry rule above) — college counts are the AIQ's. Before a result: MCC's dates, last
  year's round, "last checked MCC at …"; only the next awaited round is indexable, later ones `noindex`.
  An open tab follows the state by itself (`components/mcc/RoundWatch` polls `/api/mcc-round-status` every
  ~90 s and reloads — through the edge, so a thousand tabs are not a thousand renders).
- **The pages never say how they are made** (owner, 2026-10-21: "apne logics and tricks users ko kyu show kar
  rahe hai"): no "we check MCC every two minutes", no "last checked", no "read automatically", no "this page
  builds itself". Visitors read *that* the result is here the moment MCC publishes it, never *how*. The team's
  own WhatsApp alerts may say how; public copy may not. Grep the copy registry for these before adding any.
- **Result-day CRO (same day):** `components/mcc/RoundDecision.tsx`, high on the current year's round page
  (before the long tables): "Plan your round 1 move before the result is out" / "Got a seat? Decide before you
  report", last year's upgrades into the next round (`decide_fact`, e.g. 5,552 moved to a better seat in 2025's
  round 2), MCC's reporting date, then WhatsApp (prefilled with the round), a call, and the predictor. The
  branch table shows 15 branches and a "Show all N" button (search covers all). The hero button becomes "See
  your round 2 chances" once the result is out (`cta_live`). Leads in the 14 days before: the predictor 113,
  "code not delivered" 25, exit offer 9, every content page 1–2 — content pages convert through WhatsApp taps,
  which the leads table does not count.
- **The alerts bar carries the round** (`roundAlert` in `lib/mccResults.ts`): one `live_alerts` row per round
  (`source = 'mcc-round'`, `auto = false` so it leads the bar), titled from `alert_out` when MCC's PDF appears
  and `alert_live` with the seat count once the analysis is up, kept until a day after reporting closes.
  An admin switching it off is final. `LiveAlerts` opens our own pages in the same tab, a board's PDF in a new one.
- **Least privilege:** the worker parses PDFs from the internet, so it runs as `nobody` with its own database
  role (`scripts/sql/mcc_worker_role.sql` — writes only its three tables, reads `mcc_seat_matrix` and
  `content_blocks`) and `/opt/admissionhands/mcc-worker.env` (mode 600: that role's URL + the cron secret).
- **Operate:** `bash scripts/setup_mcc_worker.sh` (role, env, build, start — deploy the app first);
  `--check` for status and the last log lines. Test without publishing anything:
  `docker compose -p admissionhands -f /opt/admissionhands/compose.yml run --rm --no-deps -v <pdf>:/t.pdf:ro
  mcc-worker python -P worker.py --test /t.pdf 2099 "Round 1"` (parse, stage, the app's ingest as a rolled-back
  dry run, unstage). `--parse <pdf>` reads only; `--once` makes one real check.
- Menu rows: `scripts/sql/nav_pg_counselling_2026_10_21.sql` (run after the deploy; the year is in the URL —
  change it when the next counselling starts).
- **MCC respells categories between years.** 2025's lists say "SC" / "SC PwD"; 2026's round 1 PDF says "Schedule
  Caste (SC)" / "Schedule Caste (SC) (Person with Disability)". Matched exactly, the 2026 round page had **no SC
  or ST column** on result day (found 2026-10-24). `shortCategory()` in `lib/mccRoundTypes.ts` maps both on
  ingest and on read; the rows stored before the fix still hold the long form, which the read side covers.
- **MCC's 2026 round 2 PDF changed two things (found on result day, 20 Nov 2026):** (1) a candidate who floated and got no
  upgrade is printed "Retained" with the round 1 seat (2025 printed "-") — 8,585 rows that made round 2 read 29,292 seats
  against 20,707 allotted; `ingestRound` now skips them. (2) A college is printed by its short name only ("SMS Medical
  College, Jaipur"; round 1 printed "<short name>,<official name / address>"), so the whole-name match placed 37%; a name
  now takes the institute of every earlier name that starts with it and a comma when all agree (`byPrefix`, method
  `short-name`) → 93.8%. The provisional result loaded before the fix was repaired by
  `scripts/fix_mcc_round2_2026_11_20.mjs` (backup `D:/Admisson Hands/match_backups/mcc_2026_round2_before_2026_11_20.json`),
  which also cleared Round 2's hold (MCC Notice No. 11: the Madras High Court's stay is Sri Venkateshwaraa's 161 seats alone).
- **Round 2's final result and last reporting date (corrected 2026-11-22, two days late).** MCC posted the final result
  on the evening of 20 Nov (ingested by itself: 20,707 seats, 93.8% of rows matched, no "Retained" rows) and Notice No. 12:
  "the last date of reporting for Round-2 is 25.11.2026 (upto 10:00 P.M) … no extension". The schedule row had been
  written that morning from the provisional result ("final result awaited", "till 24 Nov") and stayed so — a final
  result replaces the allotments but never touches `pg_schedule`. `scripts/sql/pg_schedule_round2_final_2026_11_22.mjs`
  set result 20 Nov, reporting "till 25 Nov, 10 PM (no extension)", join by 25 Nov, and cleared the "dates may change"
  note (and Round 1's stale one from a 12 Nov notice about non-reported candidates). **After a provisional result,
  re-read `mcc_round_results.kind` and MCC's notices the same evening** and correct the row's `result`, `reporting` and
  `aiq_join_by` by hand; then `revalidate_tags.sh --purge content mcc-results` and `notify_change.sh --schedule`.
- **MCC's resignation window, 23 – 25 Nov 2026 (on the site the same day).** MCC's notice of 23.11.2026 (Ref.
  U-12021/09/2026-MEC): a joined round 1 seat not upgraded in round 2, and a joined round 2 seat (fresh or upgraded), can
  be resigned from 2 PM of 23 Nov to 6 PM of 25 Nov with the security deposit forfeited; a Freeze candidate at the
  college, a Float candidate online; the resignation letter must be generated online by the college or it is void. Zyn
  put it on the alerts bar and /neet-counselling-updates by itself, but as a "schedule" notice with no round it reached
  no page's rules. It is typed into `ROUND_RULES` (`lib/choiceFillingRules.ts`: Round 1 and Round 2 `leaving`, source
  `resign23Nov`), so it prints on the choice-filling page, both round pages (the rules card, which now names every notice
  a rule rests on, and "Can I resign a NEET PG round N seat?", asked on result-out rounds of the running year too) and in
  the bot's answer. **A resignation notice goes into that file the same day; if MCC extends the window, change both lines.**
- **Round pages answer the round's searches (2026-11-20).** A result-day page leads its title with "Result <year> Out: Seat
  Allotment, Cut Off & PDF" and asks the FAQs as searched (cut off, result date, provisional vs final, last date to join,
  upgrade, next round's dates); an awaited round of the running year prints an important-dates table from the admin's
  schedule (MCC's window and joining date, the states' round and joining date) before MCC posts its steps, a rules
  section in the bulletin's words (`ROUND_RULES` in lib/choiceFillingRules.ts — Round 3 carries who / register / seats /
  after / alias, from the bulletin's Round-3 section and FAQs 35–37) and FAQs on eligibility, registration, seats,
  resigning, upgrading, last year's cut off and "mop-up round". Copy: Admin → Content → "Page: NEET PG round result"
  (`faq_r_*`, `rules_*`, `dates_*`). Add the stray round's who / register / seats when MCC's notice for it is out.
- **The round poster** (owner's "NEET PG <last> vs <this> · MCC Round N closing ranks · All India Quota" image):
  `node --env-file=.env.local scripts/poster/round_cuts_poster.mjs --year 2026 --round "Round 2" --out <dir>` —
  every figure from `mcc_allotments`, a 2160px PNG; `--set deemed` makes the deemed-universities one (Paid/Management =
  MCC's "Self-Financed Merit Seat", and NRI — deemed seats carry no reservation and MCC has no separate "general" deemed
  seat; the Jain and Muslim minority quotas, 1–2 colleges each, are their own column groups, shaded where seats
  were allotted — owner's request). The hand-made Round 1 version garbled 11 ranks (and one change) and printed the
  Diploma in Radiation Medicine's figures as MD Radiation Oncology's. Unlike the site, the poster prints cells from
  one or two colleges (41 of 289 in Round 1) — the owner's poster did, and that is the owner's call.
- **The college-wise poster** (`scripts/poster/college_cuts_poster.mjs [--category Open|EWS|OBC|SC|ST]`, owner
  2026-10-24): one row per college, the 8 most competitive clinical branches, this year's Round 1 closing rank over
  last year's, grouped by state and paged by measuring every row (8 PNG pages + one PDF for 2026 R1, Open). The
  frame both posters share is `scripts/poster/kit.mjs`. The college mismatches it used to correct read-only are fixed in
  the tables since 2026-11-05 (see "MCC college matches, audited" below), so it reads `institute_id` as stored.
  The script lists colleges with figures in the earlier year only — the shape a split leaves.
  **The poster of 24 Oct is affected:** its `SAME_AS [705 → 406]` read GMC Chhindwara's id as Vidisha's, so the Vidisha
  row carried Chhindwara's, Khandwa's and Shahdol's Round 1 ranks too, and those three colleges were missing.
- **The deemed universities' college-wise poster** (`scripts/poster/deemed_college_poster.mjs`, owner 2026-10-24: "sirf
  Deemed universities only college wise… better visualise"): the 54 deemed colleges ranked by the median of their 2026
  paid ranks; per branch a **G** box (General / Paid — MCC's "Self-Financed Merit Seat") and, where the college has one, an
  **N** box (NRI), each with this year's closing rank, last year's and the change — plain cells, the change in green or red
  (the owner turned down the shaded heatmap: "jyada colorful"). 2025's
  SRM Kattankulathur paid seats, once on Trichy SRM (2061), sit on 1523 in `mcc_allotments` since 2026-11-05. MCC's final
  Round 1 result (24.10.2026, ingested 18:40 IST) changed none of the figures on any of the four posters — only the label.
- **MCC college matches, audited (2026-11-05, owner's OK: "aise aur bhi chije identify karo and tik karo").** A student
  poster showed GMC Vidisha's Round 1 rows filed under GMC Chhindwara: pg-4f's handoff had matched "Government Medical
  College, <city>, MP" for Vidisha, Khandwa and Shahdol to Chhindwara at **0.805** (generic words alone clear the 0.80
  bar), and the round ingest copies the seat matrix's matches by exact name. `scripts/fix_mcc_matches_2026_11_05.mjs`
  (dry run by default; backups in `D:/Admisson Hands/match_backups/`, `--restore` each pass, last first) fixed 4,071
  rows of `mcc_allotments` and `mcc_seat_matrix` in three passes: wrong cities (Vidisha, Khandwa, Shahdol, Azamgarh on
  the Kannauj twin, Rajouri on GMC Jammu, GMC Kannur on Kannur Medical College, SRM Kattankulathur on Trichy SRM);
  MD/MS and college-diploma rows on a hospital's DNB twin, which holds no MD/MS seats (19 colleges — Medical College
  Kolkata, MP Shah Jamnagar, NRS, GGS Faridkot, Kannauj, Firozabad, Bhagalpur, Yavatmal, Dhule, GIMS Greater Noida…);
  and names never matched (HBT Mumbai, PCMC Pune, RGMC Kalwa, Shivpuri, Bharatpur, Jagdalpur, GB Pant, PGICH Noida…):
  unmatched MD/MS rows 979 → 0 (SKMC Muzaffarpur's last: 435 is its MD/MS entry, 984 its DNB entry — the usual pair,
  not a duplicate). Each fixed name is a decision in `mcc_name_decisions.json`, so a re-import keeps it. NBE diplomas at
  private hospitals ("Diploma-Emergency Medicine") stay on their DNB entries; NSNIS Patiala, INMAS and Hindu Rao have one
  entry each. `pg_seat_terms` was checked and is clean. The 2026 state rounds had one of the same kind — UP's "(010)
  Autonomous Medical College, Shahjahanpur" on the DNB twin 670 (our MD/MS entry 614 is spelt "Shahjhanpur"); the UP
  decision now says 614 and UP was re-imported.
  **Re-check after each import:** `node --env-file=.env.local scripts/audit_mcc_matches.mjs` lists every source name
  whose matched institute shares no distinctive word with it (cities spelt two ways and state-named cities —
  Chandigarh, Jammu, Goa — are the expected noise).
- **A state's PG fee document** (`node --env-file=.env.local scripts/poster/state_fees_doc.mjs --state Maharashtra --out
  <dir>`, owner 2026-10-24): an A4 PDF from `pg_seat_terms` — every college × seat type (state govt quota, AIQ,
  management, NRI, minority, deemed paid/NRI, DNB, NBE diploma) with the branches each fee applies to; government and
  private colleges a row each, deemed universities branch by branch, DNB/NBE hospitals a row each. The front page gives
  the middle 80% and median per seat type. It carries the `pg_seat_terms` caveat (as listed for the counselling, not an
  official notice, per-year vs whole-course not always stated, confirm before paying) and marks with † a fee below a
  tenth of the same college's median for that seat type (DY Patil Pimpri's ₹1 L pre-clinical paid seats) — flagged, not
  dropped. NBEMS spells branches its own way ("Orthopedics Surgery", "Oto-Rhino-Laryngology"); `SHORT` maps them.
  **The Excel version** for junior counsellors (owner, same day: colleges down, branches across, Gen / Mgmt / NRI under
  each, figures in lakh, hostel too): `state_fees_doc.mjs --json <file>` then `python scripts/poster/state_fees_xlsx.py
  <file> <out.xlsx>`. Gen = state govt quota; Mgmt = management quota, or a deemed university's MCC Paid seat; NRI
  likewise; AIQ is one column per government college (its fee never varies by branch — the script asserts it); any
  other seat type (one Minority Quota) goes in Notes. Hostel is shown as listed (a year / a month / period not listed,
  mess, included in the fee). The script reads the file back and compares every fee with the JSON before it finishes.
  **The listing's "2026" fees were partly 2025-26** (owner, 2026-10-25: "2026-2027 session ki new updated fees nahi hai"):
  government colleges at ₹1,57,100 (2026-27: ₹1,67,300), private colleges at last year's FRA fee (SMBT 16.34 → 18.30),
  sometimes tuition only (Terna 8.18 of 9.00), and deemed NRI dollars converted at ₹95. So `--official
  scripts/data/fees_official_maharashtra_2026_27.json` (built by `make_fees_official_maharashtra_2026_27.py`) replaces them
  from official sources only, each cell green with its source in a comment: the CET Cell's NEET-PG 2026 brochure §16
  (government ₹1,67,300 + ₹5,000 development; central institutes), each deemed university's own 2026-27 notice (all 12),
  and **each private college's own 2026-27 notice on its website — never FRA** (owner, 2026-10-25, after a first version
  used FRA's approved fee and its 4×/5× ceiling: "dont consider FRA as final fees, find the college fee on college
  website"; N.K.P. Salve's own notice showed ₹54.75 L for Radiology against FRA's ₹10.08 L). Colleges charge per branch
  and per quota differently from FRA's single figure, and two are now under private health-sciences universities (CET
  Cell brochure Annexure F: N.K.P. Salve — Lata Mangeshkar University; Vikhe Patil — Dr. Balasaheb Vikhe Patil University),
  with State 40% / All India 45% / NRI 15% (the 45% sits in the Mgmt column). Vedantaa is exempt from FRA (G.R. 10.04.2018).
  13 private colleges published a 2026-27 notice by 25 Oct 2026 (several on 19–22 Oct); 10 had not (ACPM, Bombay
  Hospital, NY Tasgaonkar, Rajendra Gode, Ulhas Patil, IIMSR, KJ Somaiya, Prakash, SMBT, Terna) — black, with a note
  naming FRA's figure for reference only. Re-check those sites before the next update. A private college's notice fills
  any branch it has (the notice is newer than the listing); a deemed university's only the seats MCC's matrix lists.
  "≤" now means only that the college's notice says "up to" (MIMER).
  **Into the database (owner, 2026-10-25: "hamare DB mai update karlo fees and all"; no new page):** migration 0043 adds
  `fees.fee_source` and makes `seat_options` prefer a fee that has one (checked read-only first: with no source the view
  is row-for-row identical, 76,297 rows); then `scripts/apply_official_fees.mjs <mh.json> <official.json> --rate 96
  --backup <file> --apply` updates the existing `fees` rows in place (one per institute × course × quota; no inserts)
  — fee, NRI US$, "per year", session 2026, not carried forward, hostel — and refreshes seat_options; `--restore
  <backup>` undoes it. **Applied 2026-10-25** in two passes: the first matched only branches in the compiled listing and
  left `fees` rows the listing lacked (NKP's Anatomy still showed ₹4.5 L on the live page); the second targets the
  college's own `fees` rows — "*" every row in the quota, named branches by printed name (deemed: MCC's listed seats
  only) — and blanks a row with a reason where a private college's notice prints "-". Result: 1,771 rows carry a
  source (1,752 fees + 19 "no seat in the notice"), hostel on 1,358 rows of 38 colleges. Old values: first pass
  `D:/Admisson Hands/fee_backups/fees_before_2026_27.json` (restore this one to undo everything), second pass
  `…_pass2.json` (outside the repo). The 10 private colleges with no notice are untouched — re-run when they publish. Order for any re-run:
  migration (once), apply, then deploy with `--fresh-cache` (schema.ts names the new column). NRI: a deemed university's fee is
  in dollars ($ is the fee, ₹ = $ × the rate cell); a private college's is in rupees ($ = ₹ ÷ rate). The rate is one
  yellow cell (`--rate`, 96 on 2026-10-25) and every conversion is a formula on it; recalculate in Excel (COM) before
  handing the file over — there is no LibreOffice here — and check no cell's displayed text is ####.
  **Every other state (owner, 2026-10-25: "nation wide har state ke sab colleges k data update karo"; applied 2026-10-26).**
  The rule tightened twice that day: "fra se koi bhi fees nhi lagegi, sirf official college fees hi mani jayegi", and asked
  about the counselling authorities' college-wise lists (KEA, DME MP's report, the Rajasthan board's), the owner chose
  **"only college's own notice"**. So a private or deemed college's fee comes only from its own (or its university's) 2026-27
  notice or web page — a file it issued counts even when the authority hosts it — and a government college's from the
  state's official notice/prospectus or its own; never FRA, a fee committee, a fee G.O. for private colleges, or a compiled
  list; only figures labelled 2026-27; an older notice never fills a gap. Pipeline: `scripts/data/fees_extract_2026_27/<state>.json`
  (what was read off each notice: college + our institute ids, file/page, the year label as printed, the exact words, each
  column's fee per branch) → `python scripts/data/make_fees_official_2026_27.py <extract>` (quota code → column per state,
  branch names → `courses.name` via `pg_course_names.json`; it refuses a state list for a non-government college and
  holds back anything it cannot place exactly) → `node --env-file=.env.local scripts/apply_state_fees.mjs
  scripts/data/fees_official_<state>_2026_27.json [--detail] [--backup <f> --apply] [--no-refresh]` (dry run by default;
  undo with `apply_official_fees.mjs --restore <backup>`). Conventions it enforces: **a government fee is tuition only**
  (other heads in `fee_source`, as in Maharashtra — Kerala ₹69,470 → ₹57,890, MP ₹1,01,500 → ₹1,00,000, TN ₹50,000 → ₹40,000,
  DU ₹13,000 of its ₹19,500); "No Tuition Fee" / "Full scholarship" / a 100% waiver blanks the row with that reason (a ₹0
  reads as "not published"); a fee "after deduction of fee concession" is the one stored; one fee printed for "all seats"
  prices every column but NRI; lakh notation is written out; a Karnataka private college's "private seats"
  (`KAR Priv Seats-Open/GMP`) are their own column; Karnataka government colleges' own figures are their AIQ seats' (KEA
  sets the state-quota fee); a fee whose period is a whole course, a month, six months, a first-year total or an
  amount paid at admission is **held back** (owner chose to leave those out: MAHE's 3-year totals, NIMS ₹6,000/month,
  Punjab's six-month instalment, Uttarakhand's with/without-bond pair, BMCRI, RIMS Imphal, four deemed NRI course fees).
  **Applied 2026-10-26:** 4,275 rows at 136 colleges in 21 states/UTs (backups `D:/Admisson Hands/fee_backups/fees_before_2026_27_<state>.json`).
  Round 2 the same day (~55 more own-notice files, `fees_extract_2026_27/round2/` keeps what each held, mostly "2025-26 /
  unlabelled / MBBS only / regulator"): +SMIMS (Sikkim), Al-Falah (Haryana), NAMO Silvassa (its UT seats only — the AIQ
  sheet has no year), Sri Siddhartha's NRI fees, Santosh's own 2026-27 sheet; plus Amrita's Anatomy "Full Scholarship".
  A state applied twice has a `…_pass2.json` backup — restore pass 2 first, then pass 1.
  Not yet published anywhere on 2026-10-25: KEA's fee list, Tamil Nadu private colleges, UP's government and most private
  colleges, Haryana, Odisha, J&K, Jharkhand, most of Bihar, Gujarat government/GMERS, Rajasthan and West Bengal government
  colleges, Assam, Goa (only 2025-26), and **DNB** (no 2026 amount is printed by NBEMS or MCC — DNB rows untouched).
  Odd but as printed: Malla Reddy heads its fees "Annual" yet says "entire course in 3 instalments"; Bhaarath and Sree
  Balaji print ₹75 L a year for Radiology and DVL; GAIMS's management fee for Anatomy/Physiology is below its GQ fee.
  **Tuition alone, labelled (owner, 2026-11-04, via zyn-c9 and confirmed here: "jo discrepancy hai tik karke update karle
  and jaha par tution fees hai sirf tution fees hi mention ho fees mention na ho").** The own-notice-only rule is
  superseded for zyn-c9's verified file (`scripts/data/fees_extract_2026_27/zyn_2026_11_04/`, 4,259 records, 131 colleges
  in Karnataka, Maharashtra, Rajasthan and the MCC deemed universities of TN, Odisha and Puducherry): KEA's fee structure of
  02-11-2026, FRA's 2026-27 approvals, the Rajasthan board's sheet of 22-10-2026 and MCC's Annexure-C forms count where
  zyn-c9 checked them. Migration 0046 adds `fees.fee_label` ("Tuition fee" = the tuition alone — RGUHS fees, development,
  MAHE's "other fee" live in `fee_components`, never added in; "Fee (as printed) - …" / "Fee (as KEA lists it - …)" = the
  notice's own figure where it prints no tuition alone), `fee_currency` (what the college charges in; dollar figures are
  its own, rupees at FBIL ₹95.9832, approx) and `fee_components`; `fee_periodicity` is per year / first year / whole course /
  not stated. **A whole-course or period-not-stated figure is never a year's fee**: `seat_options` gives such a seat no fee
  (nor does an official row blanked "no seat"/"no tuition" fall back to the listing any more), `isYearlyFee()` keeps it out
  of the FAQ and the summary bracket, and the college table says "for the whole course" (`approxFeeFor`, `feeKind`,
  `FEE_TABLE_NOTE` in `lib/chance.ts`). The college table marks a listing figure "2025-26". Pipeline:
  `node --env-file=.env.local scripts/data/make_fees_zyn_2026_27.mjs` (college_id_ah_tool = `institutes.source_id`) →
  `scripts/apply_state_fees.mjs scripts/data/fees_official_zyn_<state>_2026_27.json --rate 95.9832` (entries carry `label`,
  `currency`, `components`). **Applied 2026-11-04:** 5,680 rows (Karnataka 4,029, Maharashtra 842, Rajasthan 431, TN 222,
  Puducherry 94, Odisha 62); backups `D:/Admisson Hands/fee_backups/fees_before_zyn_2026_11_04_<state>.json`. Not placed:
  records whose college × branch × seat has no `fees` row (no inserts — 113 in Karnataka, 47 in TN incl. Srinivasan and
  Karpaga Vinayaga, whose only rows are TN Govt Quota). `/md-ms-india/private-college-fees` and `/deemed-universities`
  read the cutoff rows' own fee until this day — they now take one official-first fee per seat from `seat_options`.
  **The PG college fee table is branch × quota (`components/colleges/FeeTable.tsx`, owner's choice the same day):** one
  row per branch, a column per quota code, columns whose cells match on every branch merged ("KAR Govt Quota-InS / KAR
  Govt Quota-Open"). The old one-row-per-seat table, cheapest first, stopped at 40 rows — 274 colleges' dearest fees
  (11,135 rows, mostly NRI and management) never reached the page. "As printed — confirm" notes ride on `fee_label` after
  " - " (`scripts/sql/fee_confirm_notes_2026_11_04.sql`: Tantia ₹4,650, Yenepoya Pharmacology ₹10,000, Basaveshwara 45.65 L).

## The state orders of 2026-27, read directly (2026-12-30, owner: "college fees, median fees … right figures")

Where official 2026-27 fees existed, the listing they replaced had been within 5% at 57% of seats. The state's own order was
then read for the states still on it (six research agents; every order checked against its PDF before loading) and written
row by row with `scripts/apply_fee_rows.mjs <rows.json> --backup <f> --apply` (each row names the fee it must hold now;
undo with `apply_official_fees.mjs --restore <f>`). Backups: `D:/Admisson Hands/fee_backups/fees_before_2026_12_30_*.json`.
- **Andhra private (2,864 rows, 16 colleges):** G.O.Rt.No.786 of 29-08-2026, 15% above 2025-26: clinical 5,71,320 /
  11,42,640 / 66,12,500 (A / B / C, NRI and institutional alike), para 1,78,538 / 3,57,075 / 19,83,750, pre 80,937 /
  1,61,874 / 10,58,000. Interim: re-check for the commission's final figure.
- **Telangana private (2,233):** G.O.Ms.No.163 of 06-11-2026 confirms A and B; only 60% / 70% is collected for now. Category C
  is "up to 3 times of Cat-B": a ceiling, labelled so on the college page. It counts in the medians (the listings show colleges
  charging it). What `KEEP` leaves out is a UP rate whose label says "order allows; the college took ₹…": a fixed 8.6–17 lakh
  where the college took a fraction of it.
- **Tamil Nadu (944):** Selection Committee, 2026-27: 3.5 / 16 / 29 lakh clinical, 3 / 5 / 19 lakh non-clinical. Five colleges
  now deemed have no state seat: blanked. CMC Vellore's "86,147 a year" was its whole-course 2,58,440 divided by three.
- **Puducherry (158):** the fee committee's order of 28-08-2026; Sri Venkateshwaraa on the High Court's interim figures.
- **Listing corrections (`listing: true`, the row stays unofficial; closing_ranks' copy is corrected with it):** 100 deemed NRI
  rows converted at an old Rs 86 a dollar, now 95.9832; two Kerala colleges on their 2024-25 fee. Kerala has fixed no
  private PG fee for 2026-27 (30 Dec): its rows are last year's.
- **Madhya Pradesh (742):** the DME counselling site's subject fee table (211 rows). Amaltas and Index NRI "35,000" is a rupee
  token fee, not unconverted dollars. **Haryana (536):** Gazette of 3 Nov 2026; at three colleges NRI is the ordinary fee in
  dollars. **Uttar Pradesh (561):** the 2025 order kept for 2026-27, minority colleges' own sheets. **Manipur (534):** RIMS and
  JNIMS prospectuses. **Rajasthan (435):** the board's sheets of 2026-27. **Odisha (276), Bihar (213), Punjab (174),
  Chhattisgarh (163), West Bengal (139), Delhi (129), J&K (28), Tripura (16), Mizoram (15):** the counselling authority's
  document, or the college's own.
- **Karnataka (212), Gujarat (148), Maharashtra (75):** colleges' own 2026-27 sheets over last year's. KJ Somaiya's management
  fees had been 10–120% too low.
- **Before → after (29,626 MD/MS rows):** official 10,631 → 21,233; colleges with an official fee 274 → 449 of 640; 5,206
  figures changed. NRI: 612 raised (median +14.3%), 51 lowered. Management: 917 raised (median +15%), 115 lowered.
- **Consistency test:** in 11 of the private/deemed college × course pairs NRI < management or management < state quota. Ten are
  KEA's own low institutional fees for non-clinical branches (40,000–1,15,000); the other is KJ Somaiya's NRI, still a listing row.
- **Still on the listing (8,182 rows):** Andhra 1,618, Gujarat 1,349 (GMERS, most private), UP 817, Telangana 775, West Bengal 618,
  Assam 468, Kerala 394, Karnataka 343, Punjab 296. Silvassa (NAMO) shows 2025-26; its lower official sheet prints no session.
  Sri Guru Ram Das (Amritsar) and Adesh fees are disputed in court; Loni's NRI fee is unverified.
- A low fee is not an error by itself: token fees of 8,500–40,000 are printed by MP, UP, Zydus and KEA. Never blank one without proof.

## MBBS fees by kind of seat (2026-12-30 / 31)

Every MBBS fee held until now (3,433 rows) was one listing's, of 2025, naming no quota: a college showed one bracket over a state
seat and an NRI seat. Eight research agents read each state's own 2026-27 order, prospectus or board sheet, or the college's
notice; every amount was checked against the document, and scans were read by eye.
- **Loaded: 1,179 rows at 597 colleges, 32 states and territories and the deemed universities** (325 of 359 private and deemed MBBS
  colleges, 265 of 440 government). `scripts/load_ug_fees.mjs <rows.json> --backup <f> --apply`, one file a state;
  backups `D:/Admisson Hands/fee_backups/ug_fees_before_2026_12_30_<state>.json`. The rows sit on their own quota rows,
  `MBBS-FEE-STATE | PRIVATE | MANAGEMENT | NRI | INSTITUTIONAL | AIQ | MINORITY | ALL | PAID | NONNRI | GENERAL`. "Private quota" is
  Karnataka's merit seat; "Non-NRI" is a notice with one Indian fee beside an NRI one; a government college's "Institutional
  quota" is ESIC's, for wards of insured persons.
- **The listing's rows stay in the table** and are read only at a college with no official row (`getCollegeFees`).
- **Periods:** West Bengal, Goa, Tripura and Port Blair print a semester's fee; Punjab's NRI is dollars for the whole course.
  Neither becomes a year's fee: they are in no median, and the FAQ and the summary say them in their own period.
- **One seat, two prices** (Assam's income slabs, Uttarakhand with and without the bond): both rows, each with its note; the FAQ
  names both, and `seat_options` gives that seat no fee.
- **Provisional:** Kerala's private colleges (last year's fee continues), Rajasthan's private (as declared; the committee has
  yet to decide), some Maharashtra NRI and institutional fees, two Bihar proposals, Adesh (interim court order). The label says so.
- **Figures over many colleges** (`lib/mbbsFees.ts`, one figure per college per kind of seat): the hub's medians, the state
  tables on `/nri-quota/fees` and `/management-quota`, the NRI cards on `/nri-quota`, and the NRI fee on each card of
  `/nri-quota/colleges`. Those pages had said no MBBS fee per quota could be printed.
- **The predictor** (migration 0071, `ug_fee_quota_map`): 466 → 11,647 of 17,939 MBBS seats carry a fee, each the official fee of
  its own kind of seat. Labels whose meaning is not certain are left out; the migration's header lists them. After a new load:
  `REFRESH MATERIALIZED VIEW CONCURRENTLY seat_options`, then purge `seat-data`.
- **Against the listing (nearest figure, same college):** NRI was higher at 144 of 224 colleges, lower at 19, median +10%;
  management higher at 118 of 239, lower at 36, median +2%. Consistency test: at no college is an NRI seat cheaper than its
  management seat, or a management seat cheaper than its state seat.
- **Dollar listing rows at an old ₹86** (six GMERS colleges, three in Chhattisgarh): now at 95.9832, as for MD/MS. Sri
  Ramachandra's NRI ₹1.29 crore contradicted its own listed fees and was blanked.
- **Still on the listing:** about 34 UP, 31 Telangana, 23 West Bengal and 11 Bihar government colleges, MAMC / LHMC / VMMC, J&K,
  GMERS other than Gotri, three private colleges in Chhattisgarh, and deemed universities with no readable 2026-27 sheet (KIMS,
  SRM, JSS, Santosh, DMIHER, Sri Ramachandra, Saveetha, Vels, Symbiosis). Kashibai Navale's 2026-27 batch is unverified.

## NEET PG marks vs rank, and the live round on search pages (2026-10-26)

Autocomplete's biggest cluster with no page ("neet pg 450 marks rank", "marks vs rank 2026", "neet pg rank for
radiology") — answered from data we hold, nothing typed:

- **`/neet-pg-marks-vs-rank`** — `score_ranks` (NBEMS's own result PDFs, `getScoreTables()` in `lib/scoreRank.ts`,
  newest year first): the score → rank lookup (`components/marks/MarksRankLookup.tsx`; analytics get `rank_band`
  only, the result is `data-aa-mask`), the same year's latest live MCC round per branch × category
  (`getLatestLiveRound()` in `lib/mccResults.ts` — the round page's own `cuts.aiq`, so ≥3 colleges), both years every
  10 marks. Copy `page.neet_pg_marks_rank.*`; menu row `scripts/sql/nav_marks_rank_2026_10_26.sql` (after the deploy).
  The year comparison is score → rank within a year only: 2025 was out of 800, 2026 out of 720.
- **Branch pages** carry a "NEET PG <year> <round>, All India Quota" box (last rank admitted per category + the score
  that rank held) and lead the title/description with it once a round of a newer year than the branch's data is live
  (`liveFor()` in the branch page). `/neet-pg-cutoff` takes the same function for its 2026 column.
- The branch FAQ "What rank is needed" no longer quotes "the most competitive college's" round-1 close; it gives the
  live round's last Open rank (≥3 colleges). The branch index's round-1/last-admitted columns are blank ("—") for a
  branch with fewer than 3 general-category colleges (16 branches, mostly diplomas, were printing one college's cut).
- Titles as searched: PG college pages with a stipend say "Fees, Stipend & Seats"; stipend state pages with a bond
  say "<State> PG Stipend & Bond"; a round page still awaited says "Round N Result <year>: Date, Seat Allotment &
  Cut Off". Judge them on GSC after 3–4 weeks.

## The counselling year in progress on college and branch pages (2026-11-09)

Search Console, 12 Oct – 8 Nov: college pages carry 94k of the site's impressions at position 9–10 (MBBS CTR 0.23%),
"cut off" and "fees" lead, and "2026" is typed — while PG college titles said "Cut Off 2025". What changed:
- **PG college pages show MCC's results for the year in progress** (`lib/collegeLiveBands.ts`, from `mcc_allotments`):
  a band per branch × quota, general plus EWS/OBC/SC/ST, merit quotas only (deemed "Self-Financed Merit Seat" stays out,
  like the paid quotas in `isMeritQuota`), the widest rank admitted so far with the rounds named ("round 1", "rounds
  1–2"), and a trend against last year's same round. A second `CutoffBands` table above last year's; it leads the title
  ("Cut Off 2026"), the description and an FAQ ("What is the NEET PG 2026 cut off for …?"). Shown only when MCC's year
  is newer than the page's own data, so it steps aside once that year reaches `closing_ranks`. Never the rank itself.
- **DNB and NBE-diploma branch pages** read the round's DNB family (`LatestRound.byCourseDnb`); they had no 2026 box.
- **MCC's "Open Seat Quota" is merit** (`isMeritQuota`): it is every AIIMS and JIPMER MBBS seat, and BHU/AMU/Jamia's open
  seats. Excluded until now, so no AIIMS page had a cut off.
- **A college title's year is its band's year** (`collegeTitle`), not the page's newest row's.
- **DNB ↔ MD/MS twin pages link each other** (`getPgTwin` in `collegeQueries.ts`): within a state, exactly two entries
  with one short name + place, one ending in a PIN code — 46 pairs; ambiguous groups get no link.

## NMC gives a college a new code (2026-12-31)

In December 2026 NMC changed the last digit of five colleges' codes (OD/010/P/3 → /P/2 and four like it). A pair made by
hand stayed on the old code, and the automatic match then gave IMS & SUM Hospital's 254 seats to "SUM Ultimate Medicare".
Ten rows were moved and one wrong pair deleted (`scripts/sql/nmc_recoded_colleges_2026_12_31.sql`), and `lib/nmcSync.ts`
now moves a person's pair to the new code at every sync. If a big college suddenly shows no seats, look here first.

## NMC files M.D. Respiratory Medicine as a Diploma at 187 colleges (2026-12-31)

The register gives "M.D. Respiratory Medicine/Tuberculosis & Respiratory Diseases" the type MD at 168 colleges (574 seats) and
the type Diploma at 187 others (953 seats), never both at one college; 183 of the 185 we have a page for hold it as MD in
counselling. Every count that filters `course_type IN ('MD','MS')` was short by those 953 seats. `courseType()` in
`lib/nmcSync.ts` now goes by the course's own name, and `scripts/sql/nmc_md_filed_as_diploma_2026_12_31.sql` did the same to
the rows in place. So our MD total is higher, and our diploma total lower, than a raw count by NMC's type column.

## Round 3 waits for NBEMS's revised result (MCC, 31 Dec 2026)

MCC's line of 31 Dec: it is awaiting the revised result from NBEMS for Round 3 of NEET PG 2026. The wording is on the cut
off reduction, qualifying marks, Round 3 result and Round 3 strategy pages
(`scripts/sql/mcc_awaits_revised_result_2026_12_31.sql`). It gives no lowered marks and no date, so the pages give none.
When NBEMS publishes: type the lowered marks in Admin → Content, and empty the `hold*` / `resumed*` fields when MCC dates Round 3.

## MCC's schedules and vacancy lists apply themselves (2027-01-02) — read before touching `pg_schedule` by hand

Owner, after MCC's new Round 3 dates of 1 and 2 Jan had waited on the site for a day: "in coming future aise updates check hoke
automatic post hone chahiye". Every full schedule of the season had been **held**: Zyn's drafted steps misname MCC's
("Processing of Seat Allotment" as the result), and its AIQ & State lines carry no step at all.

| Piece | What it does |
|---|---|
| `deploy/oracle/mcc-worker/worker.py` | On every look at MCC's PG pages (15 min; 2 min in a result window) finds schedule PDFs and clear/virtual vacancy lists of the last 10 days. A schedule's tables go to `mcc_schedule_files`; a list is counted into `mcc_vacancy_lists` (migration 0072) |
| `lib/mccSchedulePdf.ts` | Reads MCC's three table layouts and the "last date of reporting" sentence; checks the order of the steps; merges into the rounds still open. Import-free |
| `lib/mccScheduleFiles.ts` | Applies it: `pg_schedule`, the line on the cut-off page (`lib/cutUpdates.ts`), caches, search engines, one WhatsApp to the team. The row as it was stays in `mcc_schedule_files.changes` |
| `lib/mccVacancy.ts` | The newest complete clear + virtual pair (posted within a day of each other) for Round 3; `src/data/mccVacancy2026Round3.json` is the fallback. Telegram to the owner |
| `lib/zynNotices.ts` | An approved MCC notice with a PDF on MCC's site is **queued** for the worker (read within a minute, `schedule_status = 'reading'`), not read from Zyn's wording |

- **Nothing is guessed.** A cell that does not read whole, steps out of order, two sets of dates that disagree, a list whose
  rows do not add up to MCC's printed total: the page keeps what it has, the round says "dates may change" with MCC's link,
  and the team is told once (`told_at`). A file unread for half an hour (worker or MCC down) is treated the same.
- **What applying does**: clears `hold*`, `resumed*`, `revision*` unless they are newer than the schedule; drops December's state
  dates when the AIQ window moves past them; puts "after Round 3 — MCC's revised dates awaited" on a later round whose dates
  the new ones overtake. An AIQ & State file adds the state dates and never overrides the round's own steps.
- **Notices that move no date** (PwD portal, resignation, seat lists: `movesDates`) no longer raise the "dates may change" note;
  a note never goes on a round whose joining date has passed (one stood on Round 1 from 7 Dec to 2 Jan).
- **Still a person's job:** rules in words (who may take part, forfeiture) — `lib/choiceFillingRules.ts`, as with Notice 19 below.
- **Two traps found on the way.** A title's date is not the counselling's year: "… Round 3 dated 01.01.2027" was skipped as 2027's,
  and a *result* titled so would have been too (`DATED_RE`). And MCC links each file twice, by its title and by "View": judge
  the title before de-duplicating.
- **Tests** (no network, no database): `npm run test:mcc` — replays the season from MCC's eight real PDFs
  (`scripts/mcc/fixtures/`) and the worker's reading of MCC's titles. Live: `docker exec admissionhands-mcc-worker-1 python -P
  worker.py --titles 2026` prints what it takes each link for. A schedule can be tried without writing:
  POST `/api/cron/mcc-results` `{"action":"schedule","year":2026,"url":"…","dryRun":true}`.
- After a change to the worker: `bash scripts/setup_mcc_worker.sh` (after the app's deploy).

**Notice No. 18 (24 Dec) and No. 19 (1 Jan 2027).** Candidates who resigned a Round 1 or 2 seat in MCC's windows (the last ran to
10 AM of 31 Dec) can take part in Round 3 on a fresh registration with the security deposit; choices filled before are void;
locked Round 3 choices can be unlocked; registration reset till 11 AM of 6 Jan. The round pages and the choice filling page had
said resigning "takes you out of round 3" — corrected in `ROUND_RULES`.

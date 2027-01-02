# SEO — detail moved from CLAUDE.md (2026-12-18)

Covers: SEO passes and audits, titles and snippets, Search Console tactics, cannibalisation, not-indexed audits, sitemaps and lastmod, the canonical host, backlinks, reviewer line.
Moved word for word; the hard rules from here are also summarised in CLAUDE.md.

## The SEO audit and keyword pass (2026-11-04)

Technical audit first (robots, sitemaps, canonicals, one H1, alt text, OG image, HTTPS, broken links, mobile and PSI
93–99 all checked fine). What it fixed (commit 5e7da59):
- College titles keep the **whole name up to 80 characters** (`LONG_TITLE` in `collegeSnippet.ts`) rather than "…" mid-name.
  `decodeEntities()` in `collegeName.ts` turns the source's `&#039;` into `'`. A 2–4-letter acronym before a comma stays
  upper case ("Prasad IMS").
- **A UG college page with no rounds, no fee above 0 and no NMC record is `noindex, follow`**. The sitemap lists a
  college only when it has one of the three (`sitemapData.ts`), so the two rules agree.
- The same college's MBBS and MD/MS pages link each other (`getOtherLevelPage`, paired by NMC code, 568 pairs). In GSC,
  32% of "<college> MBBS fees" impressions were landing on the PG page.
- The NEET SS spelling "reconstructr-uctive" is folded into its course (`SS_SLUG_FIX`), and the old URL 308s.
- `/md-ms-india/colleges?page=N` canonicalises to itself.
- og:site_name and og:locale on college and branch pages.

Then the industry keyword study: 3,120 Google and Bing autocomplete queries, 7,827 phrases after noise, clustered, and
set against each page's own 28-day GSC queries. The files are in that session's scratchpad `kw/`. What changed:
- **`/mbbs-india/<state>` is titled "MBBS Seats in <State> 2026: N in M Colleges & Cutoff"**, using NMC's register:
  `stateQueries.ts` `nmc`, all 33 states matched through `stateKey`. The page prints the same figure (government vs
  private and deemed) plus a "How many MBBS seats" FAQ, and links the state's MD/MS page (`pgSlug`).
- PG state titles add "Seats". `/neet-pg-marks-vs-rank` adds "Rank Predictor by Score", because "neet pg rank predictor"
  was the strongest phrase and the page had no impressions for it. `/neet-mds-cutoff` names the running year's
  latest round. `/neet-pg-process` says "Choice Filling"; **its `page_seo` row held the old title, so apply
  `scripts/sql/seo_titles_2026_11_04.sql` after that deploy.**
- `/neet-pg-cutoff`, the strongest PG page (16k impressions in 28 days), had **no link to any PG state page**. It now
  lists every state.
- **`/mbbs-india/sikkim` was a 404** because Sikkim was never in `mbbs_states`. NMC lists 2 colleges and 200 seats
  there, and both colleges are in our data. The row was added with the owner's OK
  (`scripts/sql/mbbs_state_sikkim_2026_11_04.sql`), so there are 34 MBBS state pages now.
- **Not indexed on 2026-11-04:** `/md-ms-india/states/uttar-pradesh`, `rajasthan` and `odisha` were "unknown to Google";
  `gujarat`, `bihar` and `haryana` were "discovered – not indexed". All six are in the sitemap, so they go first in the
  Request indexing queue.
- **How India phrases it — the 2026-11-05 pass** (Search Console 7 Oct–4 Nov, every visible query; files in that
  session's scratchpad `kw2/`). Order: name → course → want → year ("sms jaipur pg stipend", "<college> mbbs fees
  structure"). What the titles now follow, all in code:
  - **"PG", not "MD/MS", on MD/MS college titles** (`collegeTitle`: ": PG Fees, Stipend & Cut Off 2025"): "pg" 6,227
    impressions against 1,241 for "md"/"ms". The description still opens with "MD/MS cutoff".
  - **"Cut Off" in two words** (18,033 vs 5,240) on college, branch, branch × state and NEET SS titles — and wherever
    the extra character alone would cost a tail word, the one-word "Cutoff" variant is tried next, so no title loses
    "Fees", "Stipend" or "Seats" for a space.
  - **The city stays**: a long name keeps its city with a shorter tail (up to `CITY_TITLE` 72, then `LONG_TITLE` 80)
    before the city is dropped; a place the name already says (spaces aside) is never added.
  - **Searched course names** in `SEARCH_NAME` (branch and branch × state titles): MD Radiology, MD Dermatology,
    MS OBG, MD Pediatrics (272 vs 118), MD Anesthesia (178 vs 56). Descriptions keep the course's own name.
  - NEET SS titles lead with "<course> Seats in India" (76% of SS queries; NEET SS counselling allots every DM/MCh seat).
  - College FAQ "What is the PG/MBBS fee structure at …?"; on MBBS pages "How many MBBS seats" and "government or
    private" are answered from NMC's register (`FaqFacts`), since the UG list has no ownership.
  - Stipend hub links read "<State> PG stipend". Deemed: "Deemed University PG Fees". Private: "MD Fees in Private
    Medical Colleges in India".
  - Fixed on the way: `collegeName` stripped "Po"/"Dist" as prefixes inside words ("…, ndicherry", "rbandar"); short
    all-caps words with a vowel are no longer kept as acronyms ("SHRI RAM" → "Shri Ram") unless listed (UP, ESIC,
    IMS, ITM…); JIPMER, PGIMER, NIMHANS and other long acronyms keep their capitals.
  - Not done, on purpose: Hinglish wording (0.1% of impressions); /neet-pg-cutoff and the NRI/management titles
    (best page / judge ~11-17).
- **Why competitors rank above us, and the content pass of 2026-11-05** (SERP study, that session's `serp2/`).
  Careers360 is in 26 of 27 SERPs; Sartha and formity are the data-led ones. We sit at position 6–8 on every template:
  page 1, not top 3. The first cause is authority (property verified 2026-10-08, ~zero referring domains, the brand
  searched ~67 times a month) — only time and links fix that. The second is intent: they print the thing searched
  (a fee table, a branch × category table, "3,224 MD Radiology seats per NMC", round dates) where we printed less.
  What this pass added, all group figures or registers, nothing that names one college's closing rank:
  - **Branch pages:** NMC's seats in India per MD/MS branch (`getNmcBranchSeats` in `lib/nmcData.ts` — NMC's
    "M.D. Radio-diagnosis /Radiology" alternates are each a key; all 35 MD/MS branches match), as a hero tile, an FAQ
    in the searched words and in the description; H1 "<searched name>: cut off, seats and fees".
  - **PG state pages:** a branch-wise table for the state's main merit quota (`branchCut` in `getPgStatePage`:
    its own counselling, not MCC/management/NRI/in-service; general category; last admitted over every round, 3+
    colleges); the description leads with the running year's state round ("counselling 2026: round 1 allotment").
  - **/neet-pg-cutoff:** one table, every branch × GEN/EWS/OBC/SC/ST, AIQ, 3+ colleges per cell; H1 names the live
    round beside the complete year.
  - **MBBS state pages:** the college list is a table (city, NMC type, NMC MBBS seats, founding year); H1 "MBBS seats
    in <state>: colleges, cut off and counselling" (copy `page.ug_state.hero`, `was` kept — re-run the seed).
  - **College FAQs:** seats from NMC when the page's card is NMC's (no more 646 beside 643); "What is the PG stipend
    at …" with years 2–3 when published; counselling codes read as names (`readableCounselling`: "RJSTHN PG" →
    "the Rajasthan state counselling", MCC's UG quotas by name).
  - **llms.txt / llms-full.txt** (`lib/llmsText.ts`): sources and how to cite, every state with NMC's MBBS seats,
    every PG state and branch, the state rounds out, and (full) every MBBS and MD/MS college.
  - **Decided by the owner, 2026-11-05 ("kardo inko set"):**
    - **Official fees are printed exactly** on PG college pages: a `fees` row with `fee_source` (a 2026-27 notice) shows
      its figure as printed (`exactFeeFor` / `exactInr` in `lib/chance.ts`; a dollar-charging college in US$ with the
      rupee conversion under it), marked "2026-27"; a listing figure stays a bracket with `*`. The summary tile, the meta
      description and the fee FAQ give the lowest and highest official yearly figure **each with its quota and branch**
      (one row is one seat). UG has no official fees, so MBBS pages are unchanged.
    - **EWS, OBC, SC and ST bands sit beside the general band** on both college templates (`BAND_CATEGORIES` in
      `lib/cutoffBands.ts`): the authority's own code only (EWS/OBC/SC/ST and Gujarat's GQ-EW/GQ-SC/GQ-ST), same course,
      quota and year as the general row, a band each. State groups (2A, BC-B, SEBC, SC sub-lists) are not folded in.
      PwD, NRI and management stay with the chance view.
    - **MCC's step dates** (registration, choice filling, locking, result, reporting) are fields of `pg_schedule`
      (`scripts/sql/pg_schedule_steps_2026_11_05.sql`, from MCC's tentative schedule posted 29 Oct 2026); the round page
      prints them as a table with the PDF linked and leads its title and FAQ with them while the round is awaited.
      Re-check against MCC each round — MCC revises the schedule.
  - **Still the owner's call:** a named reviewer on data pages; UG fee brackets whose floor is a junk row ("under ₹1 L –
    30 L" at a private college).
- **Gaps left open, and why:**
  - A choice-filling / upgradation / free-exit page: about 210 phrases, and round 2 choice filling opens around
    6–7 Nov. It needs copy someone writes.
  - An MBBS fees hub: the UG fee rows carry no quota and include junk values.
  - NEET SS 2026 and NEET UG / PG 2027 news: dates are typed content, not data.
  - AIIMS, JIPMER and PGIMER stipend: these are INI-CET institutes and we hold no data for them.
  - Judge the NRI and management titles on GSC around 11-17 before touching them.

## Big screens, PG fees, choice filling, GA4 (2026-11-09)

- **`/md-ms-india/fees` + `/md-ms-india/fees/[state]` — the NEET PG fee matrix** (owner: "updated neet pg fees with
  college name, city name, state name, government colleges, private colleges, deemed universities"). `lib/pgFeeMatrix.ts`:
  per college × branch × quota an official 2026-27 fee wins over the listing (a blank official row too); whole-course
  and period-not-stated figures and DNB/NBE seats are left out. **A row is one college on one quota**, the range only
  across its branches with both branches named; quotas whose fee matches on every branch share a row. Official figures
  exact and marked "2026-27 notice", listing figures a bracket with *. Government / private / deemed tables, colleges
  by city (for "pg fees in pune"), FAQs naming the cheapest and dearest management seat in full. A state needs 3
  colleges with a yearly fee. Hub: one row per state, medians of one figure per college. The URL 308'd to the college
  list before. Copy: `page.pg_fees.*`, `page.pg_fees_state.*`; menu `scripts/sql/nav_fees_choice_filling_2026_11_09.sql`.
  Linked from PG state pages, the private/deemed fee pages and each other.
- **`/neet-pg-choice-filling`** — choice filling and locking, Freeze vs Float (new in 2026), upgradation, free exit
  (round 1 only), forfeiture from round 2, no resignation after joining round 3, the stray round, the security deposit,
  AIQ vs state, and the next-year-ban question. Every rule is from an MCC document, cited on the page
  (`lib/choiceFillingRules.ts`, `SOURCES`); dates from the admin's `pg_schedule`; upgrade counts from `mcc_allotments`.
  **The 2026 bulletin as posted says "DRAFT – V10 05102026"; re-check the rules when MCC revises it.** Never write that
  leaving a seat bars a candidate from next year's NEET PG unless that year's MCC notice says so (2026's does not;
  2024's did; the Delhi High Court held only forfeiture applied in 2025). Copy: `page.pg_choice_filling.*`.
- **GA4 (done in the property by browser, 2026-11-09):** key events `generate_lead`, `sign_up`, `whatsapp_click`,
  `call_click` (the last two sent to GA4 from `ClickTracker` since this release, with `placement` and `source_page`);
  event-scoped custom dimensions `placement`, `form`, `course`, `rank_band`, `source_page`, `lead_source`, `type`. No
  default key-event value (it offered $1). Account 391567417, property 533251003.
- **Zyn notices are live since 2026-11-05** (endpoint saved and switched on in Admin → Notices (Zyn); 31 notices by
  9 Nov, 25 on the bar, MCC's Round 2 dates applied on 8 Nov). A first read with no cursor takes only the last week.
  A notice whose file sits on Google Drive but comes from an official board's page (CENTAC Puducherry posts that way —
  three of its PG Medical notices were held on 6 Nov as "not an official domain") now links the board's page instead
  of the Drive file. AYUSH and exam-result notices stay held, as they should.

## Reviewer, "updated", the phone number, UG fee floors (2026-11-09, owner's decisions)

- **"Reviewed by Gulshan Tomar, Admission Strategist & Data Lead"** (role changed and the visible date taken off on
  2026-11-10, owner: "date hatado… designation… modern"; the JSON-LD keeps the date) under every data page's hero (DataHero) and on
  both college templates (`components/seo/ReviewedBy.tsx`). Owner: "Gulshan Tomar Admission Counselor dikhado", and
  "log updated ya 2026-2027 year se bhi search karte hai". **This lifts the 2026-10-26 "no Updated on <date>" rule for
  this line only**: the date is the page's own data date — its sitemap lastmod (`lib/pageDates.ts`, by path from the
  `x-ah-path` request header the middleware now sets) — never the day of the visit, and a page without one shows the
  reviewer alone. The JSON-LD carries `reviewedBy` (Person) and `dateModified`/`lastReviewed` on the page's WebPage
  `@id` (webPage() now sets the same @id). Words: Admin → Content → "Site: reviewer on data pages".
- **PG college titles try "PG Fees 2026-27"** first when the page prints a 2026-27 notice's fee (`collegeTitle`);
  a long name falls through to the older tails.
- **Public phone and WhatsApp are +91 92206 26002** (owner, 2026-11-09). `contact_info` (Admin → Contacts) is the
  source for every CTA; the code's fallbacks (`constants.ts`, `useContactInfo`, `useCTA`, …) say the same. The
  inline lead form already sent students to `lead_notification_phone` (the same number).
- **UG fee floors are verified on read (`getCollegeFees`)** — owner: "kachre wali row … verify karke sahi wali
  dikhani hai". Never a fee under ₹1,000 (116 rows read ₹5). At a college NMC does not list as Government that also
  lists a fee of ₹3 lakh or more, a figure under ₹1 lakh counts only when 3+ colleges NMC lists as private/trust in
  the state list the same amount for the course — a state-fixed fee (AP Category A ₹16,500/₹25,250, Telangana
  Category A ₹60,000, Puducherry ₹73,700) — not a lone figure (TN's government ₹18,073 at Srinivasan, RIMS Raipur's
  ₹10,050, Geetanjali's ₹87,100). A college whose every fee is low (CMC Vellore ₹51,345) keeps it. 207 rows are left
  out; the rows themselves are untouched.
- **Canonicals audited the same day:** 878 sitemap URLs (every hub, state and branch page, 200 UG and 200 PG college
  pages) — every one 200, self-canonical, indexable, one H1.

## Search Console tactics from the owner's reels (2026-11-10)

**Google "Preferred Sources" (2026-11-12, owner: "isko kardo").** A reader who picks the site as a preferred source sees it
more often in Top Stories, AI Overviews and AI Mode (Search Central: appearance/preferred-sources); a personal signal, not a
ranking boost for everyone. A plain deeplink `https://www.google.com/preferences/source?q=admissionhands.com` (Google's source
tool lists "Admission Hands — admissionhands.com", checked) — no `publisher.js` script, our own star badge (Google allows its
own design): a pill beside "Join on Telegram" in the footer and a link at the end of the "Reviewed by" line on data and college
pages. Words: Admin → Content → "Site: Google preferred source button" (blank hides each). Clicks: `preferred_source_click`
to GA4 and AutoLoom with `placement`. Use the same link in Telegram/WhatsApp posts.

Owner shared SEO reels and said "1-5 done karo" (paid tools skipped). What was built, from 28 days of GSC (11 Oct – 7 Nov):

- **Low CTR at page-1 positions.** Titles changed only where the template had not changed in the last two weeks (college,
  branch and state templates changed 5 and 9 Nov — judge them ~25 Nov, do not churn): `/md-ms-india/stipend` leads with
  "Highest PG Stipend in India" (20.5k impressions, position 6.3, CTR 1.25%); stipend state pages lead with the
  government-college figure and name the best-paying college; `/md-ms-india/bond` leads with "NEET PG Bond & Seat
  Leaving Penalty State Wise". PG college descriptions put fee and stipend before seats (`collegeDescription`): stipend
  had been the first fact to fall off while "<college> pg stipend" was a top query.
- **Quick answer under the title** (the hero's first line) on the stipend hub, stipend state pages, the bond page and PG
  branch pages: field `answer` (branch: `answer_live` / `answer`) in each group's copy, every figure a live token, used
  only when every figure exists — `pageCopy` turns a missing token into an empty string.
- **"Related searches"** (`lib/searchLinks.ts`, `components/seo/SearchLinks.tsx` in the root layout above the footer,
  heading in Admin → Content → "Site: related searches", blank hides it): weekly `POST /api/cron/search-links` (Sundays 20:17 UTC = Monday 01:47 IST, heartbeat `search-links`) links a page to the page that answers a query Google shows it for, when that page
  names everything the query names and the first page does not, and the first page does not already link it (its HTML is
  read from 127.0.0.1:8150, minus this block). Rules learnt on the real data — a plain overlap score made 122 links, many
  wrong (Banda's ayurvedic college → Varanasi's, "dy patil mbbs" → a dental college): every name word must be in the
  target's address, spellings folded (Bengaluru/Bangalore, Sri/Shri, Ayurved/Ayurvedic), a dental/AYUSH/nursing target
  only when the query says so, college → college only across levels when the query asks for the other level, a state's
  page only to that state's colleges, MD/MS never to DNB, two equal college matches → no link, never a college for a
  "closing rank" query. Result on that data: 9 new links, 62 already on the pages — the site's own linking was already
  dense. `suggestTarget()` is pure, so it can be tested offline against a GSC export.

**Question queries (same day, from the owner's second reel — GSC regex `^(what|how|why|who|when)\s`, grouped by topic):**
795 question queries in 90 days, 1,383 impressions, 11 clicks. Answered where we sat at 6–10 with no clicks: PG state pages
"How many PG seats are there in <state>?" (NMC MD/MS/diploma by state, `getNmcPgForState`), MBBS state pages "How many medical
colleges are there in <state>?", the bond page "Which states have no service bond after PG?", and an FAQ on /md-ms-india/branches
("How many branches are there in NEET PG?"). Also seen: one-word follow-ups ("stipend?", "fees?", "round 3?", "are you sure?")
landing on college pages at position 2–4 — conversational follow-ups that read our college pages; keep the facts those ask for
in the first screen of a college page. Re-run: `scripts/tmp/harness/qtopics.ts` (git-excluded harness).

**Third batch of reels (2026-11-15, owner: "inme se konse kam ki hai wo karo… chrome tumko dia hua hai").** (1) GBP: Performance →
Search trends had "<50 searches", so no terms yet; 12 custom services were added under the "Counsellor" category (NEET PG
counselling, choice filling & round strategy, MD/MS, DNB, NEET UG/MBBS, BDS, NRI quota, deemed, management quota, PG fees/stipend/
bond, document verification, stray round) — no seat promise, no "direct admission". Google holds an edit up to a day for review.
Re-read Search trends in a month and add services for the terms it shows. (2) The regex `best|vs|review|compare|alternative` over
90 days of Search Console: 1,766 impressions (~0.4%) — our searchers type data words, not decision words. From it: **"Top NEET PG
branches, in the order they filled"** on `/md-ms-india/branches` (`#top-branches`, copy "Page: PG branches — top branches in the
order they filled"): the running round's MD/MS AIQ open last rank per branch (`getLatestLiveRound().byCourse`, 3+ colleges, as the
round page prints it) with the score, top 10, plus an FAQ "Which are the top branches in NEET PG?". It follows the round by itself.
`scripts/tmp/gsc_decision.mjs` and `gsc_striking.mjs` re-run both studies. (3) The "top 10 SEO tools" reel: nothing new for us.

## The counselling-by-state pages answer the state's counselling (2026-12-05, owner: "SEO check karo aur better karo")

Search Console, 7 Nov – 3 Dec: `/counselling/neet-pg/<state>` drew 7,583 impressions and 10 clicks (0.13%), nearly all on
"<state> neet pg counselling (2026)" at #8–9 (Haryana alone 3,403, 5 clicks) — searchers who want the state's counselling
(who runs it, its site, the round, the result), shown a title that said "Expert Counsellors". The title and description now
lead with what the page holds: "Haryana NEET PG Counselling 2026: Round 2 Result & Official Site" (the latest round whose
result is out on its round page, `getStateRoundLinks`; "Official Site" and the authority's name only where the authority card
shows a site; fees / stipend only where the money section shows them), and the expert help closes the description. H1
"<State> NEET PG counselling 2026: rounds, notices and expert help". Copy: "Page: NEET PG counselling by state" (`seo_title`,
`seo_title_mid`, `seo_title_plain`, `seo_title_short`, `seo_description`, `seo_description_short`, `seo_description_noauth`).
The held round page (`/neet-pg-counselling/<year>/<round>` with `hold`) leads with "NEET PG Round 3 Counselling 2026 On
Hold: Result, Cut Off & Dates" ("3rd round counselling 2026" was its biggest search) and its description takes MCC's reason
to the first clause. Judge both on Search Console around 20 Dec (the December core update is rolling out — compare with the
site, not the raw average). MBBS counselling pages were left as they are (season over; "tripura mcc" is ~200 a month).
`scripts/tmp/harness/counsel_meta.ts [slugs]` prints every state's title and description from the code.

## "Best NEET PG counsellor" searches, and the Noida / Delhi NCR page (2026-12-08)

Owner: *"best counsellor for neet pg, branch wise best counsellor, trustable counsellor, noida ka best counsellor, top
counsellor, delhi ka best counsellor … google + ai dono"*. Measured first (`scripts/tmp/red_counsel_1208.mjs`,
`suggest_counsellor_1208.mjs`): the counsellor searches that exist are "best / top / trusted NEET PG counsellor", "+ in
Delhi / Noida / near me", and they landed on /counselling under a title naming no one's question; **branch-wise counsellor
searches have no demand** (autocomplete offers only "neet pg counselling branches"), so no page for them.
- **/counselling** leads with the search as typed: "Best NEET PG Counsellor {year}? How to Choose | Expert Counselling",
  description "Best NEET PG counsellor? Check any counsellor, us included: …" (old values in `was`).
- **`/neet-pg-counsellor-noida-delhi`** (copy "Page: NEET PG counsellor in Noida & Delhi NCR", `page.counsel_ncr`): the
  office (address, hours, WhatsApp, call, directions, the Google Business Profile's map and reviews), the counsellors from
  `src/data/counsellors.json`, which counselling an NCR student registers for (MCC, Delhi, UP, Haryana, open states), the
  Delhi city page, `ExpertPromise variant="state"`, `RefundPromise full`, FAQs (best in Delhi / Noida answered with the
  checks, never a self-awarded "best"; near me; visit; cost; refund; direct admission; Hinglish) and the enquiry band.
  JSON-LD: the Organization/ProfessionalService node with geo, hasMap, hours and areaServed (Delhi, Noida, Greater Noida,
  Ghaziabad, Gurugram, Faridabad). Hubs sitemap; llms.txt; linked from /counselling and from the Delhi, UP and Haryana
  counselling pages. Only Delhi has a city page with 3+ MD/MS colleges, so the other NCR cities are named, not linked.
- What code cannot do: Google's and the assistants' "best counsellor" answers lean on reviews and mentions elsewhere — the
  Google Business Profile had **0 reviews** on 2026-12-08 against competitors' hundreds to thousands. Reviews from real
  students (asked by the team, never written or paid for) and third-party mentions are the lever. Judge the two pages on
  Search Console around 5 Jan.

## Keyword cannibalisation check (2026-11-28, owner: "yes cannibalisation check", from a reel)

`node --env-file=.env.local scripts/tmp/cannib_1128.mjs` (git-excluded; query × page over 28 days, a split = 2+ of our
pages each with ≥15% and ≥10 of a search's impressions; writes cannib_1128.json, prints the page-family pairs);
`cannib_urls.mjs "<search>"` shows the exact URLs, `cannib_pageq.mjs contains "<url part>"` a page's searches. On 29 Oct –
25 Nov: 170 of 26,566 searches split, 6.9% of impressions — small, but every big split had a cause in our own code:
- **The search-answer bot put state answers on national hubs** ("karnataka pg bond", "rajasthan pg bond", "himachal
  pradesh neet pg stipend" on /md-ms-india/bond and /md-ms-india/stipend — placed before the state pages existed or the 15
  Nov move rule). Now a hub never renders an answer whose builder names a specific page (`belongsElsewhere` in
  lib/searchFaq.ts), and `rehomeSearchFaqs()` (each hourly research run) moves such rows to their page, or deletes them when
  it is full. An authority answer stays on any page of its state. A state's stipend, bond and fee pages each keep only
  their own kind (`moneyOf`): nine "<state> pg bond" answers sat on stipend pages too. Applied the same day: 9 moved to
  their own page, 6 dropped (a duplicate of an answer already there). Dry run: `scripts/tmp/harness/rehome_dry.ts`
  (`--apply` runs the real function).
- **The cut off category views took the general searches.** /neet-pg-cutoff?category=OBC (631 impressions), SC-PwD (453),
  GEN-PwD (227) were shown for "neet pg cut off rank branch wise", even "neet pg cutoff", because their titles opened with
  the main page's words. Their titles and H1 now lead with the category ("NEET PG OBC Cut Off 2026 Round 2 & 2025: Branch
  Wise", `accent_category`); each keeps its own canonical for the searches that name it.
- **Stipend state titles said "& Bond"** (Karnataka, Assam) while /md-ms-india/bond/<state> exists — the bond page ranked
  higher whenever Google showed it. Stipend titles no longer name the bond; the description does only where the state has
  no bond page.
- **"pgmcc" (649 a month) showed /neet-pg-counselling/2025.** A finished year's page now leads with the running year
  (`past_note`, `past_link`); a state's earlier round page links its newest round under the hero (`newer_*`).
- **"pgmcc odisha" (340, no click) — no page named the body.** dmetodisha.in is linked from DMET Odisha's own government
  page, so it is in `PORTAL_HOSTS` and Odisha in `FROM_NOTICES`: the PG pages name PGMCC Odisha (DMET). A bare "pgmcc" still
  maps to Odisha in `STATE_ALIAS`; it is two words or fewer, so no answer reaches a page.
- Left as they are: "<college> cut off" with no level split between a college's MBBS and PG pages (they link each other;
  both sit at #8–10 — a ranking-strength problem, not a split to fix), the branch page vs the one college that teaches a
  branch, the counselling-state page vs a state round page. Re-run after ~3 weeks (around 20 Dec, after the December core
  update has settled) and compare the same pairs.

## Search Console's "not indexed" audit and what it changed (2026-11-11)

Owner (screenshot of "Why pages aren't indexed": Discovered 1,197 · Crawled 61 · three single URLs): "console ko pura
ache se janchna hoga". Read-only audit (full report in that session's scratchpad `gsc_audit.md`):
- **No page is broken or orphaned; crawl capacity is the limit.** Google fetched ~800 pages a day at 797 ms each, 88% of
  them refreshes of pages already indexed (≈2,400 lastmods moved on 8–9 Nov). Discovered by type (of the 1,000 listed):
  DNB-only hospitals 434, MD/MS colleges 247, MBBS colleges 134, branch × state 58, dental 45, branches 31.
- The three singles were not live bugs: VHS Chennai (DNB template near-duplicate), the old NEET SS slug (308, out of the
  sitemap), Fathima Kadapa → 747live (crawled 5 Oct; now 200 and self-canonical — queued for a recrawl).
- 179 of 204 sampled crawl 404s were `_next/static` CSS of removed builds (Google rendered stored copies unstyled).

What changed:
- **Thin DNB pages out of the index (owner: "yes go ahead")** — `lib/thinPages.ts`: a PG institute whose every course is
  National Board (DNB, DrNB, FNB, NBE diploma) with ONE course and ≤2 seat options is `noindex, follow` and out of the
  sitemap (556 of 1,536 DNB-only pages). The page, the PG college page's generateMetadata and `sitemapData.ts` read the
  same list; IndexBoost follows the sitemap, so it stops linking them. Veterinary and nursing pages stay (owner: "not
  required").
- **DNB FAQ wording** (`collegeFaqs`): a DNB-only hospital is asked about as DNB and as a hospital ("Admission to DNB",
  "government or private hospital"); a name ending in a PIN code is asked by its short name + place, the official name
  stays on its own line. No lastmod bump (template change only).
- **Every college in the directories' HTML** — `components/colleges/AllCollegesIndex.tsx` at the foot of
  `/md-ms-india/colleges` (632 MD/MS) and `/mbbs-india/colleges` (831 MBBS), state by state in `<details>`; the
  directories had linked only 12–24 colleges in their HTML.
- **Edge:** a search crawler (Googlebot, Bingbot…) may take a cached page up to 24 h old while the origin is asked behind
  it; visitors keep 10 minutes; the live test still passes through (`deploy/edge/_worker.js`).
- **Old static files:** CSS kept 60 days, scripts 14 (`deploy_oracle.sh`); was 7.
- **Research and hunt chase NEET PG only (owner: "MBBS is almost over for this year")** — `lib/researchFocus.ts`,
  integration `serp.focus` ("pg" default, "all" for the NEET UG season): MBBS / NEET UG / BDS-only seeds, suggestions,
  Search Console picks and hunt searches rest; PG round-2 seeds and hunt searches added.
- Re-check the report around 25 Nov; the 61 "Crawled" pages were fetched 5–8 Nov.
- **The reels' long-tail regex (same day, owner's videos: `^([^ ]+ ){3,}[^ ]+$` in Search Console, answer each long
  search on the page):** 12,983 searches of 4+ words in 28 days (91,216 impressions, 559 clicks), 11,210 at position 3–20,
  3,809 NEET PG — the bot had studied 31 and answered 9. So data answers (free) go up to 25 an hour over up to 300 Search
  Console searches within two minutes (`PER_RUN` in lib/searchFaq.ts), and `branchSeats` in lib/huntBranch.ts answers
  "md nuclear medicine seats in india" (NMC's approved seats + MCC's matrix). The old national branch answer no longer
  answers a search that names a state. Re-run: `scripts/tmp/harness/longtail.ts`.

## College snippets, the summary box and the chance box (2026-10-17)

Search Console, 7–15 Oct: MBBS college pages 68k impressions at 0.5% CTR, PG college pages 91k at 1.4%, average
position 7–8. The titles were the whole source name clipped in the middle ("Madha Medical College and Hospital…
Chennai MBBS Cutoff") and the descriptions said "cutoff band, fees and seats" without one number.

- **`lib/collegeName.ts`** — `collegeName(raw)` → `{ short, place, places, official }`. Drops bracketed notes
  ("(Prev. …)", "(Joint Programme …)", "(DNB)"), addresses, PIN codes, a trailing "and Hospital" / "& Research
  Centre", and everything from a mid-name "and Research Centre and …"; title-cases ALL-CAPS names keeping short
  acronyms. The place is the last town named before the state or an address. Tested on all 3,895 names.
  `isDnbOnly(courses)`: 1,536 of the 2,168 PG pages are National Board-only hospitals.
- **`lib/collegeSnippet.ts`** — `loadCollegePage(slug, level)` (React `cache`, shared by `generateMetadata` and the
  page) returns the summary; `collegeTitle()` = short name + place + "<MBBS|BDS|MD/MS> Cutoff <year>, Fees & Seats"
  (≤62, falls back shorter), or "DNB Seats, Stipend & Cutoff <year>" for a DNB-only hospital; "Cutoff" only when
  the page shows a band, else "Admission <year>, Fees & Seats". `<year>` is the latest year in that page's own
  cutoffs. `collegeDescription()` states only what the summary box shows: the general-category merit band (the
  first `generalBands` row), the fee bracket, seats (UG: curated intake; PG: `seats_total`), stipend, type.
  When two colleges share a short name and place ("Manipal Hospital, Bangalore" ×3) the locality is added from
  the name (`nameIndex`, cached).
- **Page top:** H1 = short name, the official name under it, then `CollegeGlance` (the same numbers as tiles),
  then `CollegeRankCheck` wide with the course prefilled (`mbbs` | `bds` | `pg`) and a visible link to the
  predictor whose words vary by slug (five phrasings per course — never one anchor on 3,500 pages). College
  JSON-LD carries `alternateName` and a BreadcrumbList with the state, as the visible breadcrumb shows.
  Same-state colleges: 5 (`getSimilarColleges(…, 5)`).
- **`isMeritQuota` let "Mgmt"/"Mgt", minority and sponsored quotas through until this change** (TN Mgmt Quota,
  MAHA Priv-Mgmt, APMgmt-CatB1, DNB Sponsored…), so a college's public "general cutoff" band could be a
  management seat's. Fixed in `lib/chance.ts`; it moves bands on college and branch pages. "Private", "Pvt Govt
  Quota", "KER Self Fin. Seats" are state-merit allotments and stay merit.
- Hubs got titles that match how they are searched — `/neet-pg-cutoff` "Branch Wise", stipend "State Wise /
  Highest" (no year: each college's latest published stipend), BDS with the AIQ figure its FAQ prints,
  management/NRI with the quota overview's own year and fees, PG states "NEET PG Cutoff <state> <year>: Branch
  Wise…", branches "<branch> Cutoff <year>: Closing Rank, Seats & Colleges" (the year is the data's, never a
  default). The predictor's title takes its year from `getDataStats()`; its `page_seo` row was blanked
  (`scripts/sql/predictor_seo_2026_10_17.sql`) so the code wins. It now explains how it works and what it reads,
  with a visible FAQ + FAQPage.
- Before/after for any template: `node scripts/tmp/snippet_compare.mjs <gsc.json> <dnb_slugs.json> <base>`;
  structure: `node scripts/tmp/page_checks.mjs <base> [shotsDir]` (JSON-LD parses, BreadcrumbList, every FAQ
  question visible, one H1, chance box right after the summary, no overflow).

**The sitemap is an index since 2026-10-17:** `/sitemap.xml` lists `/sitemaps/{hubs,states,branches,ug-colleges,
pg-colleges}.xml` (`lib/sitemapData.ts`, routes in `app/sitemap.xml` and `app/sitemaps/[file]`), same 3,762 URLs and
lastmods, so Search Console shows coverage per page type. Scripts read it through `scripts/lib/sitemap.mjs`.

**Nudges since 2026-10-17** (`EngagementLayer`; GA4 19 Sep–16 Oct: 2,047 shown, 1,278 dismissed, 39 clicked): never
on the first page of a visit; at most one per visit (sessionStorage `ah_visit_v1`) — finish-your-profile, else the
rank nudge, else a new notice, else the WhatsApp greeting, and the exit offer only if none has shown; seven days of
quiet (`quiet` in `ah_nudges_v1`) after any nudge is closed or used. The desktop WhatsApp button is not a nudge.
**One exception since 2026-10-22 (owner):** on a data page (`DATA_PAGES` — cutoffs, stipend, round results, seat
matrix, bond, PG branches and states; never college pages, the homepage or the predictor) the Telegram invite may show
on the *first* page, to a reader who has stayed 18 s and scrolled past the first screen — search visitors mostly read
one page, so before this almost none saw it (site → Telegram was ~3–6 clicks a day; the channel had 12 members).

**The Telegram channel (2026-10-17, owner's request)** — `CONTACT_INFO.telegram` = `https://t.me/AdmissionHandsIndia`,
linked **directly**. Never put `analytics.theautoloom.in/go/ah-tg` on the site: that AutoLoom link is for the
channel's own description and lands on our homepage tagged `utm_source=telegram`. Where it shows: a "Join on
Telegram" pill at the right of the alerts bar (fixed width, the bar stays 40px), `components/engage/TelegramJoin.tsx`
(homepage section `telegram` after the enquiry form — `scripts/sql/home_telegram_section_2026_10_17.sql`; after the
lead form on the cutoff hubs, both process pages, stipend, BDS, UG and PG state pages; `bare` on both college pages;
the predictor), the footer (icon + a line), a button in the new-notice toast, and its own nudge — after the toast and
before the WhatsApp greeting, at most once in 30 days, never for 30 days after any channel link is clicked
(`rememberNudge`). It is always the secondary action: quieter than the lead form or predictor beside it. Clicks:
`telegram_click` to GA4 **and** AutoLoom with `placement` from the link's `data-placement` (`ClickTracker`). The logo
disc is `bg-[#fff]`, not `bg-white` — base.css repaints `.bg-white` in dark mode and the plane is a cut-out.
`node --env-file=.env.local scripts/tmp/telegram_check.mjs <base> <dir>` screenshots every copy and checks the bar
height, overflow, the click event, the nudge and the toast.
**The WhatsApp sign-in code cannot carry the channel** — `ah_login_code` is an AUTHENTICATION template, whose text
Meta fixes ("<code> is your verification code…"); no line, link or emoji can be added, and moving the code to another
category would get it rejected or billed as marketing. Instead: the invite sits under `CounsellingCTA` on the
predictor's results (`stacked`, the first screen after the code) and on `/account`; and `ah_meet_counsellor_v2`
(MARKETING, submitted 2026-10-17, id 1413813454246957) is `ah_meet_counsellor` word for word plus "For the latest
counselling updates and info, join our Telegram channel: https://t.me/AdmissionHandsIndia". `lib/followups.ts`
sends v2 in that slot once Meta approves it and v1 until then; `wa_followups` keeps recording the slot as
`ah_meet_counsellor`, so nobody gets both. Status: `node --env-file=.env.local scripts/tmp/wa_make_counsellor_v2.mjs --status`.
**The result alert (2026-10-22, owner: "Round 2 ka result alert Telegram par turant paayein").** `getTelegramCue()` in
`lib/mccResults.ts` names the NEET PG round whose result is next — round 1 from a week before MCC's expected date in
`pg_schedule`, each later round as soon as the one before is live, null between counsellings — and the layout hands it
to `TelegramProvider` (`round`, plus `roundCopy` from the `telegram.round.*` settings, {round}/{short}/{year} filled by
`fillRound`). While it is set: the alerts bar's button reads "Round 1 result alert" ("R1 alert" on a phone,
`data-placement="alerts_bar_round"`), the pop-up names the round (`nudge_round`), and the round pages carry
`TelegramRoundAlert` — a full-width box, before the counsellor card while the page's own result is awaited (that round),
after it once the result is out (the next round); the year hub and earlier years' pages show the counselling's next
result (with the year in the heading). **The channel's posts are not ours** — no code here posts to Telegram; another
feed posts ~10 notices a day. The box promises the result "the moment it's out", so whoever runs that feed has to post
MCC's result fast, or the worker has to post it itself (needs a bot token, not built).
**More placements (2026-10-23, owner: "telegram promote hona chahiye").** `TelegramStrip` right under "Your chance at …"
on both college templates (most search landings; the full card stays near the foot); a `telegram` section on the
MBBS, MD/MS and NRI pages, and the homepage's moved up to follow the enquiry form
(`scripts/sql/telegram_sections_2026_10_23.sql`); a row in the phone menu (`drawer`); `TelegramLine` on the enquiry,
NRI and exit-offer success screens; every `TelegramJoin` heading names the next result while the cue is set. Which
placement works is only readable once `placement` is an event-scoped custom dimension in GA4 (Admin → Custom
definitions) — the service account cannot create it.

**747live.bet as Google's canonical (found 2026-10-17).** URL Inspection reported "Duplicate without user-selected
canonical", Google canonical `https://www.747live.bet/`, for some state and NEET SS pages crawled on 8–9 Oct (no
`userCanonical` seen at that crawl). Nothing of it exists here: not in code, the database (315 text columns), the
fetch/image caches or the built HTML; that site serves "Page Not Found" with noindex on our paths. Every page
sampled (130 URLs × browser and Googlebot) carries an absolute self-canonical; origin.* 301s to www without the
edge key, mumbai.* and *.pages.dev send `noindex`. The cause could not be pinned without the Caddy access logs
for 8–9 Oct (root-only). Remedy: Request indexing for the affected URLs.

## SEO, and the one canonical host (2026-09-25)

- **The Google Business Profile exists (verified 2026-10-17)** — "Admission Hands · Counselor in Noida",
  `https://www.google.com/maps?cid=15474144466729356168` (feature id `0x390ce5c62016fac3:0xd6bf34682e7acb88`,
  KG `/g/11zyl3kjlj`). It is the admin's `social.google` (Social links), joins the homepage Organization
  `sameAs` with its `?cid=` kept (page.tsx strips query strings from every other profile link), and the
  footer's address links to it. The address on the site (`OFFICE`, `CONTACT_INFO.address`) follows the
  profile's own wording, plus the sector it omits; the /know-us map embeds the profile's place, not the
  old pin in Sector 62. **Owner's side, open on 2026-10-20:** the profile has no phone number and no photos,
  it says 9 pm closing where the site says 10 pm (one of them is wrong), and an old "Admission Hands"
  listing at A-42, Sector 2, Noida shows "Permanently closed" for a Maps search of the brand — report it
  as a duplicate from the new profile's account.
- **The apex and www both served 200**, making every one of 3,600+ URLs a duplicate of itself and
  splitting the crawl budget. Canonicals and the sitemap already said www, so the apex now **301s
  to www at Caddy**, path preserved. `npm run smoke` and `audit_site.mjs` both target
  `https://www.admissionhands.com` — running them against the apex now measures the redirect.
- **The per-college pages carry the site.** 3,479 of ~3,700 sitemap URLs. They now have
  `BreadcrumbList` (Google renders it instead of the slug) and a **visible FAQ answered from each
  college's own numbers** — including the quota beside every rank, for the reason above.
- `FAQPage` markup is present but **buys nothing in the SERP today**: since August 2023 Google
  shows FAQ rich results only for government and health authorities. It is there for the on-page
  answer, and `lib/collegeSeo.ts` says so in a comment so nobody later assumes otherwise.
- Titles dropped the `| AdmissionHands` suffix on college pages — it spent the ~60 characters
  Google shows on the one word nobody searches.
- **Open Graph was entirely absent** on 3,479 college pages. This audience shares links into
  WhatsApp groups constantly and every one unfurled as a bare URL.
- `collegePlace()` drops a place already in the name — descriptions read "SMS Medical College,
  Jaipur, Jaipur, Rajasthan" on every such page.

**Corrections to things stated during that work:** the UG state pages *are* in the sitemap, all 33
— an earlier grep searched for capitalised slugs and they are lowercase.

### The SEO pass of 2026-10-07 — what was wrong, and the rules it left

- **The sitemap was invalid XML.** Two state slugs carried a raw `&` (`jammu-&-kashmir`), and one
  unescaped ampersand is enough for a parser to reject all 3,630 URLs. Slugs are now
  `encodeURIComponent`ed in `sitemap.ts`, and the CMS slugs are `-and-` (the page 308s the old ones).
- **`lastmod` is the date the data changed**, never "now". It used to be the second the sitemap was
  generated on every URL, which teaches Google to ignore it. College pages use `institutes.updated_at`;
  state and branch pages their level's newest; static pages send none.
  **Since 2026-10-26 the date follows what the page shows, not only the institute row** (every PG page had sat
  at 2026-09-17 through the seat matrix, seat terms, round 1 and the official fees): a PG college page takes
  `MAX(pg_seat_terms.fetched_on)`; a branch page the latest live MCC round's day when it shows that round's box;
  `/neet-pg-cutoff` and `/neet-pg-marks-vs-rank` the round's day; stipend state pages and `/md-ms-india/bond` the
  seat terms' date. **`fees` has no timestamp column** (the 2026-27 fee passes left no date anywhere), so a fee
  change cannot move `lastmod` until one is added — add `fees.updated_at` (nullable, no default, or every row
  claims today) and stamp it in `apply_state_fees.mjs` / `apply_official_fees.mjs` if that matters.
  An inspection of 2026-10-26 (branches + hubs sitemaps, 233 URLs): branches 80 indexed, 66 "unknown to Google",
  35 "discovered – not indexed" (General Medicine, Dermatology, General Surgery among them); hubs 30 / 11 / 9.
  Pages answer in 0.2–0.7 s to a Googlebot UA and are linked in the server HTML — it is crawl priority, not access.
  **2026-11-09:** every UG college lastmod still said 2026-09-22 after MCC's NEET UG 2026 results reached 602 pages,
  and PG college pages sat at 2026-10-18 after they began printing MCC's 2026 bands. Now a college page also takes
  `MAX(closing_ranks.extracted_at)` (IST date) and, for UG, the day its state rounds moved to `state_round_cuts`; a PG
  college with a merit-quota allotment in the latest live MCC year takes that round's day, no earlier than
  `LIVE_BANDS_FROM` (the template's ship date — bump it when a template change alters every such page);
  `/neet-ug-cutoff` and `/bds-india` the newest UG rank import. A change made only in code moves nothing by itself.
  **2026-11-10 (owner: "Google latest updated date ka data pehle dekhta hai… daily update ho"):** more real change
  sources, still never the day of the request — state pages (PG and MBBS) take their newest state notice (the page lists
  them), /neet-pg-statistics and /neet-pg-seat-matrix MCC's added-seat files and NMC's register date, /neet-pg-choice-filling
  and /neet-pg-process the schedule (pg_schedule rows or a Zyn notice's applied dates). On that day 97 of 120 state pages
  were dated within three days. The reviewer line shows the date again (it had been taken off an hour earlier).
  Google's view: `node --env-file=.env.local scripts/gsc.mjs sitemaps` (last read per file, spends no inspection
  quota); `gsc.mjs sitemap` resubmits the index after a deploy that moves many dates.
  **2026-12-06 (owner: "sab pages par latest updated date & time google ko bhejre hai?"):** a page that puts its own
  `dateModified` on `webPage()` must pass it through `pageModified(path, own)` (lib/pageChanged.ts: the later of its data
  date and the watcher's `changed_at`, as IST) — ReviewedBy gives the same @id the watcher's time, and the round and city
  pages had carried two different dateModified values (round 1: a raw `2026-10-24T13:10:26.020477+00:00` beside
  `2026-12-05T15:02:05+05:30`). `istStamp` lives in lib/pageChanged.ts now. /ayush-colleges takes the UG rank date. Left
  with no lastmod on purpose (no honest data date; the watcher dates them on their first change): /contact, /team,
  /videos, /mbbs-india/deemed-universities and the nine /neet-mds/<slug> pages. Check: `$TEMP/dates_sample.cjs` style —
  sitemap lastmod = JSON-LD dateModified = the visible `<time>`.
- **The 33 state pages were invisible.** `/mbbs-india/[state]` was a client component fetching from
  `/api/content/*`, which robots.txt blocked — Google saw "Study MBBS in" and nothing else. They were
  also linked from nowhere and any slug rendered 200. Now server-rendered from `lib/stateQueries.ts`
  (counsellings per state, every MBBS college linked to its page), 404 for unknown slugs, and linked
  from `/mbbs-india` (`StatesIndex`, an orderable section) and from each other.
  **No state-wide cutoff and no state fee range on purpose**: category codes differ per counselling
  (UR, OPEN, OPEN-GEN, GM, BCA-GEN …) and the UG fee rows include ₹5-a-year junk.
  `mbbs_states` and `states` spell five states differently — `EXTRACT_NAME` maps them.
- **Share card:** `og:image` was the logo as **AVIF, which WhatsApp and Facebook do not render** — on
  the channel this audience shares through, every page unfurled bare. `OG_IMAGE` in `lib/ogImage.ts`
  is a 1200×630 JPEG (`scripts/make_og_image.cjs`), the default in the root layout and in
  `resolveMetadata`. Never point og:image at an AVIF.
- **Favicon:** the only icon was the 1088×367 wordmark labelled 32×32, and `favicon.ico` was that PNG
  renamed. Google needs a square icon (a multiple of 48px) to show one beside a result.
  `scripts/make_icons.cjs` cuts the shield into `icon-48/192/512.png`, `apple-touch-icon.png` and a
  real multi-size `favicon.ico`.
- **Homepage JSON-LD** had `logo: lovable.dev/opengraph-image-p98pqg.png` (the template's image on
  someone else's domain) and a LinkedIn `sameAs` that is not ours. It now uses `organization()` +
  `website()` from `StructuredData.tsx`; `sameAs` is the admin's `social.*` settings only.
  `WebSite` is what Google takes the **site name** from — homepage only, `url` = the canonical.
  No SearchAction: the sitelinks search box was retired in Nov 2024.
- **robots.txt allows `/api/content/`** (more specific than the `/api/` disallow), because Google
  renders with JavaScript and a blocked fetch is content it never sees. `/login` is deliberately
  *not* disallowed — a blocked page cannot show Google its `noindex`.
- Titles and descriptions changed through `scripts/sql/seo_copy_2026_10.sql`, **guarded on the old
  value** so an admin edit is never overwritten. `page_seo` wins over code — change copy there.
- **Search Console, set up 2026-10-08 — the site had never been verified with Google.** Domain property
  `sc-domain:admissionhands.com`, verified by a DNS TXT record in Cloudflare (**do not delete the
  `google-site-verification` TXT at the apex** — Google re-checks it and drops the property). Owners: the
  service account `search-console@admissionhands-seo-1008` and gulshantomar.1493@gmail.com. On the first
  look, the homepage was indexed but `/neet-college-predictor` was "unknown to Google".
  `node --env-file=.env.local scripts/gsc.mjs status` shows sitemap processing and key URLs;
  `inspect <url>` any one. Key file: `GSC_SA_KEY` (outside the repo). No "request indexing" — Google's
  Indexing API is for job postings only.
- **Bing Webmaster Tools (2026-10-21):** its "Import from Google Search Console" found nothing (our GSC
  property is a whole-domain one), so the site is verified by meta tag: `msvalidate.01` is printed in the
  root layout from the admin setting `seo.verify.bing` (Admin → Content → "Site verification"; only a
  32-hex code is accepted). Add the site in Bing as `https://www.admissionhands.com/`, the canonical host.
- **AI search (2026-10-21, owner: "AI ke liye optimised karo… conversion aaye").** Measured first:
  every AI crawler (GPTBot, OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot, Claude-SearchBot,
  Google-Extended, Applebot, bingbot, meta-externalagent, CCBot) gets the full page and robots.txt allows
  them — www is DNS-only on Pages, so the zone's bot rules never apply. GA4: chatgpt.com sent 36 sessions in
  60 days, all to deep data pages (radiology branches, Gujarat/Maharashtra PG states), converting at 5.6 key
  events per 100 sessions against Google's 2.0; no other assistant yet. The web outside our site never names
  "Admission Hands", so assistants cite our data but do not recommend us — that needs mentions elsewhere
  (Google reviews, YouTube, Quora/Reddit by a person, press for the stipend report), not code.
  Built: **`/llms.txt` is a route** (`app/llms.txt/route.ts`) from live figures, wording in Admin → Content →
  "AI summary (llms.txt)" — the hand-typed file of 2026-10-08 said the predictor showed "every seat … by
  round" and that we publish colleges' closing ranks, both untrue since 2026-10-12, and an assistant repeats
  it to students. **A counsellor card after the main table** of branch, PG state, stipend (hub and state)
  and NEET PG cutoff pages (`components/lead/DataPageCounsel` → `CounselCard`; words in "Counsellor card on
  data pages") — those pages had their only counsellor block under the FAQs, and branch pages none.
- **IndexNow hourly, streamed, since 2026-11-15** (was one daily batch from 2026-11-10, which Bing Webmaster Tools flagged
  "IndexNow is in batch mode"): `POST /api/cron/indexnow` (server crontab minute 25, heartbeat `indexnow`, 3 h) sends sitemap
  pages whose lastmod moved since they were last sent (`indexnow_sent`, migration 0064 — seeded with every page's lastmod on
  15 Nov), at most 100 an hour, hubs and states first, changes up to 7 days old. A big import drains over a day.
  The old line is in `/opt/admissionhands/backups/crontab-before-indexnow-hourly.txt`.
- **Bing's "Important URLs … cannot appear in Copilot" (NOARCHIVE, 44 pages, seen 2026-11-15)** is a stale scan: no page
  serves noarchive (only /admin does), and Bing's own URL Inspection of a listed page (GMC Eluru) says "Indexed
  successfully · No SEO/GEO issues found". Re-check the recommendation in a few weeks; it should clear on recrawl. Bing's
  AI Performance (Copilot citations) is at bing.com/webmasters/aiperformance — it errored on 15 Nov, look again.
- **IndexNow** (Bing, Yandex, Naver, Seznam): `node scripts/indexnow.mjs --since <date>` after a change,
  or with paths. The key file `public/<32 hex>.txt` is public by design. All 3,630 URLs submitted
  2026-10-08. Cloudflare's Crawler Hints would automate this but cannot be enabled by API token (10405).

### The audit pass of 2026-10-08 (Seobility 81, Sitechecker 87, Semrush 53, DotPlus 84, Social Trafic 90)

Fixed: H1 "admissionin" (space before the `<br>` — parsers drop whitespace-only text), image alt/size,
the alerts bar's three looping copies were 36 external links for 12 notices (only the first copy is links
now), 15 star SVGs → one text node, button-inside-link and sub-44px tap targets on the homepage, WebSite
description/sameAs, hreflang en-IN + x-default, `X-XSS-Protection: 0`, dns-prefetch for analytics, and
anonymous HTML at the edge. PSI after: home mobile **94** (from 81), predictor 97, desktop 99, SEO 100, BP 100.
**Not code:** Semrush's off-page 0% (backlinks) and missing X/LinkedIn (add them under Admin → content
`social.twitter` / `social.linkedin` and they flow into the Organization/WebSite `sameAs` automatically).
Audit tools flag Next's 16 inline RSC scripts and "render-blocking" chunks; those are framework mechanics
(chunks are async). Remaining tap-target findings are on inner pages (branches 69, md-ms-india 41).

### Earning backlinks (2026-10-08) — tools, not link spam

The user asked for something that "auto-spreads backlinks across the internet". **Not built, deliberately:**
auto-posting links to forums, comments, profiles or link networks is a *link scheme* under Google's spam
policies, detected and penalised site-wide — it would undo the SEO work above. What was built instead makes the
site the thing worth citing:

| Piece | Where | Note |
|---|---|---|
| Open data | `/data`, `lib/openData.ts` | 10 summary datasets (never seat rows), each with CSV, embed code, schema.org `Dataset` (Google Dataset Search). **Licence (owner, 2026-11-04): CC BY 4.0 on the 7 tables built from MCC/NBEMS results** (UG MBBS + BDS, PG by category, PG branch-wise, marks vs rank, SS, MDS — `license: CC_BY`, in the markup, the page, the CSV `Link` header and the embed); the 3 fee/stipend tables are compiled from imported figures, so no formal licence — "free to use with a link". Never add `license` to those without the owner confirming the rights |
| CSV | `/data/<id>.csv` | noindex, `Link: rel=canonical` to the page; formula-safe cells |
| Widget | `/embed/<id>` | Script-free HTML table. **The only framable path**: `EMBED_HEADERS` in next.config (`frame-ancestors *`, `default-src 'none'`); every other path keeps `frame-ancestors 'none'` + DENY. The embed code pairs the iframe with a plain source link outside it — that link is the one that counts |
| Cite box | `components/seo/CiteThis.tsx` | One-click HTML link + citation on the 8 data pages |
| Press report | `/reports/neet-pg-stipend-2026` | Every finding computed at render — nothing typed in, so it cannot drift |
| Outreach kit | `/admin/outreach` (server page, own session check) | Pitch email, share posts, YouTube/Quora drafts from live numbers — sent by a person, one at a time |


**2026-12-30 — clicks missing against our own CTR curve (28 days to 28 Dec; `scripts/tmp/gsc_opps_1230.mjs`).** Each page's
clicks against the site's median CTR at its position. Biggest gaps: /neet-pg-cut-off-reduction (111k impressions, 829
clicks, -502: the snippet still led with MCC's 3 Dec denial after PTI's report of 25 Dec), /neet-pg-marks-vs-rank (-223,
584 long-tail score searches at #7-8), /md-ms-india/stipend (-143), /neet-pg-statistics (-94: fact searches Google answers
itself; left alone). Shipped: the cut off page's news and description; the branches hub's title and H1 say "list, top,
clinical, rank wise" (its page_seo row blanked so the live title shows); /counselling/neet-pg/<state> titles name the newest
round the state has posted about (`noticeRound`, `round_label`) and its notices sit right under the hero; those pages are
linked from every PG stipend and fee state page and from /neet-pg-counselling/<current year>, which linked none of them
("<state> neet pg counselling" stood at #9-15 in every state). Judge around 20 Jan 2027; Google's January 2027 core update
is announced, so compare with untouched pages.

**2027-01-02 — the round page before its result, and cut offs by state.** /neet-pg-counselling/2026/round-3-result stood at #8-9 on
500-3,000 impressions a day with few clicks, and only about five pages linked to it: its title and H1 now carry the result date,
MCC's notices for the round are on it, last years' round pages point to it, and the menu and footer link it from every page.
New family `/neet-ug-cutoff/<state>` (`pages-built.md`); the hub's title is "state wise & category wise", BDS's is "for
government colleges" (#13 before). Judge the round page on 9-12 Jan and the states around 1 Feb 2027. Not built: NEET UG / PG 2027 exam pages — NTA's site
refuses automated reading and NBEMS lists no 2027 exam, so no date could be confirmed.

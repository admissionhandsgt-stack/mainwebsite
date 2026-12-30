# PG bond and stipend — detail moved from CLAUDE.md (2026-12-18)

Covers: Official PG bond and stipend by state (pg_bond_*, pg_stipend_*), the listing's caveat, per-state stipend pages.
Moved word for word; the hard rules from here are also summarised in CLAUDE.md.

## Official PG bond, state by state (2026-11-16, owner: "Bonds wgrh sahi se updated nhi hai… detailed mai dalo")

The PG data session (zyn-92) read each state's own 2026-27 bulletin / prospectus / GO / gazette, MCC's bulletin and each
private or deemed college's own notice: `D:/Admisson Hands/pg_handoff/from_pg/official_bond_all_states_2026-27.json` — 25
states + MCC, 302 colleges, every figure with its URL, page and quote. It replaces the third-party compilation
(`pg_seat_terms`) wherever it reaches; the compilation stays only for states not read yet, under its caveat.
- **Load:** migration 0065 (`pg_bond_rules` jsonb per state + "mcc", `pg_bond_colleges` per college), `npx tsx
  --env-file=.env.local scripts/import_official_bond.ts [file] [--show] [--applies] [--apply --backup <f>]` — dry run by
  default, replaces both tables. **`our_id` is `institutes.source_id`** (the PG tool's College_ID), not `institutes.id`;
  a row must be a PG institute of the same state or it is held back (2 Jharkhand colleges not in our list).
  Backups in `D:/Admisson Hands/pg_handoff/bond_tables_before_*.json`.
- **Read side:** `lib/officialBond.ts` (tag `official-bond`): `govtBond()` (years, amount range, `flag` not_notified /
  lead), `hasOwnBond()` (years/amount/branch amounts > 0 — many official rows say "no bond of its own" in words),
  `AIQ_BOUND` (states whose government bond binds AIQ seats, **set by hand from each state's `applies_to`** — a regex read
  them wrong; re-read with `--applies` after every re-import), `isCentralInstitution()` (AIIMS, ESIC, JIPMER… never get a
  state's bond), `clean()` on every string (strips local research paths like `D:/Zyn/…` and "(file id time-stamp…)" notes),
  `sessionOf()` (the field is sometimes a sentence), `safeUrl()` (never links svmcpondy.com, iqcitymedicalcollege.in,
  kimsmedicalcollege.org, pimslko.edu.in — compromised sites per zyn-92).
- **Never shown as a figure:** a `lead_not_verified` government bond (Jharkhand), anything "not stated", a not_verified
  college (only "ask the college"). Researchers' notes about their own reading are filtered (`INTERNAL` in the state page).
  **A college's own rows too (2026-11-25, `publicTerms()` / `RESEARCH_NOTE` in lib/officialBond.ts, applied in both
  loaders):** the college bond and stipend blocks had printed the research file's working notes on 251 pages — "The
  listing's '1 year / Rs 50 lakh' therefore joins two different rules", "The 2026-27 KEA PG e-brochure was not found
  online", "Aggregator claims … (mdmsenquiry/futeducation)", "careeredwise lists … single blog report, unverified",
  "Aside on stipend: … the listing's Rs 1,00,000 is wrong", "(none_in_official_documents, …)". A sentence comparing the
  listing, naming another site, or saying what was or was not found is dropped; "not found - ask the college" reads
  "ask the college in writing"; note brackets go. Check a re-import with `scripts/tmp/harness/public_terms_diff.ts`
  (every changed sentence; no field may be emptied) and `college_notes_scan.ts`.
- **Pages:** `/md-ms-india/bond/<state>` (25, `components/bond/OfficialBond.tsx` renders each state's own shape: government
  bond → leaving the course → round by round → deposit → private colleges' own bonds with DataTools → government colleges
  by name → notes → FAQ; copy "Page: PG bond in a state"); `/md-ms-india/bond` leads with the official table + MCC's rules
  (`#mcc`), the compilation only for states not read (copy "… — official rules"); PG college pages carry
  `components/bond/CollegeOfficialBond` (`#official-bond`: the college's own row, or its state's rule on a state
  government college) and a "Does <college> have a PG bond?" FAQ, and SeatTerms hides the listing's bond and exit
  (`hideBond`); stipend state and NEET PG counselling state pages use the official rule. In the states sitemap (dated by
  the reading), llms.txt, and the edge's DATA_PAGE.
- **"0 years" where the documents carry no bond (owner, same day: "jaha par … notice par bond nhi hai wha verify karke 0
  years bond karo").** Only where a document was read: a college with status none_in_official_documents or an official row
  saying "No … bond" / "None" / 0 years (`noOwnBond`, 107 colleges) reads "0 years · no service bond…"; a state whose own
  documents state no service bond (`govtBond().zero`: Delhi, J&K for its domicile, Puducherry) reads "no service bond (0
  years)" (`serviceYears`). Never for not_verified rows, Haryana (not notified), MP (a bond form, no figures) or Jharkhand
  (a lead).
- **No per-figure source lists (owner, same day: "source karke original notice die hai wo hatado last mai ek jagah
  likhdo sourced from official updates").** `Sources` renders nothing (`SHOW_SOURCES = false` in
  components/bond/OfficialBond.tsx — the data keeps every URL/page/quote) and the tables have no "Document" column; bond and
  stipend pages end with `<SourcedNote>` ("Sourced from official updates: …", copy `sourced_note` in "Page: PG service bond
  — official rules" and "Page: PG stipend — official figures"). Don't write "every figure links its notice" anywhere.
- **One look for every college, nothing dropped (owner, same day: "ask the college… sab jagah alag alag si info… belief
  girta hai… blank space reduce compact design yet no information miss").** The bond and stipend college tables
  (`CollegeBondTable`, `CollegeStipendTable`) show only colleges whose terms are confirmed, each row the same columns
  (college + "2026-27 notice" / "2025-26 sheet (latest)" under its name — `sourceWords`, bond, leaving · deposit); every
  not_verified college is named once in `UnconfirmedColleges` under the table, with copy `ask` ("{n} more colleges: …
  not confirmed in an official document yet… our counsellors confirm…"). Status chip "Not confirmed yet", never "Ask
  the college" per row. A college whose only record is NMC's college-wise list shows one figure, "₹30,000 a month, as
  it told NMC in 2024" (`nmcReturn` in lib/officialStipend.ts), never the list's raw text. Leaving the course and the
  security deposit sit side by side; the stipend state page's three cards are CSS columns; sections `py-8 md:py-10`.
- **Never "not confirmed" where we hold a figure (owner, same evening, on a college page: "aise chije dalenge to students
  kaise humpe bharosa karenge… we are expert counsellors… what is the difference?").** A not_verified row is not official
  and is not shown as a gap: the college's terms **as listed for the counselling** (`pg_seat_terms`, folded per college by
  `getListedTermsByState` / `foldListed` in lib/pgSeatData.ts — non-DNB seats only) fill the bond and stipend tables
  (every college a row, marked "as listed for the counselling", the caveat `ask` under the table), the college page's
  boxes (chip "As listed", plus NMC's at-par rule against the state's government rate), the bond FAQ, and Jharkhand's
  government bond (only a lead in its documents: 3 years, ₹30 L as listed). Karnataka-type states with no rupee order
  show the listed government median. Only a college with nothing listed anywhere points to the state's rules above.
- **…but never the listing's BOND figure (2026-11-28, owner: "figure agar nahi hai to clear smartly way se handle karna hai
  aisa likhna bond figures hum claim kie bina empty information ko handle kar sake").** Supersedes the rule above for the
  bond (the listing's stipend still shows, marked and with its caveat). `listedBondText` returns null like
  `listedExitText`; no page, PDF, email or bot answer prints the counselling listing's bond years, amount or "N of M list a
  bond" count. Where no official document gives a college's bond, `CollegeOfficialBond`'s ask block says so plainly and is
  useful: the bond is set in the admission papers you sign, what to get in writing (whether the seat carries one, years,
  the amount if not served, what leaving costs), the state's official private-seat rules where read, and that our
  counsellors check it — words in Admin → Content "Page: PG college pages — MCC seats, bond and stipend" (`bond_ask_*`).
  SeatTerms prints no bond row (its official "Leaving the seat" row stays). Bond state pages: an unread college row reads
  "no official figure · In its admission papers: get it in writing" (no sort amount); a lead state (Jharkhand) quotes no
  figure (`govt_lead`). The hub names the ten small states/UTs whose documents are not read (A&N, Arunachal, Chandigarh,
  DNH, Ladakh, Manipur, Meghalaya, Mizoram, Nagaland, Sikkim) and lists their government colleges by name only. Stipend
  state, counselling state, branch × state and city pages: the state's own rules or "Ask in writing", never the listing.
  Bot: `bondChecks` says what to ask; a state not read gets no bond answer; India's bond answer comes from the states' own
  rules; `branchMoney` bond answers are off. Copy changed with `was` — re-run `seed_page_copy.mjs` after the deploy.
- **The deep check of the 156 unread colleges (same night; owner: "government figure par nhi jaana… deep jao blogs news
  forums… sahi info").** Six research agents, every figure with URL, quote and date and a status: official / corroborated
  (2+ independent sources) / single_report / conflicting / not_found. Stipend: official 1 · corroborated 3 · conflicting 15
  · single 9 · not found 26. Bond: official 92 (mostly the STATE's rule for those seats — KEA, KNRUHS, DME MP, Dr NTR UHS…;
  ~32 cite the college's own document or MCC's Annexure-C) · single 15 · not found 28. The listing is sometimes plainly
  wrong (Sri Venkateshwaraa Puducherry listed ₹7,000, its own prospectus ₹40,000; Hamdard ₹1,00,000 vs its own ₹80,000) or
  a copy of the state rate (Kiran, Azeezia, Mahaveer, RIMS Raipur, RVM); meducate.in repeats the listing, so it is never
  independent corroboration. Official rows went to zyn-92 (official_rows_for_zyn92.json) to re-check against each source
  and fold into the official files — that session owns them. The owner's display rules: a private college never shows the
  state's government rate beside its own figure ("misleading"); stipend precedence official › corroborated ("Reported",
  `getReportedStipends` in lib/collegeResearch.ts) › the listing ("As listed"). Everything else — residents' complaints, the
  ED charge-sheet at Mahadevappa Rampure, NMC's ₹1 crore fines (Akash, Prasad Lucknow) — is **for counsellors only**: table
  `college_research` (migration 0067, `scripts/import_college_research.ts <dir> [--apply]`, the files stay outside the repo
  because the repo is public), shown on **Admin → College notes** (`/admin/college-notes`, session-checked). Never on a
  public page.
- **Two new private PG colleges, Jharkhand (same night, owner's OK here and in zyn-92's session):** Laxmi Chandravansi,
  Palamu (JH/003/P/3, 6 branches × 4) and Netaji Subhas, Jamshedpur (JH/006/P/4, 5 × 4), first batch 2026-27, counselled
  by JCECEB as "All India & NRI" (not MCC). `scripts/sql/jh_new_pg_colleges_2026_11_16.sql` (guarded): institutes 4670/4671
  (source_id 9301/9302 = zyn-92's ids), quota "JCECEB All India & NRI", NMC pairing (its register still lists only their
  MBBS — their MD/MS courses arrive at a later weekly sync), NSMCH's own 2026-27 tuition a year (₹26–60 L, hostel ₹4.5 L)
  and LCMCH's six branches "Not published by the college yet". No cut-offs (first batch); bond/stipend unpublished. They
  are on no state list or directory that reads seat_options until a round is published there.
- **Three more first PG batches, 2026-27 (2026-11-17, owner: "verify if they have NEET PG fees this year and build the
  college page").** `scripts/sql/new_pg_colleges_2026_11_17.sql` (guarded), from NMC MARB's PG seat matrix of 06-11-2026
  (nmc.org.in/whats-new/download/1884 — read it with `pdftotext -table`; `-layout` and `-raw` misalign the course column):
  Banas, Palanpur (GJ/004/P/3, 12 × 4 seats, institute 4672), JIET, Jodhpur (RJ/036/P/3, 14 × 4, 4673), Vyas, Jodhpur
  (RJ/047/P/5, 13 × 4, 4674); source_id 99101–99103 (ours). JIET and Vyas take their 2026-27 tuition a year from the
  Rajasthan board's private-college fee sheet (pg.neetrajasthan.com/notifications/1794824607098.pdf — the copy carrying
  them; AI = "RAJ Priv-All India", State = "RAJ Priv-Govt Quota", Mgmt = "RAJ Priv-Mgmt Quota", as for the other Rajasthan
  private colleges), hostel, caution money and the colleges' remarks (Vyas: State/AI fees subject to FRC Rajasthan's final
  fee, on fee_label); both are in the board's Round 2 MD/MS matrix of 14-11-2026. Banas: not in Gujarat's Round 1 matrix,
  Round 2's not posted, no 2026-27 PG fee published — its branches read "Not published yet". Santiniketan, Bolpur has no
  PG course in NMC's matrix: no page. The board's sheet is read through its site's API (`GET
  https://pg.neetrajasthan.com/api/v1/user/getAllNotifications` lists every notice and file). "Dr. Pinnamaneni Siddhartha
  Institute of Medical Sciences, Gannavaram" is our Dr. PSI Medical College, Chinoutpalli: its full name is shown under
  the H1 and in the markup (`lib/collegeFullNames.ts`, keyed by slug) — families search "psi medical college", so the
  title keeps the short name.
- **Deemed universities, branch by branch (2026-11-17, the owner's deemed keyword sheet: 54 colleges × 15 branches × 11
  searches).** Measured first: the 54 deemed pages had 6,212 impressions in 90 days (fees 3,980, stipend 952, cut off 648;
  only 660 named a branch; "seat matrix / eligibility / admission process / total fees" ≈50), at positions 6–10. So no 810
  new URLs: `components/colleges/DeemedBranches.tsx` on every PG college page with MCC "Deemed" seats replaces MccSeats there
  — a table, one row per branch with its own anchor (#md-radio-diagnosis) and chips to jump: MCC's paid / NRI / minority
  seats, the paid and NRI fee a year (the college's own 2026-27 notice exactly, else a bracket), and "paid seats at deemed
  universities, up to AIR …" from the latest MCC round (`LatestRound.byCourseDeemed`, 3+ colleges) — said to be the least
  competitive of them, never this college's rank. Plus FAQs "What is the MD Radiology fee at <college>?" (two most-searched
  branches with a fee) and "What is the <branch> cut off at <college>?" (the group figure, and that we never publish one
  college's closing rank). Judge on Search Console ~3–4 weeks after.
- **Private and government college keyword sheets (2026-11-17, owner: "existing matching kuch hoto skip karna").** 227 of
  the sheets' 265 colleges already have a PG page; 90 days of Search Console gave the private pages 9,188 impressions (fees
  2,561, stipend 1,377, cut off 1,105 — all answered already) and only 218 naming a branch ("nims jaipur md medicine fees",
  "gcs md medicine fees"); the government sheet 167. So no new pages: the PG fee table has a branch strip linking each row's
  existing `#fee-<branch>` (6+ branches; one scrolling row on a phone), and a private college (NMC type Private, not deemed)
  answers "What is the MD General Medicine / MD Radiology … fee at <college>?" for its two most-searched branches with a
  fee — one line per fee with the quotas that share it, cheapest first, the dearest always kept, official vs ≈ said.
- **17 Nov, owner "1,2,3,4,6,7 karo":** (1) every visitor-facing Telegram link is the channel's request-to-join link
  `https://t.me/+2oCwgUBSa6xjOGJl` (CONTACT_INFO.telegram, `social.telegram` default and stored row) — the students' bot
  welcomes and approves; the public `t.me/AdmissionHandsIndia` stays only as the Organization's sameAs
  (CONTACT_INFO.telegramPublic) and the admin posting card. The WhatsApp template `ah_meet_counsellor_v2` still carries
  the public link (Meta-approved text; changing it needs a new template). **`ah_meet_counsellor_v3`** (v2 word for word with the request link, `scripts/wa_counsellor_v3_template.mjs`, owner's OK 2026-11-17) was submitted that day — id 1899001298208707, MARKETING, PENDING; `lib/followups.ts` sends v3 once Meta approves it, v2 until then (`--status` on the script reads Meta's answer). (2) Notices print Zyn's approved
  `public_brief` / `public_points` under the title (components/states/NoticeSummary, state pages and
  /neet-counselling-updates); notices sent before 16 Nov have none unless Zyn re-sends them. (3) A "no stipend" college's
  box shows its document's branch lines and its own earlier declarations (`history`, from the PG session's notes). (4) State
  rounds from the PG session's round-closing feed: `scripts/import_state_round_feed.ts "<feed key>" --printed … --counselling
  … [--note …] [--apply --backup f]` (feed college_id = our source_id, quota labels ours). Loaded Haryana (provisional R1
  after grievances, 12 Nov, 389 lines / 19 colleges) and Assam (R1 5 Nov, 253 / 9). Odisha's revised R1 (279 lines) is
  not swapped in: its allotment rows would no longer match — take it with Round 2. Puducherry waits for a final list.

**A data import shows at once (owner, same day: "ek ghante mai kyu… cache refresh karke instant reflect"):** after an
import's `--apply`, run `bash scripts/revalidate_tags.sh --purge <tag…>` — it asks the app on the server to drop those
`unstable_cache` tags (`POST /api/cron/revalidate`, cron secret read on the server, allow-listed tags only) and, with
`--purge`, clears Cloudflare's edge. Both import scripts print the line. Without it the data caches refresh within an hour
and the edge serves data pages up to 6 h stale.

## Official PG stipend (2026-11-16, owner chose to wait for it: "bond ki tarah pura official")

`D:/Admisson Hands/pg_handoff/from_pg/official_stipend_all_states_2026-27.json` (zyn-92): 25 states' government-college
MD/MS stipend, NMC's rules (`national`), Central Govt institutes (`central_govt`), 302 private/deemed colleges (statuses
official_2026_27 / official_older / states_no_stipend / not_verified). MD/MS only — no DNB figure.
- **Load:** migration 0066 (`pg_stipend_rules` incl. slugs "national"/"central", `pg_stipend_colleges`),
  `npx tsx --env-file=.env.local scripts/import_official_stipend.ts [--apply --backup <f>]` (our_id = `institutes.source_id`).
- **Read side:** `lib/officialStipend.ts`. A state's `govt.kind`: figures (the order's Y1–Y3), basic (UP, Haryana,
  Rajasthan — basic pay only; always shown "basic + allowances", never as the stipend), disclosure (Maharashtra, Odisha,
  HP, Goa, Uttarakhand, Punjab, AP, Gujarat — from an official government-college document, labelled so), formula (Odisha,
  West Bengal, Delhi — the order's words), none (Assam, Chhattisgarh, Karnataka, Telangana, J&K, Tripura — no figure, their
  words hold press leads). `NO_FIGURE` / `FROM_DISCLOSURE` are set by hand from zyn-92's notes: re-read on a re-import.
  `sentences()` drops researcher remarks ("Checked:", "seen", "Lead:", "per press", "search index", "HTTP 404"…). A private
  college is never filled from the state rate; a not_verified row shows only "ask the college".
- **Pages:** `/md-ms-india/stipend/<state>` leads with the official section (`#official`: government card + the state's
  private-college rule + NMC's at-par rule + each college's own figure, DataTools) and an official hero/title ("Uttar Pradesh
  PG Stipend 2026-27: Govt ₹56,100 Basic + DA a Month"); the listing's table follows as "as listed for the counselling". The
  hub leads with the official state table, NMC's rules and Central Govt pay. PG college pages carry `CollegeOfficialStipend`
  (`#official-stipend`; the college's row or its state's rate on a state government college) and hide the listing's stipend
  in FeeTable and SeatTerms (`hideStipend`).
- **The listing's stipend was mislabelled** "each college's own published stipend" on the stipend, PG state, branch × state
  and report pages and in the search-answer bot — all now say "as listed for the counselling, not an official notice".
  **And it mixed DNB rates in** (₹1,30,653 topped many states): `LATEST_STIPEND` now reads MD/MS and college-diploma rows only.
  College titles still quote the listing's stipend while the title test runs (until ~9 Dec).
- **Everywhere else that spoke of stipend or bond (same day, owner: "deploy and complete kardo"):** the search-answer bot
  (`stateStipend`, `nationalStipend`, `bond` in lib/huntAnswers.ts) answers from the official rules where read and points
  a state's bond search at `/md-ms-india/bond/<state>` (SPECIFIC in searchFaq.ts knows the bond pages); the WhatsApp fee
  PDFs' stipend and bond cards use the official rules (all 24 rebuilt — `data_date` is the fees' date, so no update message
  went out); city pages lead with the state's official stipend and bond, take a college's official figure in the table and
  drop the DNB rate from the listing; a PG college's "What is the PG stipend at …?" FAQ answers from the official figure
  (Goa Medical College's listing said ₹80,000 against its own ₹60,000). A state stipend page exists only with three
  colleges listed, so Goa has none — links to it are drawn only where the page exists.

## One stipend per college, best source first (2026-12-30, owner: "median fees and stipend info … more accurate")

`lib/collegeStipend.ts` (`getCollegeStipends`) is the only place a median, a table, a city page, the site-wide
`{*_stipend_*}` tokens, the directory or the bot reads a college's stipend. Five queries used to take the listing's highest
figure each; `liveFigures.ts` had also counted the DNB rate. Against the 185 colleges whose own document we hold, the
listing was more than 5% off at 34. Order: the college's own document → its state's order (state government colleges, only
where the order prints the whole pay, never a central institution, never where the listing sits more than 25% away) → a
corroborated report → the listing's commonest figure. A document with one undated figure, or that says no stipend, gives none.
331 of 576 colleges now read from an official document. Never print the middle of government and private together as "the
stipend" of a state: Haryana's ₹81,500 is nobody's pay. `stipendBasis()` writes how many are official; `SOURCE_WORDS` marks
each row. Test: `scripts/tmp/stipend_compare_1230.ts` (with `scripts/pdf/tsconfig.json`).
Same day: a fee row that names no quota is `unstated`, in no median (`familyOf`, `FAMILY_SQL`, `QUOTA_STATED`); the PG
directory's fee is `seat_options`' (official first), not the lowest `fees` row; city FAQs read the unfilled copy, so a missing
figure drops the question (Jaipur had printed "— a month").
Same day, `scripts/sql/stipend_states_2026_12_30.sql`: official government figures for six states that had none or lacked years
2 and 3 — Tripura 55,200 / 56,925 / 58,650 (state memorandum), Assam the same (Lakhimpur and Silchar), Telangana 67,032 / 70,757 /
74,482 (Siddipet, G.O.Ms.No.90), J&K 62,390 / 66,060 / 69,730 (Anantnag; moves with DA), Karnataka 56,250 / 62,500 / 68,750 (two
colleges), Gujarat 1,00,800 / 1,02,480 / 1,05,000. A declaring college's figure is marked `figure_is`. Only Chhattisgarh is left in
`NO_FIGURE`. Rules as they were: `D:/Admisson Hands/fee_backups/pg_stipend_rules_before_2026_12_30.json`.

## Per-state PG stipend pages (2026-10-20)

`/md-ms-india/stipend/[state]` for every state with three or more colleges publishing a monthly stipend
(`getStateStipend` in `lib/cutoffHubQueries.ts`, same rule as the hub): median / govt / private, every
college's Y1–Y3, the state's government-seat bond box from `pg_seat_terms` (third-party caveat), FAQs.
It answers "rajasthan pg stipend", "gujarat pg stipend", "punjab pg stipend" — in GSC 7–18 Oct the stipend
cluster was 4,123 impressions, mostly state queries, all landing on the national page. The hub's state
table and chart link to them; PG state pages link to theirs and now carry MCC's 2026 seats for the state
(`getStateSeatMatrix`, "md medicine seats in maharashtra"). In the "states" sitemap. Copy:
`page.pg_stipend_state.*`, `page.pg_state.mcc`.

**Management and NRI pages (2026-10-20).** GSC showed both losing ~90% of impressions after 17 Oct — a
long tail of "<college> management quota fees" that most likely went when Google re-crawled them without
the college rows the 12 Oct rule removed, while their titles said "Fees 2025" in the 2026 season. Both now
list MCC's 2026 deemed-university paid / NRI seats college by college and branch by branch
(`getDeemedQuotaSeats`, inside `components/quota/QuotaPage.tsx`; copy `page.quota_management.mcc`,
`page.quota_nri.mcc`) — seat counts, never ranks — and the title's year is that delivered 2026 data
("Management Quota MD/MS 2026: 6,421 Paid Seats & Fees"); the description names the fee year. Judge it
on GSC after 3–4 weeks before touching these titles again.


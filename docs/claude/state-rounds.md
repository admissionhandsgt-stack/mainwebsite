# State counselling rounds — detail moved from CLAUDE.md (2026-12-18)

Covers: A state's own NEET PG round pages, and the state counselling rounds of the year in progress (state_round_cuts, imports, adapters, new PG colleges).
Moved word for word; the hard rules from here are also summarised in CLAUDE.md.

## A state's own round, as a page — `/neet-pg-counselling/<year>/<round-slug>/<state>` (2026-11-24)

Owner: *"jaise humne round wise MCC ka result page banaya hai aise sab states ka banaye usko indexing and keywords target
kare"*. Demand was measured first (`scripts/tmp/state_round_demand.mjs`): 458 of the 7,891 autocomplete searches the
research bot holds name a state with a round, result, merit list, seat matrix or schedule ("haryana neet pg round 2
result", "maharashtra neet pg merit list 2026", "wbmcc neet pg counselling round 3"), across 25 states, and Search Console
showed us for almost none of them (185 impressions in 28 days) because no page answered them. `lib/stateRoundPages.ts`,
`app/neet-pg-counselling/[year]/[round]/[state]/page.tsx` — the state twin of MCC's round page, one level under it.

- **What a page holds** (nothing new is collected; it was all on the site, never per round): the state authority's own
  notices for that round — owner-approved in Zyn, each linked to the authority's file, labelled result / merit list / seat
  matrix / schedule / registration (`noticeKind`, from the title's words) — the round's result in group figures where the
  allotment list is loaded (`getStateRoundOf`, the same `state_round_cuts` figures as the PG state page: by quota, category
  and branch, 3+ colleges, never a college's closing rank), the same round last year branch by branch from the state's own
  results (`closing_ranks`, the state's main merit quota, open category, 3+ colleges), "what to do next" (general, true of
  every state: no state's own rule is typed), FAQs built only from facts the page has, the state's other rounds, the round
  in other states, the state's other pages.
- **Which round a notice is about:** Zyn's `round` when it has one, else the first round the title names (`roundOrder`:
  "Round-2", "Round -1", "Round1", "Round- II", "2nd round", "second phase", "Phase II"; a mop-up round is the third, a
  stray round the fourth). A notice that names no round is on the state pages only.
- **"Is the result out?"** is answered from a notice that is a list, a result or the allotments themselves — "first round
  seat allotment SCHEDULE" and "allotment facility for OPTION confirmation" are not results — or from a loaded allotment
  list. A `published_on` after today is a date inside the notice, so the approval time is used.
- **Which pages exist:** the running counselling year only (`getCounsellingYear`), a state × round with a notice or
  figures: 49 on the first day (rounds 1 and 2; round 3 and stray pages appear as the states post them), 40 indexable. A
  page with neither figures, a result notice nor two notices is `noindex, follow` and out of the sitemap; any other state,
  round or year is a 404. In the states sitemap, dated by the round's newest notice or the day its list was loaded.
- **Titles say only what the page has:** "<State> NEET PG Round 2 Result 2026: Merit List & Seat Matrix" when a result is
  out, "… Round 2 Counselling 2026: Schedule & Seat Matrix" while awaited; "Merit List", "Seat Matrix", "Schedule" and
  "Cut Off" appear only when that kind of notice or figure is on the page.
- **Linked from** MCC's round page ("Round 2 in the states, 2026", every state with that round), the PG state page and
  the state's counselling page (`components/states/StateRoundLinks`, under the latest notices), and each other.
- **Freshness:** a published notice re-reads its state's round pages at once (`take()` in lib/zynNotices.ts); the page
  watcher reads them hourly (`tierOf`), not with the live pages every ten minutes; the edge treats them as live pages.
- **The accuracy audit of the first evening (owner: "verify … do not show any false or inaccurate information or any
  rules or claims"; `scripts/tmp/harness/round_audit.ts` prints every page's claims beside the notices behind them — read
  all of it after any change to `noticeKind`).** What it found and the rules it left:
  - *A notice's kind comes from its title alone, never Zyn's `kind`* — Zyn files "second round seat allotment –
    notification", a resignation notice and a merit list under "result" or "schedule", and Karnataka's and Jharkhand's Round
    2 pages said "result out" on such notices. A result is an allotment / selection list, the allotments, a seat allocation
    or a title that is itself a result; "allotment" or "result" inside a notice *about* something ("important notice
    regarding … on the basis of NEET PG result") is not, nor is a withheld, cancelled, extended or resigned-seat notice.
  - *The page never says a result is not out* — a result notice with no round in its title is on no round page (Andhra
    Pradesh's and Telangana's untagged results), so the wording is "no result notice is listed here yet … check the
    authority's site", and the tile says "Not listed yet".
  - *The H1 and title name only what the page carries*: "merit list", "seat matrix", "schedule" need that kind of notice;
    "Cut Off" needs this year's loaded list, and last year's table is named as last year's ("2025 Cut Off", 5+ branches).
  - *"Posted on <date>" only for the authority's own publication day* (Zyn's `published_on`; `exact`); otherwise no date
    in the sentence, and the notice line reads "listed <date>".
  - *Every "last general seat" figure names its quota* (the tile, the FAQ, the description), and the main quota is an
    MD/MS quota before a DNB one (`build` in stateRoundQueries.ts and `main` in pgStateQueries.ts: Bihar's had been
    "Bihar DNB Seats").
  - *No rule is stated* — "a seat not joined is cancelled", "one candidate holds one seat", "vacant seats go to the next
    round" came out: the page says where the rule is (the authority's notice, the state's bulletin) and nothing more.
  - Last year's table carries the in-service note (the last candidate admitted may have held a state's extra marks).
- Words: Admin → Content → "Page: a state's NEET PG round (result, merit list, seat matrix)" (`page.pg_state_round`).
  Judge on Search Console ~3 weeks after (around 15 Dec): impressions for "<state> neet pg round N result / merit list /
  seat matrix". **A state's Round 2 list, once loaded into `state_round_cuts`, gives its page figures by itself.**
- **Round 2 loaded 2026-11-25** from the counsellor tool's round-closing feed (zyn-81): Karnataka (KEA provisional, 23 Nov),
  Gujarat, Tamil Nadu (GQ + MQ in one run with `--also "TN Mgmt PG"`: the import replaces the whole state × round),
  Kerala (CEE provisional), Rajasthan, Haryana (provisional, before grievances), Chhattisgarh, J&K and Goa — runner
  `scripts/tmp/sr_r2_run.sh [--apply]` (git-excluded), backups `D:/Admisson Hands/pg_handoff/state_round_backups/`. The
  feed's source titles carry the tool's working notes, so `--printed` is the board's own title + date written by hand;
  `source_url` keeps only a real address. **A provisional list replaced by a final one is re-run the same way** (same
  key and round). Then `bash scripts/revalidate_tags.sh --purge state-round` (accepted by the route since this change).
  Same day, after zyn-81's answers: the feed's round source carries `printed` (the board's own title and date, keyed to
  the file's sha256; "" until the tool has checked a new file), which the import now uses — `--printed` is the fallback,
  and always the name with `--also`. Rajasthan's Round 2 "Provisional" list is its only Round 2 result (no "may change"
  note). Round 1 added: Andhra Pradesh (CQ + MQ, `--also "AP Mgmt PG"`; Dr NTR UHS allots by NEET PG AIR), Telangana (CQ +
  MQ), Puducherry, Himachal, Jharkhand — runner `scripts/tmp/sr_r1_run.sh`. Not loaded on purpose: Tripura, NEIGRIHMS,
  Arunachal, Sikkim (one or two colleges each, so never a figure). **The tool's college ids are `institutes.source_id`
  and final:** Banas, JIET and Vyas moved from our 99101–99103 to 9404, 9424, 9426. New PG colleges the tool lists that we
  hold no institute for (PES 9407, BGS 9405, SR Patil Bagalkot 9408, Shri Kalyan GMC Sikar 9425, 11 new TN GMCs 9428–9438,
  Kanyakumari Medical Mission 9439, 13 new Telangana GMCs 9442–9453…) were kept by printed name until the owner's OK.
  **Created the same day (owner: "haan banado"): 30 PG institutes 4705–4734** (the dry run had used up 4675–4704: a rolled-back transaction keeps its sequence numbers) under the tool's ids
  (`scripts/sql/new_pg_colleges_2026_11_25.mjs`, dry run by default; backup and `--restore`
  `D:/Admisson Hands/match_backups/new_pg_colleges_2026_11_25.json`): each paired with its NMC code (`nmc_institutes`,
  admin, level pg — NMC's register lists only their MBBS so far) and given MCC's 2026 Round 2 rows that named it with no
  institute (112 seat-matrix and 237 allotment rows, MD/MS only: "Government Medical College" + town, or the college's own
  name). MCC's code 905808, "Government Medical College, The Nilgiris" filed under Telangana with Sangareddy's address, is
  GMC The Nilgiris (its three AIQ courses are that college's NMC courses; Sangareddy is 905805 — zyn-81): its 3 matrix rows
  and 5 allotments are on 4717 with state Tamil Nadu. The matched allotments carry their college's state, as the round
  ingest gives every match (242 rows; backup `mcc_nilgiris_and_states_2026_11_25.json`). No fee written (no 2026-27 notice held). Their
  state lists were reloaded so every line attaches (KAR R2, RJ R2, TN R2, TEL R1).
  The same evening GMC Paderu (tool 9403, NMC AP/014/G/1, owner: "banado") was added by the same script — institute 4736,
  6 MCC matrix rows and 12 Round 2 allotments — and AP R2 (Dr NTR UHS CQ Phase-II, provisional, 25 Nov) reloaded. AP's MQ
  Phase-II final list (27 Nov; no provisional one) went in on 2026-11-27 with the CQ final in one run (`AP Govt PG` R2
  `--also "AP Mgmt PG"`, `--printed` naming both lists): 1,189 lines, 37 colleges. The board now prints CASF as "CA-SF";
  the feed's quota label is Round 1's "AP Management Quota-CA SF". Backup `r2_AP_Govt_PG_before_2026_11_27_mq.json`.
- **The next round's page goes live before its result (2026-11-26, owner: "sab states ke round 2 ke pages banake index
  kardo, competitors result aane ke 1-2 din pehle hi page live kardete hai").** `getStateRoundIndex` marks each state's
  next round `ahead` — the latest round that is out (its list loaded, or a result notice) plus one — and makes its page
  even with no notice of its own when it has real content: last year's same round (5+ branches) or the round before in
  figures. Indexed; the sitemap dates it by the round before. Such a page carries: a dates table from the admin's
  `pg_schedule` (the states' window and joining date, MCC's own round, the schedule PDF linked; "dates may change" when
  the row has a revision), the round before this year by quota (when its quota differs from last year's), and one
  table of last year's round before and this round beside this year's round before (one quota, open category, 3+
  colleges a branch, "past rounds, not a forecast" — a later round can close below the one before it). Title as
  searched: "<State> NEET PG Round 2 Result 2026: Date & 2025 Cut Off"; FAQs "When will … come?" (MCC's window, "a state
  can run later than that") and last year's two rounds. Never "not out": "no result notice is listed here yet". On the
  first day: Round 2 for 28 states (25 indexed) and Round 3 for the 10 whose Round 2 is out. A state with neither content
  (one or two colleges) or no round out yet (Delhi — its state quota is MCC's) gets no page ahead. Copy: the `*_ahead`,
  `dates_*`, `prev_*`, `compare_*`, `faq_when_*`, `faq_move_*` fields of "Page: a state's NEET PG round".
- **The feed carries each board's own category codes (found 2026-11-26).** KEA's "GM", "2AG", "GMH"; Gujarat's "GQ-OP";
  J&K's "OM"; CEE's "SM"; TN's "OC Open"; CENTAC's "UGE". The read side counts the open category as "GEN", so the Round 2
  lists loaded on 25 Nov had shown no figures for Karnataka, Gujarat, J&K and Kerala (Tamil Nadu only its management
  seats), and Puducherry's Round 1 none. `normCategory` in import_state_round_feed.ts now stores what the Round 1
  adapters store for the same code (a code it does not know stays as printed, out of every figure); the dry run prints
  every `printed→stored` pair — read it for a new state. Reloaded the same day (`scripts/tmp/sr_r2b_run.sh`, backups
  `…_before_2026_11_26.json`): KEA's and CEE's final Round 2 lists (26 Nov), Rajasthan's revised Round 2 (25 Nov),
  Telangana's second phase (KNRUHS CQ, 25 Nov, new — its note: seats of this phase only; 25 under court orders),
  Gujarat, J&K, Tamil Nadu (with zyn-52's PwD flag on TN's 36 "TN Govt - PwD Quota" lines) and Puducherry Round 1.
  The same evening: Andhra Pradesh's final Phase-II list (26 Nov, figures equal to the provisional one; its note came
  off) and Punjab's Round 2 (BFUHS provisional, 26 Nov — note: new allotments only, objections till 27 Nov 3 PM, a
  revised result 27 Nov if anything changes). BFUHS's revised provisional list (27 Nov, after the objections) replaced it
  on 2026-11-27: 218 lines at 20 colleges as before, note reworded; backup `r2_Punjab_PG_before_2026_11_27_revised.json`. The feed
  sends Punjab in 2025's codes (GEN-IP, EWS-IP, BC, NRI-I, CMC's GEN), which `normCategory` turns into what Round 1's
  adapter stored (GEN, EWS, OBC, NRI, Christian minority); the quota names stay 2025's ("Punjab BFUHS Institutional
  Preference Quota", "Punjab Domicile Seats"), so Round 1 and Round 2 carry different quota names.
  Then West Bengal (WBMCC provisional R2, 26 Nov: "<cat>-In-Service" / "-PwD" / MQ translated) and Uttar Pradesh (DGME
  UP's R1+R2 list, R2 allotted 26 Nov: BC→OBC, "-PH" PwD, BS / SS → BSOP / SSOP). Their new colleges were kept by
  printed name until **2026-11-27 (owner: "ye bhi okay hai"): 9 PG institutes 4755–4763** under the tool's ids
  (`scripts/sql/new_pg_colleges_2026_11_27.mjs`, backup and `--restore` `D:/Admisson Hands/match_backups/new_pg_colleges_2026_11_27.json`):
  WB 9462 Jhargram GMC, 9465 Sarat Chandra Chattopadhyay GMC Uluberia; UP 9402 Kalyan Singh Super Speciality Cancer
  Institute, Lucknow (not in NMC's register, so no NMC pairing), 9456 Ajay Sangaal Shamli, 9457 ASMC Sultanpur, 9458 Baba
  Kina Ram ASMC Chandauli, 9459 Dr B.S. Kushwah Kanpur, 9460 KMC Maharajganj, 9461 Shri Siddhi Vinayak Sambhal — each
  paired with its NMC code, plus MCC's 2026 rows naming Jhargram, Uluberia and the cancer institute (11 matrix, 17
  allotments). WB R2 and UP R2 reloaded the same day: every line attaches. Kalyan Singh GMC, Bulandshahr's MD/MS entry
  followed on 2026-11-28 (see the next batch).
- **Five more PG institutes 4769–4773, 2026-11-28 (owner: "ok kardo sab new colleges ko badhiya se"):**
  `scripts/sql/new_pg_colleges_2026_11_28.mjs` (backup and `--restore` `D:/Admisson Hands/match_backups/new_pg_colleges_2026_11_28.json`).
  Odisha, under the tool's ids: 9416 GMC & Hospital Phulbani (OD/003/G/1), 9417 GMC Keonjhar (OD/005/G/1 — NMC now
  calls it Dharanidhar Medical College and Hospital; MCC, PGMCC and our MBBS entry still print GMC Keonjhar, and the NMC
  card shows the new name), 9418 GMC & Hospital Sundargarh (OD/006/G/1; MCC prints it "…CHHITABHANGA, SANKARA,
  SUNDARAGADA"), 9420 Pabitra Mohan Pradhan MC Talcher (OD/014/G/1). Then Kalyan Singh GMC, Bulandshahr (UP/047/G/5),
  source_id **99104 — ours**. The tool keys a hospital, not its course type: Kalyan Singh's MD/MS and DNB seats both come
  as 6273 (our 504), and 128 colleges are like that (zyn-27's list, `D:/Zyn/data/staging/website_handoff/one_id_mdms_and_dnb_2026-11-28.csv`).
  **Leave their state-round lines on the tool's id.** PG state-round lines feed only group figures, counted as distinct
  colleges over 3+, so one id per hospital counts it once; splitting MD/MS from DNB lines would count a hospital twice
  and could lift a two-college figure past the minimum (a routing for 6273 was added and reverted the same day). Only
  when a year's rounds move into `closing_ranks` (per-college bands) must a DNB line go to the DNB twin — route by
  course then, as MCC's imports do. It is the MD/MS
  twin of 504 (DNB) and the two pages link each other (`pgTwinMap`, tag `seat-data`: refresh it after creating a
  twin). MCC's 2026 rows: 46 matrix, 67 allotments. Odisha R2 reloaded: all 331 lines attach. **MCC name decisions for
  every new college of 25, 27 and 28 Nov** (34, MCC's exact matrix name, kind mdms, no state — MCC files The Nilgiris
  under Telangana) are in `scripts/data/mcc_name_decisions.json`, so a re-import of MCC's handoff keeps the matches;
  add one for each new college from now on.
- **The college-mapping audit of 2026-11-28 (owner: "sare colleges ki mapping ekdum ache se double verification ke validate
  karo kuch galat to nahi hai", after Dhanalakshmi Srinivasan Medical College showed Deemed in the counsellor tool and
  Private on Google).** The tool was right: it moved from Tamil Nadu's counselling to MCC's deemed counselling in 2026 (MCC's
  12 Nov added-seats notice lists its 141 seats in the Deemed matrix, MCC's Round 2 allotted 49, MCC's NEET UG 2026 results
  allot its MBBS seats as deemed, no TN 2026 line); NMC's register still says MGR University. Google's answer in the owner's
  screenshot was about the engineering college. What it changed:
  - **21 more PG institutes** (`scripts/sql/new_pg_colleges_2026_11_28b.mjs`, source_ids 99105–99125 ours, backup
    `D:/Admisson Hands/match_backups/new_pg_colleges_2026_11_28b.json`): 17 government colleges whose first MD/MS seats came
    with MCC's 12 Nov notice and which we held only as their NBEMS/PIN entry or an MBBS entry (GMCs Alibag, Ambernath,
    Hingoli, Jalna, G.T. Hospital Mumbai, Nashik — not 202, which is NMC's separate MPGIMER Nashik —, Osmanabad, Satara,
    Alwar; SLN Koraput; Barasat, Coochbehar, Deben Mahata Purulia, Dr B C Roy Multi Speciality IIT Kharagpur (not in NMC's
    register), Jalpaiguri, PC Sen Arambagh, Tamralipto Tamluk) and 4 deemed (Graphic Era Dehradun, KLE JGMM Hubballi,
    IMS & SUM Campus II Phulnakhara — NMC wrongly names ABVMU Lucknow, so the university is set by hand —, DY Patil
    University School of Medicine Ambi). Every 2026 MD/MS matrix row now has an institute (only DNB rows are unmatched).
  - **MCC Round 2's address-style names** (`scripts/sql/mcc_round2_names_2026_11_28.mjs`, exact names, backup
    `…/mcc_round2_names_2026_11_28.json`): the five GMCs above, the AFMS institutions (AFMC, INHS Asvini, the Command
    Hospitals, IAM), Karpaga Vinayaga (2059) and bare "Amrita School of Medicine" = Faridabad (796; Kochi's rows say
    Elamkara) — 287 rows; no 2026 MD/MS allotment is unmatched now.
  - **College types from two sources** (`scripts/sql/college_types_2026_11_28.mjs`, backup `…/college_types_2026_11_28.json`,
    `--restore`): MBBS colleges on NMC's register now carry `institutes.ownership` too — government/private from NMC,
    **deemed only where MCC allotted their seats in the deemed counselling AND a second source agrees** (NMC names a deemed
    university, or the same college's PG seats are in MCC's 2026 Deemed matrix): 63 MBBS colleges (Kasturba Manipal and
    Mangalore, JSS, SRM, Amrita, Dhanalakshmi Perambalur…) had read "It is a private college". PG: Dhanalakshmi Perambalur
    → deemed; Gujarat's GMERS and municipal colleges private → government (NMC: Government; the state's own societies /
    corporations); AFMS other → government. Left on purpose (review list): MGIMS Sevagram (ours government, NMC private —
    a government-aided society), MM Sadopur (NMC names a deemed university, Haryana counsels it as a state private
    university — stored private), MGM Vashi (only MCC says deemed; left unwritten). NMC's own field is wrong for Bombay
    Hospital (filed "Government"): `NMC_MANAGEMENT_FIX` in lib/nmcData.ts. District Hospital Palakkad (364) had been
    auto-paired with P K Das Institute's NMC code; the pairing went to P K Das's own MD/MS entry (1984). The MBBS directory,
    MBBS state pages (`getNmcUgIndex` reads Deemed for a deemed college) and the FAQ ("It is neither: it is a
    deemed-to-be university college…") follow. **Re-run its dry run after any import that adds colleges or MCC rows.**
  - **Two decided by hand, from the owner's screenshots, each checked** (`HAND` in the script): MGM Medical College, Vashi is
    deemed (MCC allots it as deemed, and MGM Institute of Health Sciences' own 2025-26 document for it is issued as a
    Deemed to be University; NMC still names MUHS); MGIMS Sevagram is private (NMC; the Kasturba Health Society trust,
    government-aided). Institute of Child Health, Kolkata stays government on its MD/MS entry (NMC's register, code
    PG/WB/06/G/1 Government, and MCC say so; Google calls it trust-run) and private on its DNB entry (NBEMS). 19 DNB hospitals
    typed "other" became government where NBEMS types them public sector, government, railway, ESIC, municipal or AFMS — the
    counsellor tool (zyn-27) agrees on all; its comparison of every PG college found the 59 deemed colleges identical.
  - **MCC's 2026 DNB hospital names** (`scripts/sql/mcc_dnb_names_2026_11_28.mjs`, backup
    `…/mcc_dnb_names_2026_11_28.json`): ~550 DNB names in MCC's 2026 lists had no institute — Round 1 prints
    "<name>, <address>, <state>-<PIN>,<address again>". Matched by the same name + PIN as an earlier, already matched MCC name
    (history), or one of our entries at that PIN with the same name (letters only) or a distinctive shared word — never by a
    PIN alone (that paired Gleneagles with Wadia Children's) and never on "women"/"children" (Ankura ≠ Rainbow): 1,731
    allotment and 90 matrix rows; 69 `dnb` decisions in mcc_name_decisions.json. Left: 228 names / 559 allotments (1.1% of
    2026's) — DNB hospitals we held no entry for.
  - **…and created (owner: "Yes go AHEAD")** by `scripts/sql/new_dnb_hospitals_2026_11_28.mjs` (backup
    `…/new_dnb_hospitals_2026_11_28.json`, `--restore`): first 79 rows went to 14 hospitals we DID hold under a former name
    or with no PIN in MCC's text (`EXISTING`, each decided by hand: Narayana Hrudayalaya ex-Sparsh 1004, Manipal EM Bypass
    ex-Medica 319, Care/CIMS Ahmedabad 813, Arambagh SDH 1197, YCM Pimpri → PCMC PGI 59, GMC Jammu 57…); then **108 new
    PG institutes** (source_ids 99126–99233, ours), one per hospital, named NBEMS's way "<Name>, <City>, <State>-<PIN>"
    (the PIN MCC prints after the state; the six-digit numbers in brackets in the matrix are NBEMS codes, never a PIN; city
    from the places our own entries name, else the town MCC prints before the state), typed only where the name says so
    (Pvt Ltd/LLP → private 19, ESIC/district/sadar/civil/municipal/autonomous state medical college → government 20, else
    other 69). Every 2026 MCC row now has an institute. Pages: with no closing ranks, a college page takes its DNB-vs-MD/MS
    type from MCC's own courses there (`getCollegeMccCourses`, lib/pgSeatData.ts); the thin rule (lib/thinPages.ts) also
    covers an MCC-only DNB hospital with one course and ≤2 matrix rows (89 of the 108), and the sitemap lists a PG entry
    with MCC matrix rows unless thin (19 of the 108).
- **Districts split by a line break (fixed 2026-11-27):** 32 PG institutes held "Muzaffarna gar", "Visakhapatn am",
  "Bhubanesw ar"… and college pages printed them ("PG bond at Muzaffarnagar Medical College, Muzaffarna gar").
  `scripts/sql/district_split_words_2026_11_27.mjs` rejoined them (backup `D:/Admisson Hands/match_backups/district_split_words_before_2026_11_27.json`);
  re-run its dry run after any PG institute import.
- **Odisha's Round 2 (PGMCC provisional, 27 Nov 2026; loaded 2026-11-27, zyn-27):** 331 lines, Round 2's new seats only
  (264 fresh, 93 upgraded). The feed's codes are read as Round 1's adapter stored them: UR → GEN, SEBC → OBC, "-PwD" the
  flag, "-GC" (Green Card) and "-Ex-Serviceman" additional lists out of the figures. Counselling "DMET Odisha" as in
  Round 1. **Reload with the final list the same way** (key "Odisha PG", R2; drop the "provisional" note). Its 50 lines at
  four new colleges were kept by printed name until those colleges were created on 2026-11-28 (above); reloaded then.
- **Telangana's Round 2 is both lists since 2026-11-28 (zyn-27):** KNRUHS's Competent Authority Quota second phase (25 Nov)
  and its Management Quota second phase (final, 28 Nov) in one run — `"TEL Govt PG" --round R2 --also "TEL Mgmt PG"`,
  `--printed` naming both, the note counting the seats under court orders on each list (25 and 75): 654 lines, 49 colleges.
  KNRUHS re-issued the MQ list the same evening (revised, 28-11-2026; 191 lines): reloaded the same way, 664 lines, the note
  now 25 (CAQ) and 77 (revised MQ, 32 of them allotted in this phase) under court orders — the feed carries no court-order
  mark per line, so the counts come from zyn-27's reader (backup `r2_TEL_Govt_PG_before_2026_11_28_revised.json`).
  Arundathi Institute of Medical Sciences, Medchal (tool 9441, NMC TS/002/P/4, private) got its PG entry first
  (`scripts/sql/new_pg_colleges_2026_11_28c.mjs`, institute 5470) — its first PG seats are on the MQ list.
- **Himachal Pradesh's Round 2 (AMRU provisional allocation, 28 Nov 2026; loaded 2026-11-28, zyn-27):** 107 lines, 7 colleges,
  key "HP PG" R2, counselling "Atal Medical and Research University (AMRU), Himachal Pradesh" as in Round 1; the codes are
  Round 1's own (GEN, GEN-Govt-Doctor…), 61 in-service lines flagged. AMRU's **final** allocation (28 Nov; zyn-27 checked it
  line by line: every figure as the provisional list) replaced it the same evening, no note (backup
  `r2_HP_PG_before_2026_11_28_final.json`).
- **Bihar's Round 2 (BCECEB PGMAC-2026 Round-2 seat allotment result, 28 Nov 2026; loaded 2026-11-28, zyn-27):** 218 lines,
  25 colleges, key "Bihar PG" R2, counselling as Round 1's. The Board's schedule (Adv. 2026/05) calls it the provisional
  seat allotment result; the figures are this round's fresh and upgraded seats (retained seats out — the Board's own
  opening/closing rank file includes them, so 31 lines differ from it). New `normCategory` case "Bihar", as Round 1's
  adapter stored: UR/GEN → GEN, EBC-GEN → EBC, BC-GEN → BC, "-Female"/"-FEM" → the base + "Female seat", RCG its own list,
  DQ the PwD flag. G.G.S. Sadar Hospital Patna's one D.C.H. seat is not placed (not in the tool). Admission 30 Nov – 1 Dec.
  **On hold since 29 Nov 2026**: BCECEB's home page says the Round 2 result and the document verification / admission are
  "kept on hold" and the result's link is gone (checked on the Board's site). The figures stay, with the hold as the note
  (MP's Round 1 precedent); since that day a state round whose note says "on hold" prints it in an amber box right under
  the hero, before any figure. **When the Board re-posts Round 2, reload it (zyn-27 sends it) and drop the hold note.**
  Backup `r2_Bihar_PG_before_2026_11_29_hold.json`.
- **UP and Rajasthan Round 2, 27 more seats placed (2026-11-29, zyn-27):** UP's "AUTONOMOUS MEDICAL COLLEGE, BULANDSAHAR" is
  Kalyan Singh GMC, Bulandshahr (NMC's only medical college in that district; its MCC MD/MS courses are the nine the list
  prints): 12 seats, 870 → 882 lines. Rajasthan: JIET and Vyas, Jodhpur print their State seats as "(Government)" — they are
  "Rajasthan Private Seats - Govt Quota" (the Board's R2 private matrix of 14.11): 15 seats, 379 → 388 lines (2 in-service
  only), 0 unplaced. Reloaded from the feed the same way; backups `r2_UP_PG_before_2026_11_29.json`,
  `r2_RJSTHN_PG_before_2026_11_29.json`.
- **Uttarakhand's Round 2 (HNBUMU provisional broad sheet, 27 Nov 2026; loaded 2026-11-27, zyn-27):** 108 lines, 7 colleges,
  key "UK PG" R2. The sheet is cumulative; the figures are this round's fresh and upgraded seats only. The feed's codes
  differ from Round 1's: `normCategory` reads UR-MNG as GEN, UR-NRI as GEN + "NRI merit list", "-Female" as the base
  category on the women's list (out of the open figures, as Round 1's "(WOMEN)"), -PwD/-DPW the flag, -FF its own list.
  Objections closed 28 Nov, 11 AM; HNBUMU's **revised** provisional sheet (28 Nov, after the objections: 165 seats, 4 more
  fresh All India) was reloaded the same day under the feed's own title (109 lines; backup
  `r2_UK_PG_before_2026_11_28_revised.json`). Still provisional: **reload with the final list** and drop "may change".
- **Madhya Pradesh and Puducherry Round 2 (loaded 2027-01-02):** MP 660 lines, 26 colleges, from DME MP's opening/closing list of
  10 Dec (key "MP PG"); Puducherry 140 lines, 4 colleges, CENTAC's provisional list of 5 Dec (key "PNDCHRY PG"). Both had been in
  the feed for weeks: after each round compare the feed's keys with `SELECT DISTINCT state_id, round FROM state_round_cuts`. Too
  few colleges for a figure, left out: Telangana R3 (14 in-service lines), Tripura, NEIGRIHMS, Arunachal, Sikkim. MP's Round 1 note
  no longer says "on hold": DME MP resumed admissions on 26 Nov (`scripts/sql/mp_round1_note_2027_01_02.sql`).
- **Notices from our own feed (2027-01-02):** `mergeNotices` adds the MD/MS round notices of `alert_feed_seen` to Zyn's. One file
  (`linkKey`), or one title in one round within three days (`titleKey`), is one notice, and Zyn's copy stays because it carries
  the summary. Off the pages: NEET MDS, AYUSH, NEET SS, the lists of refunded
  fees (a board puts up last year's), and an undated notice that was already there when the board was first read (nobody knows
  its day). "Round 02" reads as 2; "forfeited … removed from the merit list" is not a merit list, "will be published later" not
  a result.

## State counselling rounds of the year in progress (2026-11-04) — never in the predictor

Owner's rule, 2026-11-04: *"Predictor mai 2026 round 1 ka data use mat karo bas feed karke rakho"*.

**Why they are kept out of `closing_ranks`.** `seat_options` keeps each seat's *latest* year. A 2026 Round 1
stored there would replace the seat's whole 2025 counselling (rounds 1–4) with that one round, and the predictor's
"Good chance" band would shrink to the round 1 close.

So a state's rounds for the running year live in their own tables (migrations 0047 and 0048, raw SQL, not in
`schema.ts`):

- `state_round_cuts`: one closing line per college × course × quota × category, with the AIR and the state
  rank, and `note` / `note_url` for the board's own word on the round.
- `state_round_allotments`: the allotments behind those lines (state rank, AIR, NEET score where printed).
  No names, roll numbers or ids.

Nothing that reads `closing_ranks` sees these rows.

**Loaded:** NEET PG 2026 Round 1 for UP, Rajasthan, West Bengal, Chhattisgarh, Uttarakhand and Madhya Pradesh,
3,973 lines and 6,825 allotments. MP's Round 1 is on hold under a High Court interim order; its rows carry that
note and the page prints it. **2026-11-05 (owner's OK):** Gujarat (1,785 lines / 2,329 allotments; ACPPGMEC's
GQ/UQ/MQ/NQ/IQ onto 2025's labels, a management seat's own merit list counted as open) and Kerala (826 / 1,082; CEE
prints no seat type, so the allotted category code is the quota — SM state merit, community codes inside the state
quota, NR/NC/NM the NRI seats; "Govt Quota" or "Self Financing Seats" by the college's ownership). Goa's adapter is
written but holds one college, so it shows nothing (`getStateRound` returns null when no figure clears 3 colleges,
so the title never promises a round the page cannot show).
**A round must be in AIR (owner, 2026-11-05).** Punjab (BFUHS) and Odisha (DMET) print only state merit numbers.
Their AIR comes from the state's own merit list (state merit rank beside NEET AIR), as UP's did — pg-a7 filled it
into the round files from BFUHS's merit lists of 22–23 Oct (NRI list for NRI lines) and DMET's Final Common Merit
List of 30 Oct. Never show a state merit number as a cutoff on these pages. Loaded the same day: Punjab (365 lines /
585 allotments; Ultrasonography training left out; Institutional Preference is part of the quota name, because at
the government colleges the general seats *are* IP seats; post-MBBS DNB/diploma seats in-service, 47 of 51 went to
PCMS doctors) and Odisha (324 / 374; "-MGT" marks management seats; the in-service list's own numbering stays out).
J&K (owner's OK, 2026-11-05): 206 closing lines from BOPEE's Round 1 selection list, no allotments file; OM and MQ open, J&K's own reservations (RBA, ALC/IB, ST-I/II, STK, STL, HM) as printed, JKPM/CDP/SP sub-categories out of the figures.
Tamil Nadu (owner's OK, 2026-11-05): 1,558 closing lines / 1,889 allotments, 48 colleges. **TN prints the candidate's
community, never the seat's category**, so pg-a7 derived each Government Quota seat's pool (Open / Service) and category
(OC, BC, BCM, MBC&DNC, SC, SCA, ST) from the 31-10 vacancy matrix (merit order, an OC seat first, else the candidate's own
community — the only order that fit every course). The owner accepted that knowing it is derived, and the page says so
(the round's `note`). Open OC is stored as GEN and MBC&DNC as MBC; service seats keep 2025's codes and are in-service;
an unresolved row is "Not printed". BC, BCM ("BC (Muslim)") and SCA ("SC (Arunthathiyar)") are labelled in
`CATEGORY_LABEL` — TN's alone. Management, NRI, CMC and minority seat types map onto 2025's TN Mgmt PG quota labels.
Karnataka, Maharashtra and Bihar (owner's OK, 2026-11-08; pg-a7's files, line for line equal to zyn-c9's tool):
**Karnataka** KEA final list 07-11 (the 05-11 provisional one is not read): 2,479 lines / 3,268 allotments, 65/65 colleges.
KEA allots in AIR order and prints no state rank and no legend, so only the certain codes are read — GM (GEN), its own
groups 1/2A/2B/3A/3B (`KA-1`… "Category 2A"), ST; the H-suffix list, S1–S4 and PGM/PGMH stay as printed, out of every
figure. Seat letter G = "Karnataka Govt Quota - Open" (government and private colleges, one merit list), P = GMP / Open /
Minority, Q = Institutional, N = NRI. **Maharashtra** CET Cell's provisional selection list 05-11: 1,761 / 2,112, 54
colleges — short names only ("GMC MUMBAI" = Grant, "GSMC" = KEM, "PCMC PGM I" = YCM), all decided by hand (the matcher
took IGMC, MIMSR and UPMC for their cities' GMCs). I.Q. = Management, letter A = "Private University Seats - All India
Quota" (NKP Salve, Vikhe Patil), IS in-service, PH PwD; SEBC and VJ/NT groups labelled. The list's legend: "EMD:
EarMarking Donor, EMR: EarMarking Receiver" — EMD lines are OPEN seats and count in OPEN; EM<cat> (EMR) lines stay out.
**Bihar** BCECEB PGMAC Round 1, 06-11: 487 / 765; three hospitals not in our list (GGS Sadar Patna, Homi Bhabha
Muzaffarpur, Rajendra Nagar Eye) kept by name, 7 lines. Matcher had IGIMS, Nalanda MC and LNJP on Patna Medical College —
decided by hand. From the PGMAC-2026 prospectus: DQ = "Disabled Quota" (PwD, para 7(B)), RCG = "Reserved Category Girls
(RCG) 03%" (para 7(A)), female seats = one-third horizontal for Bihar women — all out of the figures; EBC labelled.
Private colleges' state seats are UR only → "Bihar Private Seats - Open Quota", as in 2025.

**Where the files come from.** The PG data session (pg-a7, with zyn-c9 for UP) extracts them from each board's
allotment PDF into `D:/Gulshan/PG/Website/extracted-data/official-states/<state>/`. The import:

```
npx tsx --env-file=.env.local scripts/import_state_round.ts <up|rajasthan|west-bengal|chhattisgarh|uttarakhand|madhya-pradesh> [--show] [--apply]
```

It is a dry run by default. It prints every college match and every course and category mapping. `--apply`
replaces that state's year × round in one transaction.

**Each state has its own adapter**, mapping the board's seat type onto 2025's quota label. One exception: MP's
INST and NON_INST seats are separate merit pools, so they stay separate quotas.

**Hand decisions** are in `scripts/data/state_round_decisions.json`, each with its reason under `_notes`. A key can
name the seat kind (`"<college>|dnb"`).

**Three matcher traps, all found on this data:**

1. **Initials.** "Raiganj Government" and "Rampurhat Government" both became "RG", which matched RG Kar, Kolkata.
   Only proper names become initials.
2. **Names that shrink to one word.** Once generic words are dropped, "DH Bhopal" and "Bhopal Memorial Hospital
   & Research Centre" both read "Bhopal". So a district, civil or general hospital never matches a medical
   college, institute or research centre.
3. **Twin entries.** A college's MD/MS entry and its PIN-code DNB twin compete with each other. So MD/MS seats
   match only among non-PIN entries, and DNB seats take the twin when one wins clearly.

Re-run `--show` after any matcher change and read every match.

**The read side** is `getStateRound(slug)` in `lib/stateRoundQueries.ts`, which the PG state page shows above
MCC's seats:

- Open-merit figures only. In-service, PwD and sub-category seats are left out (in-service candidates carry a
  bonus in Rajasthan and elsewhere).
- Three tables: by quota (tightest close and last admitted), by category in the main quota, and by branch.
- Each figure is shown only over 3+ colleges (`groupRank`).

The page title leads with "2026 Round 1 & 2025". Copy is the `page.pg_state.round` group in Admin → Content.
When a year's rounds are complete, move them into `closing_ranks` and empty these tables for that year.


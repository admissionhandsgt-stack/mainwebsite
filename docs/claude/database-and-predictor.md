# Database imports and the predictor — detail moved from CLAUDE.md (2026-12-18)

Covers: Imports (UG scrape, MCC UG 2026, state UG 2026, twins), seat_options, the predictor and its one tool, the short form, after-round-1 tab, quota/branch pages, NEET MDS data, Supabase history.
Moved word for word; the hard rules from here are also summarised in CLAUDE.md.

### UG (NEET-UG) — imported 2026-09-22

Source: the authenticated scrape at `D:/Gulshan/PG/Website/extracted-data/ug-live`.

```bash
node scripts/inspect_ug_source.mjs    # survey the list pages, writes nothing
node scripts/inspect_ug_details.mjs   # survey the 1,727 college pages, writes nothing
node scripts/import_ug_scrape.mjs --dry-run
node scripts/import_ug_scrape.mjs
node scripts/seed_ug_predictor_links.mjs   # menu entry + page_seo row
```

Loaded: 1,727 institutes · 43,999 closing ranks (2025 and 2026) · 18,093 seat options ·
3,457 fee rows · 8 courses (MBBS 33,855 rank rows, BDS 9,326, then BAMS/BHMS/B.Sc. Nursing/BVSc/BUMS/BSMS) ·
41 counsellings · 34 states.

**MCC's NEET UG 2026 results replace the scrape's 2026 MCC rows (applied 2026-11-09, owner's OK).** The five result PDFs
(Round 1–3, stray, special stray; raw files in `D:/Admisson Hands/ug_data/mcc_2026`, outside the repo). Pipeline:
`python -E -P scripts/ug/extract_ug_pdf.py <pdf> 2026 <round> <csv>` (R1/stray print SNo + Rank; the special stray adds a
roll number, which is skipped and never stored; R2/R3 repeat earlier rounds, and the last seven cells are this round's) →
`node --env-file=.env.local scripts/ug/match_ug_institutes.mjs <dir>` (616 MCC names: prefix, then a trigram score with
stream/place/marker guards, then `scripts/data/ug_mcc_decisions.json` — 119 by hand, renamed colleges and twins in its
`_notes`) → `node --env-file=.env.local scripts/ug/import_mcc_ug.mjs <dir> [--apply --backup <f>] | --restore <f>`.
Only "Allotted" / "Fresh Allotted" / "Upgraded" rows count (not "Retained"); nursing is out; MCC's counsellings map onto
2025's (AIQ 123, Open Seat 135, Deemed 137, ESI 126, DU 150, IP 154, AMU 146, CW 151, Jamia 147), R4 = stray,
R5 = special stray, as in 2025. AMU's self-finance and NRI seats, Jamia's Muslim quotas, JIPMER's Puducherry-domicile
seats and the foreign-country quota have no 2025 home and are skipped (~150 rows).
Result: 1,156 old rows → 9,635 (MBBS 8,521, BDS 1,114, 602 colleges), fees carried onto the new rows from the old
ones; R1 general AIQ against 2025 median ratio 1.05. Backup `D:/Admisson Hands/ug_data/backups/closing_ranks_ug_2026_mcc_before_2026_11_09.json`.
MCC's UG counselling was complete (special stray 6 Nov), so it is not a year in progress — the state counsellings' 2026
rows still are: R1/R2 of 19 state counsellings from the September scrape, 300 rows. **Moved out of closing_ranks into
`state_round_cuts` (level `ug`) on 2026-11-09 (owner's OK, the 2026-11-04 rule)** by `scripts/ug/move_ug_state_rounds.mjs
[--apply --backup <f>] | --restore <f>` (backup `D:/Admisson Hands/ug_data/backups/closing_ranks_ug_2026_state_before_2026_11_09.json`,
every row with its id). They had not hidden 2025: the scrape labels 2026's seats "State" where 2025's say "Government",
so they sat in `seat_options` as 249 extra seats read from round 1/2 alone. Nothing reads `state_round_cuts` at level `ug`.

**The states' own NEET UG 2026 counselling — imported 2026-11-14 (owner: "Karlo data import and sahi tarike se set
karlo"; the one import agreed with zyn on 11-11).** Source: zyn's `D:/Zyn/data/reference/state_ug_2026.json` (built
14-11: 34 states, 17,665 seat lines with each round's furthest rank, read from each authority's own lists; per-state
notes on every code in `D:/Zyn/data/normalized/state_ug_2026/<state>.json`). Pipeline:
`node --env-file=.env.local scripts/ug/match_state_ug_2026.mjs [--air-only] [--show]` (colleges, within the state;
North-East states nationwide) → `scripts/data/ug_state_2026_decisions.json` (all 820 AIR names decided — 337 by four
agents who also caught 30 wrong automatic matches; the matcher's "start" rule took "Dr. R. Ahmed Dental College" for
"Dental College, RIMS" and six UP colleges for IMS BHU, so every reviewed key is pinned as a decision) →
`node --env-file=.env.local scripts/ug/import_state_ug_2026.mjs [--show] [--apply --backup <f>] | --restore <f>`, with the
seat-label rules in `scripts/ug/state_ug_2026_labels.mjs` (per state, 2025's own quota/category where the seat type is
the same, else a code of its own — women's, hilly, earmarked, ESM-priority seats never share a code; only the same seat
printed two ways merges, e.g. Maharashtra's "OPEN (EMD)" into OPEN, CG's "Mgmt (Converted UR)" into Mgmt).
- **closing_ranks** (the predictor and bands) takes a line only when its rank_type is exactly "NEET AIR" (per line, never
  per state), its college is matched AND in the counselling's own state (North-East central-pool / nominated seats are
  colleges elsewhere — as the state's seats they would show to that college's home-state students), and its seat type
  maps. Rounds are R1, R2, … in the state's own order; closing_rank = ai_rank = the round's furthest AIR (fresh +
  upgraded), rank_basis 'All India Rank', the state's 2025 UG counselling. **Applied: 23,827 rows** (Karnataka, Telangana,
  Maharashtra, Rajasthan, UP, MP, Odisha, CG, WB, Haryana, Bihar, Puducherry, Punjab's AIR lines, Delhi GGSIPU, Assam,
  Tripura's govt colleges, Meghalaya's state quota); extracted_at stamped. UG 2026 now 33,462 rows at 982 colleges.
  **Gujarat added the same day** (zyn's rebuild, file sha256 0352…6956: every ACPUGMEC allotment ranked by the AIR its
  list prints, the state Merit No. kept by zyn as extra.merit_no): GQ → "Government" (also at GMERS and private colleges,
  as 2025 files them), LQ → "Local Quota (Municipal Corporation)" (NHL and SMIMER, a seat of its own), MQ → Management,
  NQ → NRI, a category ending PH → that category's PwD code; 44 college names decided by hand (the matcher's start rule
  put NHL, CU Shah, Bhagyoday and Kiran Surat on 4323 Medical College Baroda). +999 rows: 24,826 in all, UG 2026 34,461
  rows at 1,021 colleges. Kiran Medical College, Surat (6 lines) is in no UG list we hold; Vaidik Dental, Daman stays
  out (outside Gujarat). Backup `state_ug_2026_before_gujarat_2026_11_14.json`.
- **state_round_cuts** (level ug, 2026) holds the other 8,866 round rows (9,865 before Gujarat moved over) with the rank as what it is (closing_air, or
  closing_state_rank + a note naming the rank type): AP ("NEET RANK", not
  labelled AIR — keep it out unless confirmed), TN, Kerala, J&K, Uttarakhand, HP, Jharkhand, Punjab's state merit,
  Mizoram/Nagaland (score order), Manipur (prints the candidate's category, not the seat's), Arunachal and the central
  pool, Tripura's private colleges (state and all-India pools in one line), Maharashtra's converted "Against" / "Inter-se"
  / ORPHAN / MKB seats. The September scrape's 300 rows were replaced. Backup:
  `D:/Admisson Hands/ug_data/backups/state_ug_2026_before_2026_11_14.json`.
- Not ours yet (null decisions, 12): GMC Bagalkot (new 2026), GMC Ahilyanagar, ASPL CSMSS MC, D.Y. Patil Dental
  Lohegaon (our 3045 mixes the Pimpri deemed college with it), Shri Ram Janki Samastipur, Mamta Siwan, Kurma Sanskriti
  Jehanabad, K K Rajgir, Kalpnath Rai Mau, RSS Mathura, GMC Chapra. Twins the agents found to merge later: PGIDS Rohtak
  3210/3346, SMBT dental 3234/4262, MGPGIDS 3161/4300, SGT dental 3264/4085, Mewati 2961/4501, GMC Kolhapur 3382/4632,
  Bharatpur 4306/4490, Bijnor 4301/3879; NMC pairings to undo: BSP MC (MH/085) → 4266, ALVA'S (KA/073) → 4264;
  `ug_mcc_decisions.json` has "government medical college karauli": null but our 3674 ("Karuali") is it.
- Pending at source on 14-11 (re-import when zyn sends a newer stamp): AP Special Stray 2, Maharashtra SS3, Punjab
  special stray, Tripura extended special stray; MP's special stray has no list (admission by attendance).
- **Re-imported 2026-12-08 (owner's OK) from zyn's rebuild of the same day** (zyn-f3, after NEET Dost's category
  audit): special and women-only seats had sat on their category's plain line, so a plain seat read open to 7–11 lakh
  (SN Medical College Jodhpur, Government "OBC - GL" R1 11,51,994 — really 5,564; "ST - GL" R1 2,71,896 — 38,377).
  Now their own lines: Rajasthan EXS-I..V → "<cat> (WDP)", WPP1-3 → "<cat> (WPP)"; Bihar "<cat> (FEMALE SEAT)"; AP's
  NCC / CAP / SG / BSG / PMC and women's seats (AP never reaches closing_ranks: its rank type is "NEET RANK"). Our label
  rules already skip any suffixed code, so they went to state_round_cuts only: closing_ranks 24,826 → 24,803,
  state_round_cuts 8,866 → 10,267, no new quota or category. Backup
  `D:/Admisson Hands/ug_data/backups/state_ug_2026_before_special_seats_2026_12_08.json`. The same evening zyn-f3 fixed
  the one line left (SN Jodhpur Government URB R3 3,13,215: the official RUHS R3 list prints that row as a J&K-domicile
  candidate on a Rajasthan state-quota seat under HC Jodhpur S.B. CWP 24139/2026, no horizontal category — merge.py now
  counts it "unranked", R3 = 5,480); file sha256 55e4e0a8f5ec8abe… (`built` stayed 2026-12-08 — tell rebuilds apart by
  the hash), re-imported, backup `…/state_ug_2026_before_snj_fix_2026_12_08.json`. Check after any re-import: `scripts/tmp/chk_ug_jump_1208.mjs` lists every state government line
  whose one round is over 10× the seat's lowest (only that line and Haryana's own "EWS ESM FF P-IV" code on 8 Dec).
  If a page ever rolls the printed codes up into GEN/OBC/SC/ST/EWS: FF / EX / NC, region / medium / rural, NCC / CAP /
  sports, ex-servicemen and government-school seats are special seats, never a plain category seat (NEET Dost's
  `norm_cat` / `women_only` / `is_pwd` in c:\Users\91971\Neet Dost\data\pipeline\compile_ug.py).

**Parse the saved HTML, never the CSV or JSON the scraper also wrote.** Those were keyed from the
header row, but the body rows carry two extra cells of HTML-comment debris, so every column after the
first is shifted by one in them — `institute` holds the quota, `course` holds the institute, `fees`
holds the category. `scripts/lib/parseUgPages.mjs` strips comments first, which makes the cells line
up with the header exactly; it throws if any row does not match its own header rather than importing
shifted data.

**Hidden columns are commented out, not removed.** On the rank tables `State` and `Score 2026(R0)`
are commented out in the header *and* every body row, so the rank tables carry no state at all. The
state comes from the college's own detail page.

**Where each fact comes from:**

| Fact | Source | Why |
|---|---|---|
| Colleges, state, establishment year | `details/*.html` `<h1>` + `<h4>` | The only place these appear |
| 2025 closing ranks (42,546 rows) | `details/*.html` "Cutoff UG 2025" table | 18× more rows than the list pages |
| 2026 R1/R2 closing ranks (1,456) | `pages/closing-rank1__*` | The only place 2026 appears |
| Fee schedules | `details/*.html` "College Fee" tables | — |

The list pages' 2025 columns are deliberately ignored — the detail pages cover the same year far more
fully, and taking both would double-count.

**Rank basis is recorded honestly.** NEET-UG is one national exam, but state authorities publish their
own merit ranks, so `rank_basis` is `'State/Counselling rank'` for state counselling and
`'All India Rank'` otherwise, and `ai_rank` is only filled for the latter. A state rank of 5,000 and
an all-India rank of 5,000 are not the same seat.

**Fees have no quota.** The source shows several unlabelled "College Fee" blocks per college and never
says which quota each belongs to, so `fees.quota_id` is null for UG. Read them as a range per college;
do not attribute one to a seat.

**Two traps the import guards against, both found the hard way:**

1. `categories` is unique on `(code, scheme)`, and Postgres treats NULLs in a unique index as
   distinct — inserting with a null scheme adds a second `GEN` beside the existing one, and does it
   again on every re-run. The import reuses any row that already has the code.
2. `institutes.slug` is `varchar(180)` and nine college names slugify past it. Slugs are capped where
   they are built (collisions take a `-<sourceId>` suffix); *codes* are validated instead, because
   truncating a code could merge two distinct categories.

The import runs in one transaction, only ever deletes `level = 'ug'` rows, and fails at the end if the
PG counts moved.

### `seat_options` — the view the predictor reads

`closing_ranks` has one row per round, so answering "can I get this seat?" from it means aggregating on every
request. `seat_options` (migration `0002`, redefined by `0036`) collapses it to one row per seat: 230k rank rows → **58,204 seats**.

**Mock allotments are not rounds (0036).** The 2024 Karnataka PG data carries KEA's mock allotments as
`R0`, `R0.1`, `R0.2` (8,060 rows, before round 1, nobody admitted). They stay in `closing_ranks`; the view
excludes them and "after round 1" means `AFTER_R1` in `roundQueries.ts` (a numeric label above 1, or UG's
`MOPUP`/`MOPUP2`/`STRAY`/`FINAL`) — never `round_label <> 'R1'`, which counted the mocks as later rounds.
Rebuild it after every import:

```sql
REFRESH MATERIALIZED VIEW CONCURRENTLY seat_options;
```

**The subtlety that migration 0002 exists for:** the last round's closing rank is *not* the widest the cut
reached. In mop-up and stray rounds, seats freed by upgrades go to much better ranks, so the final round can
close far tighter than round 2 — e.g. Bangalore Medical College, MD Anatomy, general, 2025 went
`R1 39,431 → R2 74,529 → R3 8,550`. Reading R3 as "where the cut ended" understated that seat by 66,000 ranks.
It affects 7.4% of seats and always hides options from the candidate, so the band boundary is
`MAX(closing_rank)` within the year, never the last round's value.

### Predictor

- Bands live in `src/lib/predictor.ts` — **one place**, not split between SQL and TS.
  `safe` (inside round 1's cut) › `likely` (inside the year's widest cut) › `possible` (inside the widest ever)
  › `stretch` (no precedent). Historical, not a forecast — the UI says so, and so should any copy about it.
- API `GET /api/predict?rank=&level=&category=&states=&ownership=&maxFee=`. Results sort by band, then by
  **tightest closing rank first** — of the seats you are safe for, the best ones lead. Sorting by comfort
  would surface the weakest seat first, which is the opposite of what a counsellor does.
- UI: **one tool at `/neet-college-predictor`** (see "One tool" below), which takes every stream's
  facets and a `StreamSpec[]`. The two old per-level routes are 308 redirects.
- **The general category is `GEN` in PG data and `UR` in UG data.** `PredictorClient` picks its default
  from the categories the level actually publishes; hardcoding `GEN` made the UG predictor open on a
  category it has almost no rows for.
- **A category is the seats that category can take, not one code (2026-10-27) — `lib/categoryScope.ts`
  (import-free lists) + `lib/categoryScopeSql.ts` (`categoryScope()`), used by `/api/predict`, `/api/rounds`
  and `/api/college-bands`.** Exact matching had hidden every state that spells its open category its own way
  (GM, GQ-OP, SM, "OC Open"/OC, OM, MBBS OPEN, OPEN-GEN — MBBS UR at rank 25,000 showed no college in
  Telangana, Karnataka, Maharashtra, TN, Gujarat, AP or Kerala), every open seat from a reserved candidate,
  and — because the route upper-cased the code — every mixed-case code ("GEN-PwD" returned 0). Now: own code ∪
  each counselling's open code (`OPEN_CODES`, per level) ∪ paid category codes (`PAID_CODES`: MGT, MNG, MQ-MQ,
  MQ1-3, S1A/S1B, CAT B…), compared by `categoryKey` (upper-cased, spaces and hyphens dropped, so "UR PwD" =
  "UR - PwD"); in-service/sponsored, minority and NRI quotas only for a category (or seat type) that names
  them. Left out on purpose: female, rural and regional lists (OPEN-FEM, GMR, GMH, UR-GL) and institutional-
  preference / in-service open lists (UQ-OP, IQ-OP, GEN-IP, IP-GEN). The picker folds the open, paid and NRI
  codes into GEN/UR and the seat types, one entry per spelling, national categories first. `GENERAL_CODES`
  (college-page bands) is built from the same lists — TN's OC, Odisha's OP, Punjab's GQ-GEN gave ~120 MBBS
  colleges their first general band.
- **Domicile (same day, `homeStateScope()`, the `home` param, verified accounts and staff only):** the
  predictor sends the domicile (and for MD/MS the MBBS state) and a state's own quota shows only in a home
  state. Open to everybody: the national counsellings, every quota label the PG source files under "Open
  States (Private Institute seats available for all candidates)" (matched by label at both levels), a quota
  or category that says all India / non-domicile / other state / outside / North East, and management /
  B-category / institutional-quota seats unless the label says Local, LOC or "Govt Seats". DU, IP, BHU, AMU
  and Jamia quotas go with their state. **When in doubt a seat stays** — a wrongly hidden seat is an option
  nobody hears of. Review every class before changing a pattern: `npx tsx --env-file=.env.local
  scripts/tmp/domicile_review.ts pg|ug`. The service rule takes AP/Telangana "- Service" quotas but not
  Chhattisgarh's "MBBS or Inservice" (its main state quota); minority includes "Min"/"MIN", JM and MM.
- Drizzle expands a JS array in a `sql` template into `$1, $2, …`, so `= ANY(${arr})` is invalid.
  Use `IN (${sql.join(arr.map((v) => sql`${v}`), sql`, `)})`.
- `PageHero` is a client component: pass `eyebrowIcon` as a **name** (`"target"`), never a Lucide component —
  functions cannot cross the server/client boundary.

### One tool — `/neet-college-predictor` (2026-09-23)

MBBS, BDS and MD/MS each had a predictor and "after round 1" had two more pages: **five URLs for one
question about one rank**, splitting the search traffic for the phrase candidates actually type, and
making somebody retype their rank to ask the obvious follow-up.

Now the course is a filter and the round movement is a tab.

- `src/lib/predictorFacets.ts` defines `STREAMS` (`mbbs` | `bds` | `pg`). A stream is a `level` plus,
  for the undergraduate ones, a single course. Facets are loaded and cached **per stream**, because
  the categories genuinely differ — UG publishes `UR`, PG publishes `GEN` — and offering a category
  the chosen course has no seats for is how the UG predictor used to open on an empty result.
- **Branch only exists for PG** (`hasBranches`). State and college type always.
- **BDS was in the data all along** — 3,244 seats, 326 colleges — and no page had ever offered it.
- `/api/predict?stream=` is what the tool sends; `level=` is still accepted so old links work.
  A single-course stream adds `AND c.name ILIKE ${course}`.
- `/api/rounds` is fetched **alongside** `/api/predict` on the same search, so the "what changed after
  round 1" tab is instant rather than a second wait. Gated the same way: totals free, rows behind
  the sign-in.
- All five old routes 308 to it with `?course=` set (`next.config.mjs`), and
  `scripts/merge_predictor_nav.mjs` repointed `nav_items`, the footer and `page_seo`. The tool is a
  **top-level header item** now; it used to be a third-level child of two different dropdowns.

### Pages built on the quota and branch data (2026-09-25)

Three page families, all from `seat_options` so they cannot disagree with the predictor:

| Route | What it answers | Query layer |
|---|---|---|
| `/md-ms-india/branches` + `/[slug]` | "MD Radiology cutoff", per branch. 101 pages | `src/lib/branchQueries.ts` |
| `/nri-quota/fees` | "NRI quota fees" — 2,102 PG seats, ₹3.58L–₹2.84Cr | `src/lib/quotaQueries.ts` |
| `/management-quota` | "management quota fees" — 4,865 PG seats | same |

- Branch pages take `?category=` and default to `GEN`; the category is **chosen, never averaged**.
- The quota families are drawn **conservatively**: a seat counts only when its label says so
  (`%NRI%`, `%management%`, exactly `MNG`). That excludes "Karnataka Private Seats - GMP Quota",
  which is a government-merit seat inside a private college. NRI wins ties.
- **The UG overview carries a rank and no fee** (the counselling results print none). The MBBS fees beside it are the official
  2026-27 ones, by state (`MbbsSeatFees`, since 2026-12-30 — `mcc-nmc-data.md`, "MBBS fees by kind of seat"). BDS has none: the
  listing's rows name no quota, and a guessed NRI fee is the most expensive kind of guess to get wrong.
- `seat_options` column is `latest_year`, not `year`. Cost a deploy.

### The rank lens on the college directories

An A-to-Z list of colleges is something every competitor has. `src/components/colleges/RankLens.tsx`
puts a rank box over it: every card gets a band, the list sorts safe-first, and the band chips filter it.

`GET /api/college-bands` **returns the band and nothing else** — no closing ranks. Four buckets per
college cannot be turned back into the cutoff table, which is why it can sit outside the gate while
still being the hook that sends people to the predictor. The bands are fetched client-side so the
directory page stays cached, and the rank is written to the URL with `replaceState` rather than a
router push, because the page does not read the param.

### PG pages built on this data

| Route | What it is |
|---|---|
| `/neet-college-predictor` | **The tool.** MBBS / BDS / MD-MS by rank, plus the after-round-1 tab |
| `/mbbs-india/colleges/[slug]` | Per-college page for all 1,727; top 200 pre-rendered, rest ISR at 24h |
| `/md-ms-india/colleges` | All 2,168, filters in the URL |
| `/md-ms-india/colleges/[slug]` | **Per-college SEO page** — cutoffs, movement, fees, JSON-LD. Top 120 pre-rendered, rest ISR at 24h |
| `/md-ms-india/branches` + `/[slug]` | Per-branch cutoffs, 101 pages. Top 24 pre-rendered |
| `/nri-quota/fees`, `/management-quota` | What those seats cost and what rank they stay open to |

Queries live in `src/lib/collegeQueries.ts` (colleges, seat view) and `src/lib/cutoffQueries.ts` (row-level
cutoffs, net cost). **All filters go through the URL**, never component state, so a filtered view is
shareable, indexable, and the back button works.

### After Round 1 — now a tab, not a page

Served by `/api/rounds` into the tool's second tab. Query layer: `src/lib/roundQueries.ts`.
It was two standalone pages with their own rank boxes, which asked people to retype the rank they
had just entered to ask the question that follows immediately from the answer.

A rank predictor answers a round-1 question and stops. The decision that costs people a year comes
next: you hold a seat and have to choose whether to float for something better or freeze what you
have. These pages answer it the only honest way the data allows — by showing what already happened.

Given a rank and a category, two lists:

- **Opened** — seats round 1 closed *above* the rank that a later round reached. Upgrades free
  seats, and a freed seat goes to whoever is next, which is why a later round can reach much further
  down. This is the case for floating, counted rather than promised.
- **Tightened** — seats within reach in round 1 whose later rounds closed at *better* ranks only.
  Counted across all ranks and categories (every later round below round 1's own close):
  `getTightenedTotal("pg")` counts it live — 2,686 PG seat-years on 2026-10-18, on the tab's own grouping.
  It was typed as 2,795, then 2,595 (which counted KEA's mock rounds as "later"); `/neet-pg-process` now
  prints the live count, so do not type it anywhere. Give one of those up and you could not take it back. No
  competitor shows this, because it needs clean round-by-round data.

**The aggregation trap:** `widest = MAX(closing_rank)` across all rounds can never be less than
round 1's own value, because the maximum includes it — so "tightened" matched nothing until the
later-round maximum was filtered to `round_label <> 'R1'`. Any comparison of round 1 against
"later" has to exclude round 1 from the later side.

Rank and category live in the URL, so a result is shareable and the page renders server-side with
real content. The aggregate groups 274k rows and takes seconds through the tunnel, so
`getRoundMoves` is wrapped in `unstable_cache` for an hour — it only changes when an import runs.

### Supabase migration — complete (2026-09-18)

`src/` contains **zero Supabase calls**. `scripts/migrate_supabase.mjs` copied 13 tables / 1,188 rows with
every count verified, and `scripts/pull_supabase_storage.mjs` pulled all 43 storage images into
`public/assets/images/uploads/` and repointed every URL column.

`src/lib/content.ts` is the read layer. Client components cannot query Postgres, so they go through
`/api/content/[resource]` (and `/api/content/media/[key]`), which exposes an allow-list, not arbitrary queries.

The last pieces moved on 2026-09-18: `POST /api/leads` (it was still **writing new leads into Supabase while
the admin read Postgres** — new enquiries were invisible), `whatsappService`, and the admin leads / media /
mbbs-states / pg-branches screens plus both college managers.

`src/integrations/supabase/` still exists but **nothing imports it**; the `@supabase/supabase-js` dependency is
only kept alive by a few one-off scripts in `scripts/`. The Supabase project can be deleted.

**The trap that bit here:** `mediaService` was rewritten to read from Postgres, which pulled the `postgres`
driver into `BackendImage` — a client component — and the build failed with `Can't resolve 'net'`. Server
reads belong in `lib/content.ts`; anything a browser imports must go through an API route.

## The predictor form, cut to one screen (owner's rule, 2026-10-20) — supersedes the next section

The owner's verdict on the four-step profile ("itna lamba karoge to sab bhag jayenge"): ask the score,
show the rank range, take the rank and the main details, nothing else. So:

- **Start form, MD/MS:** NEET PG score → `/api/score-rank` shows "Score 450 in NEET PG 2026 = rank
  28,677 – 29,130 · 454 candidates had this score" → the student types the exact rank inside that range
  ("Rank not handy? Use 28,904" fills the middle) → category. A rank outside the score's range is
  flagged, not refused. The score is saved with the profile (`neetScore`).
  Data: `score_ranks` (migration 0040, `scripts/import_score_ranks.ts`) — NBEMS's own published NEET-PG
  result PDFs for 2025 and 2026, one row per score with the ranks it holds (ties share a score),
  handed over by `pg-4f`. Only score and rank are stored. `lib/scoreRank.ts` reads the latest year.
- **Start form, MBBS/BDS: rank-first.** No complete official marks→AIR list exists (NTA publishes
  scorecards; MCC shows ranks without marks; state merit lists are official but partial). Never fill
  the gap with a coaching site's table. The state-merit-list route is an open decision for the owner.
- **After the code: one screen** (`ProfileWizard`): domicile state + fee a year (MBBS/BDS); plus branches
  and an optional MBBS state (PG). Gone: gender, PwD, city, attempt, college types, preferred states,
  "what the family can raise", seat types, bond, internship, in-service, guardian phone — a counsellor
  asks on the call. `essentialsDone` = domicile + budget (+ a branch for PG).
- **Sign-in rail:** the predictor's (`skipProfile`) shows two dots, number and code, and never offers a
  password — it can be set from /account. The four-dot rail had drawn lines after the first two only.
- **The counselling panel** (`CounsellingCTA`, 340px sidebar on a laptop) asks one optional field —
  attempt for UG, MBBS college for PG (it used to ask MBBS aspirants where they did MBBS) — and lays out
  by its own width: buttons `flex-[1_1_13rem]` + `whitespace-nowrap`, so they sit side by side only when
  each fits.

**Help text never goes in a placeholder.** On a phone a sentence is cut mid-word ("…who they are spea"),
and it vanishes when typing starts. `AuthFlow`'s `Field` has a `hint` shown under the input
(`aria-describedby={id}-hint`). Check any form with `node scripts/clip_check.mjs <base> 360 <paths…>`
(placeholders wider than their input, selects whose option does not fit, ellipsis/line-clamped text
that is actually cut) and `node scripts/layout_scan.mjs <base> <width> <paths…>` (short button labels
that wrap, uppercase labels that wrap, text under 11px, controls spilling out of their box). Both block
analytics. Two-line "buttons" in layout_scan are often cards by design (name + title, label + count).

## One college, two UG entries — merged (2026-11-09, owner: "sab DB wale kam ache se verify karke sahi kardo")

The UG scrape listed some colleges under one name on its list pages and another on its detail pages, so the 2025
state rounds sat on one institute and the AIQ (and, from 2026-11-09, MCC's 2026 results) on another: each page showed
half a college, the predictor named it twice, the sitemap listed both. `scripts/ug/merge_ug_twins.mjs` (dry run by
default; `--apply --backup`, `--restore`) moved 416 rank rows and 34 fee rows of 20 twins onto the entry NMC is paired
with, dropped exact duplicate fees, switched the twin off, and renamed two kept entries to their current names (MJN →
Coochbehar GMC; "Deben Mahato (Sadar) Hospital" → Purulia GMC). It refuses a pair with any rank row on both entries —
SVIMS Tirupati (4609 vs 3419) overlaps on all 15 with different ranks, so it is not a twin. The old URLs 308 to the
kept page (`src/lib/collegeMerges.ts`, read by the UG college page). MCC's names for the kept colleges are in
`scripts/data/ug_mcc_decisions.json`, so a re-import keeps them there. Backup:
`D:/Admisson Hands/ug_data/backups/ug_twins_before_2026_11_09.json`. **After a fresh UG scrape import, run it again**
(the import recreates rows on a twin by source id).

### NEET MDS (2026-10-08)

`mds_allotments` (migration 0028), from MCC's archive: MDS 2025 R1/R2/R3/Stray, 2026 R1/R2 — 5,072 allotments,
9 specialities, 68 institutes. `scripts/mds/extract_mds_pdf.py` (rank is cell 2; the last block is the round's
allotment) and `build_mds_sql.py` (`PYTHONIOENCODING=utf-8`). Unlike SS it has quota and allotted category, so
ranges are per (quota, category). Pages: `/neet-mds-cutoff`, `/neet-mds/[slug]`. Raw files:
`D:/Admisson Hands/mds_data`.


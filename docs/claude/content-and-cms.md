# Content and the CMS — detail moved from CLAUDE.md (2026-12-18)

Covers: Admin-driven content: site_settings / content_blocks, the copy registry and seeding, light heroes, menus, honest counts, blank space, data-page heroes, sort & filter, the counsellor's playbook.
Moved word for word; the hard rules from here are also summarised in CLAUDE.md.

## Configurable content (what the admin can change without a deploy)

Two primitives cover the prose, so a new editable section is rows rather than a new admin screen:

- **`site_settings`** — one value per dotted key (`home.hero.headline`), with `value_type`
  (text | longtext | number | boolean | image | url) driving the input and `group_name` grouping the form.
  Only `value` is editable through the API; the key and type are seeded by script.
- **`content_blocks`** — repeatable items in a named `collection`, plus a `data` jsonb for anything the
  named columns do not cover.
- **`content_collections`** — registers the collections and declares which fields each one edits.
  A field named `data.outcome` renders an extra text input stored in the block's `data`.

Read side: `getSettings()` / `setting()` / `getBlocks()` in `src/lib/content.ts`.
Edit side: `/admin/content` (`SettingsEditor` + `BlocksEditor`).

**Every wired component keeps its original copy as a fallback**, so an empty collection renders the site
exactly as it shipped. Wired so far: Header and Footer (menus, tagline, social links, CTA label), Hero,
HowItWorks, ServicesList, WhyAdmissionHands, Testimonials, the homepage CtaBand,
PGFAQ (`faq_pg` — the block's `subtitle` is the tab it sits under) and NRIFAQ (`faq_nri`).
Each of those also takes its section heading, eyebrow and subheading from `site_settings`.

**How a page section gets its content.** Three shapes, in order of how much of the page they cover:

1. **One data file, many components** — the MBBS page. All ten sections read `mbbsData`, so
   `getMbbsContent()` in `src/lib/pageContent.ts` rebuilds that exact shape with the CMS layered over
   it, and each component takes `data` with the static import as its default. One resolver, one prop.
2. **An array per component** — the MD/MS and NRI pages. `src/lib/pgContent.ts` and `nriContent.ts`
   turn a collection into the shape that section already expects, and the component merges it
   **positionally over its shipped array**: the CMS supplies words, the shipped item supplies
   gradients, icons and colour classes. So a copy change is content and a design change is code.
3. **Loose settings** — headings, eyebrows, button labels. `{ ...DEFAULTS, ...pick(copy) }`.

**Nested lists** (a step's bullets, a quota's facts) are stored as one item per line in the block's
`data`, which the admin renders as a textarea. `lines()` and `pairs()` in `pgContent.ts` parse them.
A nested list editor was not worth building for four bullet points.

**Admin-driven since 2026-10-18:** `/services` (copy group "Page: Services", the team's own figures in
"Page: Services — the team's own figures", cards in `services_page`, live counts — `lib/servicesContent.ts`),
`/neet-ug-process` ("Page: NEET UG process" + `ug_process_steps`) and `/neet-pg-process` ("Page: NEET PG
process" + `pg_process_rounds`, `pg_process_mistakes` and `pg_schedule`, so MCC's revised dates go live without
a deploy). Each keeps an import-free shipped fallback (`servicesDefaults.ts`, `ugProcessSteps.ts`,
`pgProcessDefaults.ts`, `neetPgSchedule.ts`) and a `scripts/seed_*.mjs` that fills an empty collection.
The NRI page's eligibility (four groups, once tabs) is admin-driven too since 2026-10-21: "Page: NRI quota —
eligibility" in Text & numbers, lists one item per line.

**Free check vs Expert Counselling (owner, 2026-11-05: "service package ka defined fees nhi dena hai — Get Expert
Counselling … features highlight").** `components/lead/ExpertCompare.tsx` (Admin → Content "Free check vs Expert
Counselling", lists one item per line) sits right after the predictor tool and first on `/services`: the free rank check
beside Expert Counselling's features, "Get Expert Counselling" on WhatsApp and a call. **No package or fee on the site** —
the note says the counsellor tells the fee before anything starts — and **no promise of a seat**. **Said positively since
2026-12-02 (owner: "hatao ye sab negative chije"):** sales blocks no longer print "No one can promise a seat: counselling
allots it" (Expert Counselling's note, the counselling-page note, the city lead band, the low-score plans and notes, the
cut off reduction and qualifying pages, and the Round 3 ads page — Google Ads needs no such disclaimer, only no false claim)
— they say what the plan gives instead, and still promise nothing. Kept on purpose: TrustShield's fraud signs, "how to choose a counsellor"
(a counsellor who says so is a good sign) and /how-we-check-data's "what we never publish". The free side never includes the preference order or the round-by-round call; those are the paid
service. Service and Know Us steps read: free rank check & call → Expert Counselling → round by round → joining your
college. Words that are gone and stay gone: "cutoff predictions", "Seat Secured", "zero last-mile", a free call of a stated
length that differs between pages.

**"Direct Fee Negotiation with Colleges" (owner's request, 2026-10-20)** is the eleventh `services_page` card
(`scripts/sql/services_fee_negotiation_2026_10_20.sql`, icon `handshake`) and a hero point. It is worded as
what the team does with college offices — instalments, a lump-sum or early-payment discount *where the
college offers one*, hostel and deposit terms, all in writing — and says the seat itself comes only through
counselling. Keep it that way: an agent promising a seat or a discount the college does not give is the
fraud the site warns families about (`TrustShield`). An odd last card spans the full row on desktop.

**The refund promise, and the {students} figure made checkable (owner, 2026-11-27: "counselling service charges are 100%
refundable if admission not alloted karke dawa dena hai … hum log refund kar dete hai … aise cases uthate hi nhi hai";
"2100 students … bina student details die trustable bana sakte hai").** ChatGPT, asked for the best NEET PG counsellor,
had told a family to verify our 2,100+ before paying and to ask for a written package. Now: **"100% refund of our
counselling charges if no seat is allotted"** — `components/counsel/RefundPromise.tsx`, words in Admin → Content → "Site:
refund promise and our students". `strip` inside Expert Counselling's card (`ExpertCompare`; `promise={false}` on
/services), the homepage's trust band and the ads page's form; `full` on /know-us and /services: the promise beside
"{students} students in {years} years — and why their names are not here" (families trusted us with Aadhaar, scorecards
and fees, so no student is ever named, ranked or placed) and four things a family can check (the refund terms, named
counsellors with direct numbers, the office, figures traced to MCC/NMC/NBEMS). **The Payment & Refund Policy says the
same** (`legal_documents` slug `payment`, `/terms#payment`, fallback in `lib/legalFallback.ts`; the old "non-refundable
registration fee … strictly non-refundable" is gone; backup `D:/Admisson Hands/content_backups/legal_payment_before_2026_11_27.json`):
refunded in full if no seat is allotted in the counsellings we handle, once their last round is over; not if a seat is
allotted and the student declines it; fees paid to MCC, a state or a college follow their own rules. Change the promise
and the policy together, never one alone. **Still no package or fee list on the site** (owner: "written package nhi dena
hai") — the fee FAQ says the counsellor tells the fee before anything starts (no "in writing"). Also in llms.txt
(`site.llms.trust`) and the /counselling and ads-page FAQs. Never claim refunds "never" happen — "rarely needed".

## Light pages, grouped menus, honest counts (owner, 2026-10-21) — read before touching a hero, a menu or a count

"Dark dark hero… light theme mai light background with relevant images… MD/MS ki drop down kitni badi
hogyi hai… kya 2168 colleges hai?… third party tool… bharosa girata hai." What changed, and the rules:

- **No dark heroes, anywhere.** `DataHero`, `PageHero`, `PGHero`, `NRIHero`, both college templates and the
  hand-built heroes (services, know-us, team, contact, NEET UG process, MBBS colleges, deemed) are light:
  a `primary-soft → background` wash with a faint grid, words left, the photograph **framed** on the right
  (rounded, bordered, credit on a `PhotoCredit tone="chip"`), and on data pages the `HeroBars`/`HeroFacts` card
  laid over the photo's foot. Accent words are solid `text-primary-strong`, never gradient text; the eyebrow is
  an icon box + uppercase line, not a pill; the primary button is `bg-primary-strong text-primary-foreground`.
  Tokens only, so dark mode still works. `PageHero tone="dark"` now means "photo framed beside the words".
- **Photos:** generic scenes only (a lab, a ward, an OT, a counselling session, doctors) or a credited photo of
  the very college a page is about. `scripts/seed_page_copy.mjs` `HERO_PHOTOS` fills the empty page keys from
  the media rows and the specialty photos in `uploads/branches-*.avif`, never replacing an admin's choice.
  Removed: the NRI hero's AI "D.Y. PATIL UNIVERSITY" fallback, and the government/private campuses that rotated
  under "Deemed universities" (only `deemed_campus_1` now). BDS, MDS and AYUSH have no suitable photo yet.
  **New hero scenes, 2026-11-20 (owner: "real doctors type images … young PG age … nice clean modern infra"):** ten
  scenes — residents in a lounge, a corridor, a night shift, a library, an MBBS lab, a ward round, an operating theatre,
  pathology, radiology, an admission-office counter — made with the owner's own Gemini subscription in his Chrome, each
  looked at full size, saved as WebP (1024×572; Gemini's full-size download refused, so the "Copy image" copy is what we
  hold) under upload-style names `hero-<scene>-<13-digit ms>-<8 hex>.webp`. `scripts/sql/hero_photos_2026_11_20.mjs`
  (applied; backup `D:/Admisson Hands/content_backups/hero_photos_before_2026_11_20.json`, `--restore`) points the 22
  uncredited `page.*.hero` rows at them; a state's credited campus photo and the legacy cut-out keys are untouched.
  Generated scenes carry no subject, credit or licence (PageHero draws a chip for a licence alone) and their alt text
  describes the scene only. Gemini's small sparkle mark in the corner was left as it is — never edit it out. Originals:
  `D:/Admisson Hands/hero_images_2026_11`. Still the older pictures: the 26 `uploads/branches-*.avif` specialty photos,
  the services carousel, `homepage_hero_doctors` / `pg_hero_doctors`. A Playwright `fullPage` screenshot draws these
  images grey (and drops the logo); check heroes with a plain viewport shot (`scripts/tmp/hero_shot.mjs`).
- **A menu link can follow the live round** (2027-01-02): a url of `{round_page}` and the words `{round}` / `{year}` in its label are
  filled by `lib/roundNav.ts` with the NEET PG round whose result is next or newest (rows 121, 122).
- **Menus are grouped in Admin → Navigation.** A header item whose children have children is a mega menu:
  each child (url `#`) is a titled column, its links carry `nav_items.description` (migration 0042). MD/MS =
  Colleges & seats · Cutoff & results · Counselling guide · Fees, stipend & bond (since 2026-11-20, owner: "page mai aa
  bhi nhi rahe options … compact"; it was three columns of 7 / 13 / 5 that ran past a laptop screen —
  `scripts/sql/nav_md_ms_compact_2026_11_20.mjs`, `--restore` undoes it). The panel takes up to four columns, keeps each
  description to one short line (under ~40 characters — write new ones that short), is centred on the page against the
  header (not under its button, so a wide panel never runs off the right edge) and is capped at the screen's height;
  ~440px tall for 25 links. Check with `node scripts/tmp/menu_shot.mjs <base> <dir>`. Footer Explore: top-level `#` rows are the
  columns (MBBS, MD/MS, PG fees & stipend, Courses & tools, Company); footer_quick is the **bottom line**
  (Privacy, Terms, Data & DPDP), no longer phone pills. Rows: `scripts/sql/nav_megamenu_2026_10_21.sql` —
  applied only after the release that renders groups (an older header draws a `#` row as a dead link).
  The header has 18px spare at 1280–1535 with the search button; measure before adding anything.
- **Site search** (`components/SiteSearch.tsx`, `/api/search`): pages from the menus, colleges by name (every
  word must match), branches, states. `ALIASES` widens what people type to what the names say ("radiology" →
  Radio Diagnosis, "skin" → Dermatology, "aiims" → All India Institute…, Bangalore ↔ Bengaluru); a word of ≤3
  letters matches only whole words ("md" ≠ Hamdard). Each result says what it is — MD/MS college or DNB
  hospital; MBBS, BDS, AYUSH, nursing or veterinary for UG listings. "/" or Ctrl+K opens it; focus is trapped
  and returned (`useFocusTrap`, also on the phone drawer). Menus open instantly and fade out in 150ms.
- **Counts: never a total of our PG list as "colleges".** It has one row per MD/MS college and one per DNB
  hospital (1,536 of 2,168 are DNB-only; a hospital with both is two rows). Use NMC for colleges
  (`md_ms_only_colleges` 634, `mbbs_colleges` 834, `nmc_colleges` 906, `md_ms_only_seats`), MCC for DNB
  (`dnb_hospitals`, `aiq_colleges`, `mcc_seats`) — all tokens in `lib/liveFigures.ts`, matrix by matrix. Where a
  page counts our own list, split it: `getPgStates()` / `getPgStatePage()` return `mdms` and `dnb`. A seat
  option is never called a seat. `getDataStats().states` folds the three places spelt two ways (it said 38).
- **Search descriptions in `page_seo` win over the page's own** — a typed count there freezes it. The
  /md-ms-india row ("2,168 colleges") was blanked (`scripts/sql/seo_md_ms_live_2026_10_21.sql`) so the page's
  live description applies; check `page_seo` too whenever a count is corrected.
- **Compact pages (same day, second pass — "kafi lamba bada homepage hogya hai"):** the homepage was 10,683px on a
  laptop and 19,586px on a phone. Now 8 sections in Admin → Content → Page layout (hero, services, how it works,
  enquiry, counsellor card, testimonials, trust, Telegram); hidden, not deleted: data_insights (typed "45% : 55%"),
  top_institutes (colleges as initials), cta_band, why_us, videos. `CounsellorEdge compact` and `TrustShield
  compact` on the homepage; the full versions stay on the predictor. The footer is four columns of ≤5 section
  pages (`scripts/sql/footer_compact_2026_10_21.sql` switched the rest off — they are in the header menus).
  MD/MS: `quota` and `colleges` hidden (the hero links to the directory), the journey accordion starts closed;
  MBBS: the second why-us hidden; NRI: the process is a light grid (2,904 → 875px). Before adding a section to
  any page, ask what it says that the page does not already say.
- **Merged, nothing hidden (third pass — "koi regression na aaye, koi bhi information hide na ho"):** compact by
  merging, never by hiding. No tabs, no "Learn more" toggles, no line-clamps on information; a section switched
  off must have its words somewhere visible. MBBS: `CounsellingAndSeats` (the four categories with every goal
  strategy printed, beside the seat matrix — 625 + 632 → 1,015px) and `CollegeSelectionGuide` carrying the why-us
  points under its phases. MD/MS: `PGOverviewQuotas` — the six cards, the quota cards (`pg_quotas`, back on) and
  the AIQ-vs-state parameter table (`pg_cutoff_quotas`) — 691 + 814 → 1,277px with more in it. NRI: four
  eligibility cards side by side (1,339px showing one group → 928 showing all four), fees in three rows
  (1,659 → 1,089). Each merged part still follows its own `page_sections` row; the section stands where the first
  part switched on stands (`scripts/sql/merged_sections_2026_10_21.sql` — after the release). Still off, on
  purpose: home `data_insights`, `top_institutes` (typed figures), `cta_band`, `videos` (on /videos), and PG
  `colleges` — its cards were `pg_colleges_content`'s typed seat counts ("100", "110") and one-line blurbs.
  `pageCopy` keeps line breaks now (it used to collapse "item ⏎ item", a space before the line break, into one item).
  Check any such change line by line: capture every line of `<main>` with tabs, toggles and `<details>` opened,
  before (production) and after (local), and diff case-insensitively — innerText carries `text-transform`.
- **Blank space (2026-10-22, owner: "blank space reduce karna hai… compact yet impactful").** Measure, don't
  eyeball: in every row of side-by-side columns, the empty area under the shorter column (`blank_scan` in that
  session's scratchpad; the DataHero words-vs-photo gap was 120–420px on ~20 templates). The rules it left:
  `DataHero` takes `insights` (compact 2×2 cards under the words — four across when the hero also has stat tiles —
  after the photo on a phone) and `aside` (one short block: the PG state pages' counselling authority); **a figure
  is a stat tile or an insight card, never both** (the bond hero said four things twice); `HeroBars`/`HeroFacts`
  rows are tight; a short card is centred against long words. Uneven blocks go in CSS columns
  (`lg:columns-2 [&>div]:break-inside-avoid`), not a grid row as tall as its longer half — the round pages' four
  tables, the private-fee states, the quota pages' 50-odd deemed universities (they sat beside a 15-row branch
  table and left ~1,700px empty). Check a list's phone height too: a second line per row cost +1,100px there.
- **`position: sticky` works since 2026-10-22.** html and body were `overflow-x: hidden`, which makes them scroll
  containers, so nothing on the site ever stuck (legal contents, the MBBS colleges and predictor side panels,
  the deemed filter bar). They are `overflow-x: clip` where supported (layout.css + the body class), which clips the
  same without the scroll container — verified no sideways scroll on 12 pages at 360–2560px. A sticky element
  clears the fixed header with `top-[calc(var(--site-top,112px)_+_1rem)]` (`--site-top` is set on `<main>` by
  SiteShell: 112px with the alerts bar, 72px without), needs `self-start` in a grid, and room in its parent to move.
- **The team's own figures** (students guided, years) are one setting, "Site: the team's own figures"
  (`page.services.figures.*`): `useTeamFigures()` / `<TeamFigure k="years" />` in client and server trees,
  `pageCopy` in server code. Never type "15+" or "2100+" again.

## Data pages: the hero, the copy registry, the photos (2026-10-18)

Every data page (stipend, PG/UG states, branches, NEET UG/PG/SS/MDS cutoffs, BDS, AYUSH, deemed and
private PG fees, NRI and management quota, NRI colleges, open data, the stipend report) opens with
**`components/hero/DataHero.tsx`**: words left, a photo or a composed graphic right (topic mark, the
`PulseLine` ECG, glows, grid), glass stat tiles, a predictor CTA and a Telegram link. The right-hand panel
is `HeroBars` (ranked bars) or `HeroFacts` (a fact grid), built from the page's own data. Below the hero,
`ui/SectionHead` (gradient icon + eyebrow + H2), `ui/InsightCards` and `table.dt` give the body one look.

- **`.glass-hero` is the hero glass, `.glass-dark` is not.** `.glass-dark` (base.css) is a solid slate card
  the NRI timeline, FAQ and CTA sit on light sections with. A hero version once took that name, overrode
  it, and turned those cards into white text on near-white. Never redefine an existing utility.
- **Words come from one registry, `lib/pageCopyDefaults.ts`** (`PAGE_COPY`: one group per page in
  Admin → Content → Text & numbers, rows `<key>.<field>` in `site_settings`). Pages read them with
  `pageCopy(key, tokens)` from `lib/pageCopy.ts`; `{tokens}` are the page's live figures. A blank admin value
  falls back to the code default. **A seeded row holds the default as text and wins over the code**, so
  changing a default does nothing until it reaches the row: put the old text in the field's `was: [...]` and
  re-run `node --env-file=.env.local scripts/seed_page_copy.mjs` — it replaces only a row that still holds an
  old default word for word, never an admin's edit. Run the seed after every deploy that adds groups.
  **Since 2026-12-05 a row still holding a `was` value is read as stale** (`pageCopy` uses the code default at once),
  so a changed default is live with the deploy itself; the seed still tidies the rows. Never seed before the deploy:
  a new default that names a new `{token}` would meet the old code, which does not fill it.
- **Photos come from Admin → Media**: `pageHeroImage("page.<x>.<slug>.hero", "page.<x>.hero")` takes the first
  active row. The seed copies licensed photographs we already hold into those keys (a state page gets a
  college *in that state*, credited). No stock or AI picture is ever presented as a named college.
- **Telegram** is one setting, `social.telegram` (+ `telegram.*` copy), threaded layout → SiteShell →
  `TelegramProvider`; `TelegramLink` / `TelegramJoin` read it. Never hard-code the channel URL.

### What the 2026-10-18 pass corrected (and the rules it left)

- **`/nri-quota/colleges` was invented** — eight typed cards, "AIIMS Delhi, NRI ₹15–20 L, 7 seats" among them
  (AIIMS has no NRI quota). Now `lib/nriColleges.ts`: every college whose NRI seat a counselling actually
  allotted (quota label says NRI), `?course=mbbs|bds|pg` with its own canonical, grouped by state in
  `<details>` (`ui/OpenOnHash` opens the one a link points at), with the counselling that allots the seats.
  MBBS rows under a dental-named college are dropped (`ugCourseOf`, the known misfiling).
- **The NRI page's fee cards were invented too** (MBBS "tuition ₹15–25 L, total ₹85 L–1.35 Cr"). `NRIFees`
  now shows MD/MS NRI fees only — private vs deemed, by state — and says MBBS publishes no fee per quota.
- **The NRI timeline said NEET was "mandatory for most institutions"** and described applying to colleges
  and interviews. Corrected in code and in `content_blocks` (`scripts/sql/nri_steps_2026_10_18.sql`).
- **Fee periodicity is unknown for NRI/management fees** (`fees.fee_periodicity` is empty on every row; the
  top NRI figure is a deemed university's whole-course dollar fee converted to rupees). Print the **middle
  80% (p10–p90) and the median**, never min–max (the minimum is a ₹1,000 slip), and do not call a fee
  "a year" unless the source says so. `quotaQueries` and `nriColleges` return `p10Fee`/`p90Fee`.
- **No copy may promise a college's closing ranks.** College pages show courses, fees, seat options and a
  general-category band (2026-10-12). "Open a college for its closing ranks", "with the rank it closed at… on
  the same row" were on six pages and are gone. Grep for them before writing new copy.

### Seeding the CMS

All idempotent, and none of them overwrite a value someone edited in the admin:

```bash
node scripts/seed_content.mjs            # site_settings + the first collections
node scripts/seed_settings_extra.mjs     # headings, footer, social, header CTA
node scripts/seed_site_control.mjs       # nav_items, page_seo, page_sections
node scripts/seed_page_sections.mjs       # section rows for the MBBS, MD/MS and NRI pages
node scripts/seed_mbbs_content.mjs       # the whole MBBS page, read out of src/data/mbbs-india.ts
node scripts/seed_pg_content.mjs         # MD/MS section copy + the closing banner
node scripts/seed_nri_content.mjs        # NRI timeline and benefits
node scripts/lift_content_to_cms.mjs     # one-off: moved hardcoded FAQ/testimonial copy into blocks
node scripts/align_services_collection.mjs  # one-off: matched the services collection to the live cards
```

**Rule for lifting content:** the site must render identically before and after. Making existing copy
editable is the job; changing it is not. The `services` collection had six speculative rows with no links
in them — wiring those in as-is would have silently removed the UG and PG links from the homepage, which
is why `align_services_collection.mjs` exists.

## Sort and filter on data pages (2026-11-11, owner: "smart modern tarike se sort & filtering… user friendly")

`components/ui/DataTools.tsx` (client) works on the table the server already rendered — the full list stays in the
HTML for search engines, and the toolbar only hides (`data-dt-off`) and reorders rows. Markup it reads: `data-row` on a
row (or a college's `<tbody>`), `data-sub` on its inner rows, `data-f-<key>` (space-separated values) for a chip,
`data-s-<key>` for a sort, `data-date` for the "Posted" window, `data-dt-span` on a cell whose `rowspan` follows the
rows still shown (the fee table's college name moves to the first shown row), `data-dt-section` on a section that hides
when everything in it is hidden. A search opens the `<details>` it matches in. A sort with `requires` waits for its chip
(fee sorts need a seat type — a college's cheapest fee across seat types would mix quotas, the one-row-one-seat rule).
Jumping to an anchor resets the filters. "Copy link" puts only the chips, sort and window in the URL (`dt-<key>`),
**never the search text** (it can be a student's own words). Analytics: `data_tool` with placement and control only.
Words: Admin → Content → "Site: data tools" (`toolLabels(hint)` in lib/dataToolLabels.ts). Zebra rows skip hidden rows
(`:nth-child(even of :not([data-dt-off]))`). On: stipend state pages (type, Year 1/2/3), the stipend hub's state table,
PG fee state pages (seat type, city, fee), /neet-counselling-updates (exam, kind of notice from the title's words,
authority, 7/30 days), the bond page (state table: bond listed or not, penalty, leaving, length; the college finder),
/neet-pg-cutoff (both branch tables: clinical / para / pre-clinical by `lib/branchKinds.ts`, each category's column) and
the branch index (MD/MS/Diploma/DNB, kind, colleges, seats), MBBS state college tables (type, city, seats, founded),
the seat matrix's branch and state tables, /mbbs-india/new-medical-colleges (type, state) and the deemed universities'
list (state, management / NRI fee). Shown only on lists of 8+ rows. `data-q` gives a row words
it answers to without printing them — a branch's short names ("obg", "ortho", "radio", "psm": `branchAliases()`).
**A table that a client navigation re-renders** (/neet-pg-cutoff's category links) keys its toolbar by what changes
(`key={category}`); the toolbar's layout-effect cleanup puts the DOM back as React rendered it (order, nothing hidden,
span cells home) during the commit's deletion pass, before React moves rows. Left without tools on purpose: city pages
(3–20 rows) and the private / management / NRI fee band tables (a handful of rows each). Test: `scripts/tmp/harness/dt_test.mjs` and `dt_test2.mjs
<base>` (git-excluded).

## The counsellor's playbook on every data page (2026-11-10)

Owner: *"hamari strategy ko sirf history allotment ranks par mat based banao, experience and insights ke sath dalo…
personalised strategy, expert strategy… complete website ko is hisab se audit karke upgrade karo"*. The audit: data pages
showed what happened (tables, bands) and at most one counsellor card; none said what a counsellor does with it.
`components/lead/ExpertPlaybook.tsx` — four insights per page type (`branch`, `state`, `mbbs_state`, `stipend`, `fees`,
`quota`, `cutoff`, `marks`, `college_pg`, `college_ug`), live counts where a count makes the point (`getCounsellingFacts`:
share of seats that moved after round 1, last-round-tighter seats, quota and category codes, 5×-fee colleges), the team's
own figures ("15+ years… 2100+ students"), "Get my personal strategy" on WhatsApp and a call. Words in Admin → Content →
"Site: counsellor's playbook" (four lines per type, "title | text"; a line whose figure is missing is dropped).
On: PG branch and branch × state, PG state, MBBS state, stipend hub and state, PG fee hub and state, private and deemed fee
pages, management and NRI quota, /neet-pg-cutoff, marks vs rank, seat matrix, statistics, bond, both college templates
(`bare` inside a column). Not on /neet-ug-cutoff (no UG-wide variant yet). Ways of working and counted facts only —
never a promised seat, never an invented student.
**Showcase (same night, owner: "experts counselling karte hai, 15+ years… all over India colleges knowledge… marketing
techniques, showcasing"):** the playbook carries four expertise badges — the team's years and students (its own figures),
NMC's college count ("known seat by seat") and the counsellings followed (counted) — Admin field `badges`. The low rank page
has "Cases we work on every season" (`case_types`: who | what we do | where it lands, figures as tokens): the kinds of
cases families bring and how the team works them, each with a counted "where it lands". Written as typical cases, never
as one named or unnamed student's result — a specific invented outcome is a misleading-advertisement risk under India's
consumer-protection rules, and one exposed fake undoes the trust the page is built for.
- **`/neet-pg-statistics`** (`lib/pgStatistics.ts`): candidates ranked and the score at milestone ranks per year, PG seats on
  NMC's register by course and ownership, clinical / para-clinical / pre-clinical MD/MS split (NMC course names by regex),
  top branches with NMC and MCC seats, MCC's matrix and rounds, stipend and fee middles, FAQs, CiteThis. Made to be cited.
  No bond figures (a compilation — those stay on /md-ms-india/bond). Copy `page.pg_statistics.*`.
  Redesigned compact the same night (two tables a row, tight rows, one counsellor block, FAQs in two columns, Dataset
  JSON-LD), and every official figure carries an asterisk with a one-line footnote naming NBEMS, NMC, MCC and the state
  authorities and the latest notice included. **MCC's "newly added seats" notices go into `mcc_seat_matrix`** (round 2 on
  10 Nov 2026: +3,534, AFMS left out; 31,708 → 35,242) — pipeline in `scripts/mcc/README_added_seats.md`; deploy with
  `--fresh-cache` after an import. In llms.txt under "Start here".
  **Read by themselves since the same night** (owner: "mostly data dynamic hona chaiye, static nhi"): the mcc-worker spots
  any PG "newly added / additional seats" PDF on MCC's pages (`added_candidates`, MDS/SS/UG titles left out), reads it with
  pdfplumber (`parse_added`), loads it **only when the rows add up to the total MCC prints**, stages it in
  `mcc_added_seats_staging` (migration 0054, `mcc_added_seat_files` records each PDF), and the app
  (`lib/mccAddedSeats.ts`, `POST /api/cron/mcc-results {"action":"added-seats"}`) maps it into `mcc_seat_matrix` with the
  hand import's rules, refreshes the `mcc` tag, pings IndexNow and tells the owner on Telegram. A PDF that does not add up
  is `parse_failed` and waits for a person. Test a PDF with `worker.py --parse-added <file>`.
- Both in the hubs sitemap (lastmod = the latest live round's day) and linked from /neet-pg-cutoff; menu rows
  `scripts/sql/nav_low_clinical_statistics_2026_11_10.sql` (after the deploy).


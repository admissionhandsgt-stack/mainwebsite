# AdmissionHands — Project Memory

Marketing + lead-gen site for Indian medical-college admissions counselling (MBBS / MD-MS / NRI quota),
plus a password-protected admin CMS. Read this file first; it replaces exploring the tree.

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15.5 App Router (`src/app`), React 19, TypeScript (`strict: false`, `strictNullChecks: true`) |
| Styling | Tailwind + shadcn/ui (Radix), `class-variance-authority`, `next-themes` (class dark mode) |
| Data | PostgreSQL on the Oracle server + Drizzle (`src/db/`). Reads via `src/lib/content.ts`, writes via `/api/admin/*` |
| Animation | framer-motion |
| Hosting | Cloudflare Workers via OpenNext (`@opennextjs/cloudflare` + `wrangler.jsonc`) |
| Tests | Playwright specs in `tests/` |

## Commands

```bash
npm run dev          # next dev on :3000
npm run build        # next build  <- run this to verify any structural change
npm run typecheck    # tsc --noEmit
npm run lint
npm run test:e2e     # playwright, against production by default (BASE_URL overrides)
npm run test:gate    # the gate in a real browser: anonymous, spoofed crawler, signed in
npm run test:width   # the --page-max ladder and horizontal overflow, 11 viewport steps
npm run smoke -- <url>                   # 57 black-box checks: routes, gate, redirects, claims
npm run verify:gate -- <url>             # the seat gate, from outside: nothing public, crawler spoofing refused
node scripts/audit_site.mjs <url>        # in-browser QA: a11y, tap targets, metadata, links
node scripts/verify_auth_flow.mjs <url>  # 21 checks: sends a real code, redeems it, signs in
bash scripts/seo_drift.sh compare        # after every deploy: title/description/canonical/robots/H1/JSON-LD/OG of 12 key
                                         # templates vs the last baseline (seo-drift skill); `baseline` after a wanted change
node --env-file=.env.local scripts/gsc_coverage.mjs run|report   # URL Inspection API over the whole sitemap, resumable,
                                         # 1,400/day by default (D:/Admisson Hands/seo_data/); report = indexed by page family.
                                         # The property's 2,000 inspections a day are shared with GSC's Request indexing —
                                         # request first, run this after
npm run build:cf     # OpenNext build for Cloudflare
npm run deploy:cf    # deploy worker
```

Env (`.env.local`, git-ignored):

| Variable | What it does |
|---|---|
| `DATABASE_URL` | Postgres through the SSH tunnel — see "PostgreSQL" below |
| `UNLOCK_SECRET` | Signs the seat-gate cookie. Unset, unlocks die on restart |
| `DOCUMENT_KEY` | 32 bytes, base64. Seals the document vault at rest. **Unset, uploads 503 rather than storing a certificate in the clear.** Lose it and stored documents cannot be read |
| `WHATSAPP_VERIFY_NUMBER` etc. | **Optional.** The WhatsApp settings live in the admin now (`/admin/whatsapp`); setting one here pins it and the screen shows it as fixed |
| `WHATSAPP_TOKEN` / `WHATSAPP_RECIPIENT_NUMBER` | Optional, for lead alerts |
| `CLOUDFLARE_API_TOKEN` | Scoped to the `admissionhands.com` zone only (Zone read, DNS, Zone Settings, Cache Rules, Cache Purge, SSL). Used by `scripts/cf_purge.mjs`. Expires 2026-11-30 |
| `PSI_KEY` | Optional. Google PageSpeed Insights key for `scripts/perf_field.mjs` |

The Supabase keys still sitting in `.env.local` are dead — nothing in `src/` reads them.

## Layout

```
src/app/            routes (App Router). Server page.tsx usually wraps a "use client" *Client.tsx
src/components/     feature folders: home/ mbbs/ mbbs-india/ md-ms/ nri/ legal/ lead/ admin/ ui/
src/components/ui/  shadcn primitives — only the ones actually in use are kept (see "Cleanup" below)
src/hooks/          useAuth, useCTA, useContactInfo, useDeemedColleges, usePGColleges, useLiveAlerts, useVideoManager, use-toast
src/lib/            data/services: colleges, videos, legalService, mediaService, whatsappService, analytics, constants
src/utils/envHelper.ts      domain/environment detection (used by middleware AND layout)
src/styles/         base|components|utilities|animations|layout.css, all @imported by src/index.css
src/db/             schema.ts, client.ts, migrations/ (Drizzle)
src/lib/pageContent.ts | pgContent.ts | nriContent.ts   CMS-over-defaults resolvers per page
scripts/            import + seed scripts (see "Seeding the CMS")
```

## Routing / environments — the part that bites

`src/middleware.ts` + `src/utils/envHelper.ts` drive multi-domain behaviour:

- `admin.admissionhands.com` / `admin-uat.admissionhands.com` → admin subdomains. Requests are **rewritten**
  to `/admin/*` internally; an explicit `/admin` prefix in the URL is **redirected** to the clean path.
- Production frontend `admissionhands.com` → `/admin/*` redirects out to the admin subdomain.
- `localhost`, `*.workers.dev`, `uat.admissionhands.com` → admin stays inline at `/admin/*` (no subdomain hop).

`src/app/layout.tsx` reads the `host` header: on an admin host it skips `SiteShell` (no marketing header/footer/alerts).
`SiteShell` also re-checks client-side. Changing domain logic means touching **both** files.

## Data model (Postgres — Supabase is gone)

Colleges are split by level and by role, and the admin UI maps 1:1 onto them:

- UG: `ug_all_colleges`, `ug_recommended_colleges`, `deemed_colleges`, `recommended_colleges` (legacy, has `domain` ug|pg)
- PG: `pg_colleges_content`, `pg_recommended_colleges`, `pg_deemed_colleges`, `pg_branches`
- Content: `mbbs_states`, `videos`, `live_alerts`, `legal_documents` (markdown), `media_assets`, `contact_info`
- Configurable copy: `site_settings`, `content_blocks`, `content_collections` (see "Configurable content")
- Site structure: `nav_items` (every menu), `page_seo` (per-route metadata), `page_sections` (which
  blocks of a page render, and in what order)
- Leads: `leads` — **one table**, UG and PG separated by the `level` enum (`ug` | `pg`). The Supabase
  `leads` / `pg_leads` split was collapsed during the migration; `pg_leads` does not exist in Postgres.
- Counselling data: `institutes`, `courses`, `closing_ranks`, `fees`, + the `seat_options` materialized view

Conventions: rows carry `is_active` and `display_order`; **list queries order by `display_order` then `college_name`**.
Writes go through `/api/admin/*`, which enforces the session and a column allow-list — there is no RLS any more,
the API route *is* the boundary.

Volumes as of 2026-09-18: `ug_all_colleges` 765, `pg_colleges_content` 252, `deemed_colleges` 59, `mbbs_states` 33,
`pg_branches` 26, `content_blocks` 31, `site_settings` 25, `media_assets` 23, `ug_recommended_colleges` 12,
`legal_documents` 8, `content_collections` 7, `videos` 4, `live_alerts` 2, `leads` 2.
Counselling data as of 2026-09-22: `closing_ranks` 274,483 (PG 230,484 + UG 43,999),
`seat_options` 76,297 (PG 58,204 + UG 18,093) since migration 0036 dropped KEA's mock rounds, `institutes` 3,895 (PG 2,168 + UG 1,727).
**Empty by design:** `pg_recommended_colleges`, `pg_deemed_colleges` (created by migration `0005`, curated by hand).

## Security review of 2026-11-05 — the rules it left (read before adding a route, a page or a form)

The whole deployed codebase was reviewed (the repo on GitHub is **public**, so assume an attacker has read
every file, CLAUDE.md included). What was wrong, and the rule each fix left:

- **`/api/unlock` gave anyone a signed-in session for any phone number** — typed, never proved — and with it
  that student's documents (Aadhaar, scorecard) and profile. Nothing on the site called it any more. Deleted.
  **A session is minted only after proof:** a code (`/api/auth/verify`), an inbound WhatsApp
  (`/api/verify/status`) or the password (`/api/auth/login`). Never add a fourth way.
- **`/admin/logs` rendered for anybody with any `ah_admin_session` cookie value** (or a forged
  `x-ah-admin-rewritten: 1` header): the middleware only checks a cookie is *present*, and a server page's
  output is in the HTML before `ProtectedRoute` runs. **Every server page under `src/app/admin` calls
  `getSessionUser()` and redirects** (logs, documents, data-sync, outreach, whatsapp-log). A client page is
  safe only because its data comes from `/api/admin/*`, which calls `requireAdmin()`.
- **Counsellors' Google Sheet:** student-typed values starting `= + - @` became live formulas (rows are written
  USER_ENTERED) — an anonymous enquiry could plant a HYPERLINK carrying other students' phones.
  `sheetText()` in `lib/leadSheet.ts` keeps every student value as text; only our own `=HYPERLINK` cells skip it.
- **`/login?next=/\evil.com`** redirected off-site. `lib/safeNext.ts` is the one check (server page and `LoginFlow`).
- **JSON-LD** goes through `lib/jsonLd.ts` (escapes `<`, `>`, `&`), never bare `JSON.stringify`.
- **Error log:** `redactForLog()` in `lib/logger.ts` drops a failed query's `params:` line, a duplicate key's
  value, and keeps only the last four digits of any Indian mobile — before it is stored or printed.
- **Password set or reset ends every other session** of that student (`revokeOtherSessions`).
- **Rate limits on every public route that touches the database** (`limitOr429` in `lib/rateLimit.ts` for the
  ones that had none). Not on webhooks (signed), sitemaps/robots/llms.txt (crawlers) or static files.
- **Meta webhook (`/api/whatsapp/cloud`) checks Meta's signature only once `whatsapp.cloud.app_secret` is
  saved** (Admin → WhatsApp Official API). Until then anyone who knows our phone_number_id can add fake
  student messages to the permanent `wa_messages` table. The owner pastes it; Claude never handles it.
- **Dependencies (upgraded 2026-11-09, owner: "Next.js 15/16 aur sharp ka upgrade … kardo"):** Next 15.5.29 (the
  `backport` line that gets security fixes), React 19.2.9, sharp 0.35.5. `params`, `searchParams`, `headers()` and
  `cookies()` are async (official codemod); `ssr: false` lives only in client modules (`components/lazy/ClientOnly`);
  `eslint.ignoreDuringBuilds` (Next 15 lints in the build and the Vite-era config errors there); nine unused UI
  packages that pinned React 18 were removed. `check_sharp_decode.cjs` still judges sharp's ARM AVIF decode on the
  server before a release goes live. Next 16 (middleware → proxy, Turbopack builds) is a later step.
- Checked and sound: every `/api/admin/*` route calls `requireAdmin()`; SQL is parameterised everywhere (identifiers
  only from constants); no CORS header anywhere; cookies HttpOnly + Secure + SameSite=Lax; no token in browser
  storage; no `NEXT_PUBLIC_` secret; uploads judged by magic bytes; document vault owner-or-staff with 404;
  WAHA and cron secrets constant-time and fail closed; `poweredByHeader: false`, no browser source maps.
- No `.env`, key or `.pem` was ever committed. Old Supabase keys are in history (May–Sep 2026); that project no
  longer resolves. `.gitignore` now refuses every `.env*` except `.env.example`, keys and service-account JSON.

## Admin CMS

- **Auth:** scrypt + server-side sessions (`src/lib/auth.ts`, `admin_users` / `admin_sessions`).
  `useAuth` asks `/api/admin/auth` who is signed in; `ProtectedRoute` guards the pages and
  `middleware.ts` bounces a signed-out visitor from `/admin/*` to the login page. **Neither is the access
  control** — every admin API route calls `requireAdmin()` and every server page under `/admin` calls
  `getSessionUser()` itself (see the security review above).
- **Every admin write goes through `/api/admin/[resource]`**, and `src/lib/adminResources.ts` is the
  security boundary: table and column names come from `RESOURCE_SPECS`, never from the request. Adding a
  new editable table means adding a spec, not a route. `pickColumns` drops anything not listed and
  JSON-stringifies objects so they land in `jsonb` columns.
- **Screens call `src/lib/adminApi.ts`** (`listRows` / `createRow` / `updateRow` / `deleteRow` /
  `uploadImage`) rather than fetching by hand.

| Screen | What it owns |
|---|---|
| `dashboard` | Unread leads, a 14-day trend, what is live, counselling-data health |
| `leads` | The full enquiry record + the team's own status, owner, notes, follow-up, CSV export |
| `content` | Three tabs: **Text & numbers** (`site_settings`), **Sections & lists** (`content_blocks`), **Page layout** (`page_sections`) |
| `navigation` | Header menu with dropdowns, and both footer link lists |
| `seo` | Per-route title, description, keywords, share image, and a no-index switch, with a Google preview |
| `whatsapp` | The verification number, the gateway, its keys, and pairing the phone — see below |
| `live-alerts`, `videos`, `media`, `contacts` | Site furniture |
| `colleges`, `pg-colleges`, `mbbs-states`, `pg-branches` | The data tables |

- `admin/colleges` and `admin/pg-colleges` are tabbed shells mounting `GenericCollegeManager` with a
  **`resource`** prop (`colleges-ug`, `colleges-recommended`, `colleges-deemed`, `colleges-pg-recommended`,
  `colleges-pg-deemed`); `PGCollegeManager` handles `colleges-pg`.
- **Images:** `POST /api/admin/upload` writes to `public/assets/images/uploads/`. The browser filename is
  never used — the name is generated and the extension comes from the file's magic bytes. PNG and JPEG
  are re-encoded to WebP (≤2400 px, EXIF-rotated) unless that comes out bigger. An upload is live the
  moment it is written — see "Images: served by Caddy" below for why that was not always true.
  `BackendImage` resolves a `media_key` through `/api/content/media/[key]` with a local `/assets/...` fallback.
- **Leads are half read-only on purpose.** `RESOURCE_SPECS.leads` allows only `lead_status`, `is_read`,
  `admin_notes`, `assigned_to`, `follow_up_on`, `last_contacted_at`. Everything the student submitted is
  rejected by the allow-list, so the record of what was actually sent cannot be rewritten.
- `GET /api/admin/leads/export` returns every lead as CSV. A cell starting with `=`, `+`, `-` or `@` is
  quote-prefixed — otherwise a submitted phone number becomes a formula Excel will run.
  The static route wins over `[resource]/[id]`, so it does not collide with a lead whose id is "export".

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
official domain (`*.gov.in`, `*.nic.in`, NBEMS, NMC, every board in `ALERT_SOURCES`); for an MCC schedule notice with a round,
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

## Site structure the admin owns

Three more tables cover the parts of the site that are structure rather than prose. Each was hardcoded in
a component before, so changing a menu label or a page title meant a deploy.

- **`nav_items`** — one row per link, `menu` says which menu (`header`, `footer_explore`, `footer_quick`)
  and `parent_id` gives the header its dropdowns. `getNav(menu)` returns the tree already nested; an
  inactive parent takes its children with it.
- **`page_seo`** — per-route title, description, keywords, share image and a no-index flag. Pages call
  `resolveMetadata(route, defaults)` from `generateMetadata`, which **merges the admin's values over the
  page's own** — a blank admin field falls through to the shipped copy rather than blanking the tag.
- **`page_sections`** — whether a block of a page renders and in what order. `getSections(page)` returns
  `{ shows, sort }`. **A section with no row is shown**, so adding a component in code does not need a row
  created first. The homepage is wired through it; other pages are not yet.

The root `layout.tsx` fetches the menus and settings and passes them into `SiteShell` as plain data,
because the shell is a client tree. Adding something the shell needs means threading it through there.

**`SEO.tsx` used to do nothing.** It wrapped everything in `next/head`, which the App Router ignores — so
the homepage and NRI page were emitting no meta tags and no JSON-LD at all. It now renders only the
JSON-LD script (the supported App Router pattern) and titles come from `generateMetadata`.

Components that take CMS copy use `pick()` from `src/lib/copy.ts`:
`{ ...DEFAULTS, ...pick(copy) }`. An unset setting arrives as an empty string, which would otherwise
blank the heading — `pick` drops empty values so the shipped text survives.

Icons in blocks are Lucide **names**, resolved through the allow-list in `src/components/ui/BlockIcon.tsx`.
A Lucide component cannot be passed from a server component to a client one, and resolving arbitrary names
at runtime would pull the whole icon set into the bundle.

**jsonb gotcha:** `db.execute` with a raw `SELECT` returns `jsonb` as a *string*, not a parsed object.
`getBlocks` normalises it; anything else reading jsonb must do the same.

## Conventions

- Path alias `@/*` → `src/*`. Always use it; no deep relative chains.
- Server components by default; add `"use client"` only where hooks/state/motion are needed. Heavy client
  components are pulled in with `next/dynamic` (see `LiveAlerts`, admin managers).
- Tailwind theme adds brand palettes `medical.*` and `teal.*`, fonts `font-heading` (Figtree, falling back
  to Plus Jakarta) / `font-body` (Inter), and the `xs: 480px` breakpoint. Colors come from CSS vars — keep
  dark mode working.
- **Page width is one variable, `--page-max` in `src/styles/layout.css`.** Tailwind's ladder stops at
  1536px, so the site used to sit in a 1400px column with a third of a 2560px monitor empty. The
  variable steps past it — 1440 at 1536px, then 1640, 1840, 2040, 2280, 2520, 2760 at
  1800/2100/2500/2800/3200/3600 — and caps at 2760, because the answer to a very wide display is a wider page,
  not an unbounded line of prose. **Superseded the same day (owner: "abhi bhi complete width nhi pakad rhi"): from 1920px
  the column is `min(100vw - 6rem, 3700px)` — 95–96% of the screen — and the ladder above 1800px is gone.** **Since 2026-11-09 the root font scales from 1920px up** (owner: "screen size ke
  hisab se dynamically adjust kyu nhi hoti"; their 4K screen zoomed to ~80% is a ~3200px CSS viewport):
  `clamp(1rem, 0.7rem + 0.25vw, 1.25rem)` — 16px at 1920, 17.6 at 2560, ~20 at 3500 — so type, spacing and cards
  grow with the screen and the column keeps stepping; in rem, so a visitor's default font size still counts. Anything
  that needs to be wider than the container reads `calc(var(--page-max) + 220px)`. **Do not add a new
  `max-w-7xl`** — it will not grow with the rest. Verified 390 → 3440px with zero horizontal overflow.

## PostgreSQL (Phase 1 — live as of 2026-09-17)

The data layer, replacing Supabase. Postgres 18 in Docker on the Oracle server (`admissionhands-db-1`,
see "Oracle Cloud Mumbai" below), **bound to localhost only** — it is not and should not be exposed to the internet.

```bash
# Reach it from a dev machine through an SSH tunnel:
ssh -i C:/Users/91971/.ssh/admissionhands_oracle -N -L 55443:127.0.0.1:5442 admissionhands@137.23.39.214
# DATABASE_URL in .env.local already points at 127.0.0.1:55443
npx drizzle-kit generate   # schema change -> SQL migration
npx drizzle-kit migrate    # apply
```

- Schema: `src/db/schema.ts` (Drizzle). Client: `src/db/client.ts`. Migrations: `src/db/migrations/`.
- Database `admissionhands`, role `admissionhands`. Backed up nightly by `deploy/oracle/backup.sh` (encrypted
  copies leave the machine — see "Oracle Cloud Mumbai").
- **Design:** UG and PG share one set of tables, separated by a `level` enum (`'ug' | 'pg'`), because every
  query the product runs is identical for both apart from that filter. Masters (`states`, `institutes`,
  `courses`, `counsellings`, `quotas`, `categories`) + two fact tables (`closing_ranks`, `fees`).
- Indexes are built around the three real query paths: predictor
  (`level, year, category_id, closing_rank`), explorer facets, and a college's own trend.

**Loaded:** `closing_ranks` 230,484 (PG, 2024+2025) · `fees` 35,564 · `institutes` 2,168 · 45 MB.
Predictor query benchmarks at ~324 ms *through the SSH tunnel*; single-digit ms on the server itself.

```bash
# Re-import after a source refresh (idempotent — masters upsert, facts for that level are replaced):
node scripts/import_neetpg.mjs --db "D:/Zyn/data/app/neetpg_app.db" --level pg
node scripts/import_neetpg.mjs --db "..." --level pg --dry-run   # counts only, writes nothing
```

UG facts are not loaded yet — the source extract only covers PG (see `docs/UPGRADE_PLAN.md` §1).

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

### The lead gate on the seat data (2026-09-22)

The closing ranks are the product, and `/api/predict` was handing out 300 fully detailed seats per
call to anyone. The gate splits what is free from what is not:

- **Free, always, and complete:** the band counts (`223 safe, 60 likely, …`) plus the three tightest
  safe seats. Enough to prove the answer exists and is real.
- **Behind a phone number:** the rest of the list. `src/lib/leadGate.ts` mints an HMAC-signed,
  `HttpOnly` cookie; `POST /api/unlock` records the lead and issues it. The cut happens **server-side** —
  a locked payload never leaves the process, so there is nothing to read out of the network tab.
- The same rule applies to the after-round-1 data, now served by `/api/rounds` into the tool's second
  tab: the two totals are free and the rows are not, and the slice happens server-side.

**This is a gate, not verification.** Real OTP costs money per message (SMS and WhatsApp
authentication templates both bill in India) and the brief was zero-cost, so nothing is sent. The
number is validated for shape (`[6-9]\d{9}`) and recorded. The free half of verification is the
WhatsApp button beside the form: the visitor messages *us* from their own number, which is inbound and
therefore free. A paid provider drops into `POST /api/unlock` and nowhere else.

`UNLOCK_SECRET` signs the cookie. Unset, a per-process key is generated and unlocks stop surviving a
restart — degraded, but a hardcoded fallback secret would let anyone mint their own cookie forever.

### WhatsApp verification, run backwards (2026-09-22)

The gate above asks for a number. This proves it, for nothing, without ever sending a message.

The visitor taps a `wa.me` link that opens **their** WhatsApp with a code already written; they send
it; a self-hosted gateway on our server posts that inbound message to `/api/whatsapp/inbound`; the code
matches and the number it came from is verified.

**Why not just send an OTP.** WhatsApp's ban models weight reply-ratio, contact-graph distance and
timing regularity, and outbound OTP is the worst possible score on all three — nobody replies to an
OTP, every recipient is a stranger, and a form submit fires it. On an unofficial gateway that gets a
number restricted in weeks. Receiving inverts all three. It also verifies *more*: an inbound message
proves the number has a live WhatsApp account and that the person acted, which matters because this
business runs on WhatsApp. And it costs nothing on any tier, because nothing is sent.

- Logic: `src/lib/waVerify.ts`. Routes: `/api/verify/start`, `/api/verify/status`,
  `/api/whatsapp/inbound`. State: `verification_attempts` (migration `0008`) — in Postgres, not
  memory, because the three steps are separate requests that may not share a Workers isolate.
- **Configured from `/admin/whatsapp`, not from the environment.** The number, the gateway address,
  its API key and the webhook secret are rows in `integrations` (migration `0009`), so a
  non-technical admin changes them behind the normal login and they take effect within 30 seconds
  with no redeploy. `src/lib/integrations.ts` is the reader; an env var of the same name still wins
  where one is set, and the screen shows those as fixed.
- **`integrations` is server-only and must stay that way.** `site_settings` looked like the obvious
  home, but the root layout hands every setting to `SiteShell` as props — an API key there would be
  published on every page load. Never add `integrations` to the allow-list in
  `/api/content/[resource]`, and never import `integrations.ts` from a client component.
- The admin screen **cannot start the container**, and deliberately so: the app has no shell on the
  server, and a button that ran commands there would be a remote shell behind a login
  form. It composes the `docker run` line with the secret filled in instead. Everything after that —
  pairing by QR or phone code, status, disconnect — is in the screen via WAHA's REST API.
- **The HMAC check on the webhook is the entire security model.** The endpoint is public; without it
  anyone could POST a code and a number of their choosing. It refuses everything when
  `WAHA_WEBHOOK_SECRET` is unset, so a misconfiguration fails closed.
- The number recorded is the one that **sent** the message, never the one typed into the form.
- Gateway: WAHA (`devlikeapro/waha`, Apache-2.0, fully free since 2026.6.1), GOWS engine — that is
  `whatsmeow` over a WebSocket, so no headless Chromium on the database box. Setup, the exact Docker
  command and the verification results are in `docs/whatsapp-verify.md`.
- Unset `WHATSAPP_VERIFY_NUMBER` and the inbound path disappears cleanly: `/api/verify/start`
  answers `503`. Since 2026-09-23 this is the *fallback* — see "Sending the code" below.

### WhatsApp OTP paused (2026-10-11) — read before turning sends back on

WhatsApp **blocked the primary sender, 917023081792** (WAHA session `FAILED`). Codes had already
rolled over to Backup 1, **919220626002 — Gulshan Tomar's own number, printed on his card** — and
were going out from it to strangers, the pattern that got the primary blocked. So Backup 1's
`wa_senders.daily_cap` is **0** (was 50): no outbound code is sent from any number, sign-in takes the
inbound path (the visitor messages that number with the code), and lead alerts are unaffected — caps
apply to OTP only. The plan is the official route: **WhatsApp Cloud API authentication templates**
(~₹0.145 a message in India, Meta Business verification and a fresh number), with DLT SMS as the
fallback. Do not raise the cap again on a personal number. Meanwhile the predictor names colleges
for visitors without a session (`collegePreview` in `/api/predict`, `ConnectCounsellor` under it),
because a gate nobody can pass is a dead end.

**Live since 2026-10-13 (20:36 IST):** template `ah_login_code` APPROVED, `whatsapp.cloud.enabled = true`,
sending from +91 70230 81792 (WABA 1113390791694030, phone number ID 1427206823789858, TIER_250). Site-wide
caps 60/hour and 400/day (`whatsapp.cloud.hourly_cap` / `daily_cap`); past them, and on any Cloud failure,
sign-in falls back to the inbound path on Backup 1 (919220626002, `whatsapp.verify.number` since 10-12). The
primary WAHA session (917023081792) is STOPPED — that number now belongs to the Cloud API and can never be a
linked device again. No webhook is subscribed, so replies to 7023081792 reach nobody.

**The official sender** (`src/lib/waCloud.ts`, Admin → WhatsApp Official API,
`/api/admin/whatsapp-cloud`). Five steps on that page: token + WABA ID (a system-user token with
`whatsapp_business_management` and `whatsapp_business_messaging` — pasted there, never in chat), add and
verify the number (Meta sends the SIM a code), create the `ah_login_code` authentication template,
send a test, switch on. Switched on, `issueCode` sends through it first (`sent_channel = 'cloud'`,
per-number caps still apply) and the WAHA gateway is only the fallback. The Meta Ads MCP connector
has no WhatsApp tools, so it cannot do any of this. Portfolios seen: "Admission Hands"
1936125673392959, "Admission Hands - India" 283172768222867.

**Templates beyond the code (2026-10-13), all in `lib/followups.ts`, each once per student ever (`wa_followups`):**
`ah_finish_profile` (Meta made it MARKETING — incomplete-signup reminders are marketing by Meta's own rule,
"even if requested by users"; do not reword it to dodge that) and `ah_meet_counsellor` (MARKETING) go from the
hourly cron (`/api/cron/followups`, minute 23, 10 AM–9 PM IST, users created after 2026-10-13 17:06 UTC only).
`ah_callback_request` (UTILITY) is sent by `/api/profile` the moment a verified student presses the
`CounsellingCTA` ("Counselling request — …" source). Nothing sends until Meta approves the template; approval is
checked live. `scripts/tmp/wa_send_all_templates.mjs` sends every approved `ah_*` template to Gulshan and Dev
for a look. `ah_meet_counsellor_v2` (with the Telegram line) was approved and has gone out since 19 Oct.

**Meta holds back about a quarter of the marketing follow-ups (2026-10-20).** 12 of the first 46 came back
`failed` 131049 ("to maintain healthy ecosystem engagement") — Meta's limit on how many business marketing
messages one person receives, not a fault of ours, and the student never saw them. `lib/followups.ts` now
offers such a slot **once more, after 24 hours**, inside its window and only if its reason still stands
(profile still incomplete / nobody has called); the retry is recorded `resent` and never retried again.
Every other failure is final. Codes (AUTHENTICATION) are not affected. About 1 code in 10 fails 131026
"undeliverable" (a number not on WhatsApp, or an old app) — 6 of 60 in 17–20 Oct.
**Measured 2026-10-21 (10 days):** first attempts 54 of 76 delivered (71%); the 24-hour retry 4 of 11 (about 1 in
3 recovered — keep it); 130472 is Meta's marketing hold-out experiment, final like the rest. 7 days: codes 117
sent, 6 failed (all 131026); `ah_meet_counsellor_v2` 18 of 48 failed and `ah_finish_profile` 10 of 25, nearly all
131049. Nothing of ours to fix — the answer is a call: the 10 AM digest (`sendMorningDigest`) lists "WhatsApp
did not reach them — call instead", students still "Not contacted" whom no follow-up reached in three days.

**"A code arrived on Gulshan's number" is not a site sign-in while the official sender is on.**
`/api/auth/otp` never offers the inbound path when `whatsapp.cloud.enabled` is true (owner's call,
2026-10-13), so check `otp_codes.sent_channel` (all `cloud` 17–20 Oct, 60 codes) and `verification_attempts`
(none) before suspecting the site. The one on 20 Oct was the team's own ZyNerd login code, forwarded by
hand between two staff phones (the gateway's message `source` was `app`, i.e. typed on the phone).
`node --env-file=.env.local scripts/otp_diag.mjs` prints the last three days of codes, receipts and errors without full numbers.

**The outage of 13–16 October, and the delivery log it left (migration 0031).** From go-live (13 Oct 20:36
IST) to 16 Oct 17:20 IST Meta answered every code "accepted" and **delivered none**: 53 codes, 0 sign-ins,
0 wrong-code attempts, 23 resends, leads 11–19/day → 1–3/day. Nothing noticed, because "accepted" is all the
send call returns. Two things were wrong on Meta's side and both are fixed: the WABA had **no payment method**
(an Indian debit card failed Meta's ₹3 check three times; a credit card, Visa ••4799, is now default) and the
app **"AdmissionHands OTP" (970532035476869) was unpublished** — published 16 Oct. The first code afterwards
was delivered in one second. Now:
- `wa_messages` logs every official send (`waLog.recordOutbound`, called from `sendCloudCode` / `sendTemplate`)
  and every reply; **Admin → WhatsApp Messages** (`/admin/whatsapp-log`) shows number, message, status, Meta's
  error, and for a code whether the student signed in. The digits of a code are never stored.
- `/api/whatsapp/cloud` is the app-level webhook (App Dashboard → WhatsApp → Configuration, field `messages`).
  Its URL and verify token (`VERIFY_TOKEN` in `waLog.ts`) are **not secrets** by design: a status only updates a
  message id we logged, a reply only counts with our `phone_number_id`, and `whatsapp.cloud.app_secret`, once
  pasted, adds Meta's signature check. Never make a status insert a row for an unknown id.
- **Follow-ups that Meta holds back are a same-day call (2026-11-11, owner: "failure rate 60% above… leads mar jate hai").**
In the week to 11 Nov `ah_meet_counsellor_v2` failed 47 of 66 (46 × 131049) and `ah_finish_profile` 14 of 50: Meta lets about
one marketing message a person through, and the introduction went second. Now the counsellor introduction goes first (1 h
after sign-in) and the profile nudge two days after it (or when the team has already spoken to the student); and each hourly
follow-up run sends the staff a call list of students a follow-up did not reach since the last list
(`sendUnreachedCallList` in lib/staffAlerts.ts, watermark `followups.call_alert_until`) — name, course, rank, phone, sign-in
day — skipping anyone already reached or contacted. Not done, and why: rewording the introduction as "utility" to dodge the
category (Meta recategorises it and it is the rule this file already states); an SMS or Meta's Marketing Messages Lite API
would need the owner (DLT registration / accepting MM Lite's terms in Business Manager).

**A message "accepted" with no receipt is the alarm.** If the "No receipt yet" count climbs, look there first.
- **The chat history is permanent (migration 0034, owner's instruction 2026-10-16).** Triggers refuse any
  DELETE or TRUNCATE on `wa_messages` and any change to what a message said (direction, phone, kind, template,
  body, sent_by, created_at, wamid); receipts, errors and `seen_at` still update. The only door is
  `SET LOCAL ah.allow_wa_erase = 'on'` in the same transaction — for a lawful erasure request, nothing else.
  Inbound photos/files keep caption, file name and Meta's media id (the file itself is not downloaded).
  Nightly encrypted backups carry the table.
- **Admin → WhatsApp Inbox is a chat, WhatsApp-style** (`components/admin/WhatsAppInbox.tsx`, `/api/admin/wa-inbox`,
  `lib/waInbox.ts`, migration 0032 adds `sent_by` and `seen_at`). Staff can type a reply **only inside the 24-hour
  window** after the student's last message — checked on the server in `sendReply`, not just by the greyed box.
  Templates show the words the student saw (`TEMPLATE_TEXT` — update it when a template's copy changes).

**The admin shell (rebuilt 2026-10-16).** `AdminLayoutClient.tsx`: groups Today / Website / Colleges & data /
Settings, a phone drawer below `lg`, a top bar with the page title, and counts beside Leads, WhatsApp Inbox,
Documents and Errors from `GET /api/admin/badges` (polled every minute). No page-change animation. The dashboard
answers "what is waiting" first (`/api/admin/dashboard`: unread, follow-ups due, unread chats, documents, WhatsApp
failures, errors), then KPIs against the previous period, all days in **IST**. Leads take `?view=unread|followup`
and `?id=`, render as cards below `md` and a table above, and the drawer shows every profile field from 0029.
Chart colours are a validated pair (dataviz validator): leads `#0891b2`, sign-ups `#eb6834`.
**Every admin screen is built from `components/admin/ui.tsx`** (PageHeader, Card, Stats, Toolbar, Tabs, Button,
INPUT/Field/Toggle, Badge, Notice, EmptyState, TABLE, Drawer) — all 16 inner screens were moved onto it the same
day. Slate + cyan + emerald/amber/red only; no blue/violet, no `medical-*`, no gradient banners, no framer
page animations. A new screen uses the kit, not its own styles. Fixed on the way: the live-alerts switch saved
the value it already had and the list read the public API (hidden alerts vanished); a photo picked for one
college could upload to the next one edited; a college with no state crashed the search.

### The counsellors' Google Sheet, reminders and the AH Counselor app (2026-10-16) — `lib/leadSheet.ts`

Sheet `1uED7BH1VUlQvCeOLI5ZoMf24KzHFdQXYPF6m30zegc0`, owned by Admissionhands.gt@gmail.com, edited by the
service account `search-console@admissionhands-seo-1008` (key in `integrations.google.service_account`; Sheets API
enabled on that project, Drive API is not). `POST /api/cron/sheets` every 2 min (server crontab) runs, in order:
`syncSheet` (both ways), `syncCounselor` (PG students → ah.aismartscan.in), `sendDueReminders`. `POST /api/cron/digest`
at 04:30 UTC = 10:00 IST. Tabs: Today · How to use · MBBS · PG (MD-MS) · BDS · All enquiries. One row per student
(phone) per course; ✎ columns are the team's, the rest warn on edit and are overwritten. Recipients of every
staff WhatsApp (lead alerts too) come from `lib/staffList.ts` — Gulshan and Dev by default.
- **Two bugs that wrote every student several times on the first day, both fixed:** a phone written with
  USER_ENTERED becomes a *number* (`+9193…` → `9193…`), so the row was never found again — the ID column is
  written `'+91…` and read through `normPhone`; and `pg_advisory_lock` is per connection and re-entrant, so two
  runs on the pooled connection both held it — the sync now takes a lease row (`integrations.lease.sheet-sync`,
  4-minute expiry). Never write a phone-like value to the sheet without the apostrophe; never lock with an advisory
  lock through the pool.
- The AH Counselor app (`zyn-4a`'s project, Oracle 130.210.53.166): `POST /api/integrations/website/upsert`, header
  `X-AH-Sync-Key` (`integrations.counselor.sync_key`). Sparse upsert by phone; status mapped on their side
  (new → new, contacted/interested/follow-up → in-progress, converted → admitted, closed); new students are owned
  by their `AdmissionHands` admin login, so the sheet's "Find seats" link opens only for that login or the owner.
- Sending a template from a script bypasses `wa_messages`, so it has no delivery receipt — log it if you need one.
- **One branch list everywhere (`lib/branchCatalogue.ts`, `GET /api/content/branches`, `components/predictor/BranchPicker.tsx`).**
  The predictor profile, the sign-in profile step and the homepage lead form all offer the complete course names
  grouped by specialty; `/api/profile` drops any name not in the list. Our 101 seat-data names match the AH
  Counselor app's `branch_stats.branch` exactly (checked by zyn-4a, 2026-10-16). Groups come from their
  `GET /api/integrations/website/branches` (cached in `integrations.counselor.branches`, retried hourly until it
  answers, then daily) and fall back to our own grouping. Never hard-code their grouping — they were moving
  "MD Lab Medicine" out of Radio Diagnosis. The CMS's 26 short names (`pg_branches`) are display copy only now.

### Sending the code (2026-09-23) — `src/lib/otp.ts`

The section above argues, correctly, that outbound OTP is the worst thing you can do to a WhatsApp
number: the ban models weight reply-ratio, contact-graph distance and timing regularity, and an OTP
scores worst on all three. Sending anyway was a product decision — the receive-only flow was losing
people — so the three signals are paid down deliberately rather than ignored:

- **Volume.** 3 codes per number per hour, 8 per day, and a ceiling on the gateway's own daily total.
  Counted **in `otp_codes`, not in memory** — an in-memory cap resets on every deploy and is
  per-isolate, which for a guard whose job is keeping a phone number alive is no guard at all.
- **Timing.** A randomised delay before the send, so it does not land a machine-exact interval after
  the form submit.
- **Reply-ratio.** The message invites a reply, into the inbox the counsellors already use.

**WhatsApp's reach-out lock (error 463) — what actually broke OTP on 2026-10-06.** WhatsApp answers a
linked device that messages strangers with `reachoutTimelock` (`RESTRICT_ALL_COMPANIONS`): existing chats
and lead alerts to staff still work, but every message to somebody *new* is refused — and a sign-in code
always goes to somebody new. It lasted ~9 hours. `waGateway.reachoutLock()` reads `me.reachoutTimelock`
from the WAHA session (cached 60 s; any 463 sets it at once) and `issueCode` goes straight to the inbound
path while it is active: no doomed send, no spent allowance, and no 463 to prolong the lock. `/admin/whatsapp`
shows the lock and its end time. **Restarting or re-pairing does not lift it** — somebody restarted the
session at 11:22 that day. Fewer outbound codes is the only thing that keeps it away; one way to get there
is never sending to a mistyped number, which is what `lib/phone.ts` now guarantees.

**Several numbers, rolling over (2026-10-06, migration 0023).** One number was a single point of failure,
so `lib/waSenders.ts` knows every number: the primary (the `integrations` config, unchanged) plus backups
in `wa_senders` (server-only — `api_key` is a secret; never expose it through `/api/content`). Each backup
is its own WAHA container (Core runs one session per container): `waha2` in `deploy/oracle/compose.yml`,
registered as "Backup 1", **waiting for a phone to be paired** from Admin → WhatsApp → Numbers. Codes go
from the connected, unlocked, under-cap number with the fewest sends today (`otp_codes.sent_via`); a 463
marks that number locked and the next sends; a recipient error ("no LID" — not on WhatsApp) stops without
blaming a healthy number; with nobody able to send, the inbound path, linked to a *connected* number.
Lead alerts go from the primary first (the staff chat is there; a lock does not stop existing chats).
Caps: primary 300/day, backups 40 by default. A backup number should be one the team can see — people
reply to codes. To add a third: copy the `waha2` service as `waha3` on port 3003, start it, add it in the
admin with `http://waha3:3000`.

**The code message asks for a reply, and replies are answered (2026-10-06).** Every code ends with a
menu — *1* counsellor call, *2* the colleges their rank reached, *3* the document checklist — in seven
English/Hinglish wordings using name and rank (`otp.ts`). `lib/waReplies.ts` answers in the same chat from
the same number: *1* flags the lead unread with a note (or creates one) and alerts the team; *2* sends the
predictor pre-filled; *3* the UG or PG checklist. Only a bare 1/2/3, only from someone sent a code in the
last 7 days, each option once a day (`wa_replies`, migration 0025 — also the reply-rate metric). Two-way
chats are the signal WhatsApp rewards; never add separate "please reply" sends.

**The `+91 90000 001xx` numbers the test scripts use are real WhatsApp users** (checked with WAHA's
`check-exists`). Fine for rows a script inserts and deletes; **never send a WhatsApp message to one.** A
test that sends must target our own gateway number, as `verify_lead_alert.mjs` does. `verify_documents.mjs`
redirects alerts the same way since 2026-10-07 — before that every run sent the team a fake "New enquiry —
Vault Owner" alert (five of them, 4–6 Oct). A menu-reply test on
2026-10-06 messaged +91 90000 00193 twice; both were deleted for everyone within minutes.

**The receive-only path from migration 0008 is still there and is the fallback.** When a send fails
or the gateway is unpaired, `/api/auth/otp` returns `channel: "inbound"` with a `wa.me` link and the
screen says why. It is the thing that works when nothing of ours is working.

**Only the HMAC of a code is stored.** Six digits is too small a space for hashing to be brute-force
protection; the point is that reading the table — or a backup, or a log line — does not hand over
live credentials. Keyed by `OTP_SECRET`, falling back to `UNLOCK_SECRET`, then a per-process key.

Digits come from `crypto.getRandomValues` with **rejection sampling**, not `% 10`, which would bias
toward the low digits.

### Lead alerts actually deliver now (2026-09-25)

`whatsappService.ts` supported Meta Cloud API, Twilio and a generic webhook. Every one needs an
environment variable and **none was ever set on the server**, so every enquiry since go-live took
the `credentials missing` branch, wrote a `console.warn` and returned false. A real candidate at
08:49 on 2026-09-25 is still unread in the database; nobody was told about any of them.

The WAHA gateway is tried first now and the paid providers are the fallback, so nothing has to be
configured for alerts to work. Messaging the same two staff numbers all day is ordinary traffic,
not the stranger-blasting pattern that makes outbound OTP risky — the caps in `otp.ts` stay there
and do not apply to alerts.

- `src/lib/waGateway.ts` is the **single sender**. `otp.ts` had its own copy, which is how two
  senders end up disagreeing about a timeout or a chat-id format.
- Undeliverable is a `logError` naming the lead, not a `console.warn`. The whole failure was a
  warning going somewhere nobody reads.
- Recipient is `contact_info.lead_notification_phone`, currently **+919220626002**.
- Admin → WhatsApp has **Send a test lead alert**, which sends a real message down the real path.
- `node scripts/verify_lead_alert.mjs <url>` submits an enquiry to the public endpoint and reads
  the alert back out of the gateway — the assertion is that a message exists on a phone. It points
  alerts at our own number for the run and restores the real one in a `finally`.

**Every other check passed the entire time this was broken**, because the form worked, the row was
written and the admin list showed it. Only delivery failed, and nothing was looking at delivery.

### Accounts (2026-09-22)

Visitors have real accounts now, separate from `admin_users` in every way that matters.

**Phone-first, with a password after the first time** (rebuilt 2026-09-23; migration `0012`).

The original design was passwordless and proved the number over WhatsApp on *every* visit. That is
fine on a phone and hostile on a laptop: it asked somebody to put the laptop down, find our number
and send a message to read a page already open. So the number is still the identity and is still
proved once — but a password gets them back in from any device.

```
first visit   phone -> code we send -> verified -> offered a password
every visit   phone -> password
forgot it     phone -> code -> set a new one
```

**The password is optional.** Skip it and the code path still works, so nobody is locked out by
having forgotten something. `users.password_hash` reuses the admin's scrypt helpers from
`src/lib/auth.ts` — one place that knows how a password is stored.

The screen asks for the **number alone first** and `/api/auth/lookup` decides the next step, because
"are you new here?" is a question only we can answer. That does reveal whether a number is
registered; the route is rate-limited hard and returns nothing but a first name.

Routes: `/api/auth/lookup` · `/api/auth/otp` · `/api/auth/verify` · `/api/auth/login` ·
`/api/auth/password`. UI: `src/components/auth/AuthFlow.tsx` (used by both `AuthDialog` and
`/login` via `LoginFlow`). `UnlockCard` is gone.

- `src/lib/userAuth.ts`, tables `users` / `user_sessions` / `saved_colleges` (migration `0010`).
- Sessions are **rows, not signed tokens**, like the admin's: signing out has to revoke, not merely
  stop presenting. Verified by replaying a signed-out cookie — 307, and 3 of 300 seats.
- Both gate entry points (`/api/unlock`, `/api/verify/status`) now create the account and the
  session alongside the unlock cookie. The WhatsApp path marks it `verified`; the typed path does not.
- **`hasAccess(request)` / `hasAccessServer()` in `userAuth.ts` are the single check** for "is this
  visitor through the gate" — an account or an unlock cookie, treated identically. They live there
  rather than in `leadGate.ts` so the dependency stays one-way and there is no import cycle.
- `/login` and `/account` are `noindex`. `/login?next=` only ever redirects to a path matching
  `^/[^/]` — `//evil.com` is an open redirect otherwise.
- The account holds the rank and category, so the tools open where the visitor left off. That is
  what the account is *for*; a profile page for its own sake would not earn its keep.

### One row must describe one seat (2026-09-25) — read this before writing any aggregate

The worst bug shipped on this project, caught by the user within hours of it going live.

The branch table grouped by college and took `MIN(r1_latest)`, `MAX(widest_latest)` and
`MIN(fee_inr)` across everything that college offered. Each of the three came from a different
seat, so the row described none of them:

> **KVG Medical College** — "round 1 at rank 2,130 · reaches 2,20,761 · ₹7.83 lakh a year"

Rank 2,130 is a Karnataka government-quota seat. 2,20,761 is a **management** seat. That management
seat costs up to **₹1.6 crore**. The row invited a candidate to believe they could take a ₹7.83
lakh seat at rank 2.2 lakh. No such seat exists. North Bengal was the same fault through category
instead of quota — rank 74 is general, 2,26,217 is SC-PwD, shown as one range on a ₹12,000
government college.

**The rule.** A seat is identified by `(institute, course, quota, category)`. Any figure presented
beside another figure must come from the same tuple. Aggregating across quota or category produces
a number that is arithmetically correct and describes nothing real — which on this site is worse
than being wrong, because the entire claim is that the figures are the authority's own.

Where a range genuinely is the answer, name both ends: "from ₹1.11 lakh on a KAR Govt Quota-Open
seat to ₹1.60 crore on a KAR Others (Inst.Q) seat" is honest; "from ₹1.11 lakh to ₹1.60 crore" is
not, because the reader attaches the low number to the high rank.

Fee is single-valued at that grain in 55,592 of 55,689 PG groups, so a row can state a fee.

**A fee of `0` means "not published", not free.** 35 management seats record zero, and reporting it
produced "Management quota seats from ₹0". Use `NULLIF(fee_inr, 0)` wherever a fee is aggregated.
Only zero — some state management quotas inside government colleges really are cheap, and inventing
a plausibility floor is the same guessing in a different coat.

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
- **UG carries a rank and no fee**, and the page says why: `fees.quota_id` is null for every UG row
  because the source publishes unlabelled fee blocks per college. A guessed NRI fee is the most
  expensive kind of guess to get wrong.
- `seat_options` column is `latest_year`, not `year`. Cost a deploy.

### No college's closing rank, for anybody — the chance view (2026-10-12) — READ FIRST

**This supersedes the two rules below it** (the 2026-09-26 crawler/paywall rule and "a real slice free").
The owner's decision: *no competitor gives complete closing ranks without payment or membership — without
login show only generic information, take the candidate's complete details, then show college options in
words like "possibility", never closing ranks.* So:

| Who | What they get |
|---|---|
| Anybody, any crawler | counts and shares only: seat options, colleges and states a rank reached, by chance; where the rank stands among everyone who sat the paper; how many seats moved after round 1. **Filters are ignored** — a count narrowed to one state/ownership/branch can be a count of one college |
| A **verified** account (proved by a code — `users.verified_at`; a typed number via `/api/unlock` is not enough) | its colleges in chance words — **High chance / Good chance / Possible / Reach** (`lib/chance.ts`) — and an approximate fee **bracket** "≈ ₹5–10 L /yr\*" with the footnote. For **3 distinct (rank, category) a day** per level (`chance_queries`, migration 0029); more is refused with 429 `rank_limit`, so nobody walks the boundaries and reads cuts back out |
| Signed-in staff (admin session) | the rows, as before (`canSeeDepth*` in `lib/depth.ts`) |

- **Search engines see exactly what a visitor sees.** Serving a crawler rows no visitor can ever reach is
  cloaking, and paywall markup only covers content a subscriber *can* get — so the verified-crawler path,
  `lib/paywall.ts`, `GatedSeatTable`, `LockedSummary`, `CollegeCutoffs`, `/api/seat-rows` and
  `/api/college-cutoffs` are **gone** (404). `lib/crawler.ts` stays only because two scripts read its
  `CRAWLER_UA`. Never re-add an `isAccessibleForFree: false` block: there is nothing gated to declare.
- **Aggregates that stay public:** national AIQ category ranges (`/neet-ug-cutoff`, `/neet-pg-cutoff`),
  branch/quota/state/SS/MDS ranges — **only over ≥3 colleges** (`groupRank` / `MIN_GROUP` in
  `lib/chance.ts`, applied in pgStateQueries, cutoffHubQueries, ssQueries, mdsQueries and `SeatOverview`).
  A "range" over one college is that college's cut under another name.
- **College pages** show courses, seat-option and quota counts, counsellings, the fee bracket and a
  "your chance" box — no rank stat, no table, no rank FAQ (`collegeFaqs` answers "what rank do I need"
  with the counselling and quotas instead). Titles say "Admission … Fees, Seats & Chances", not "Cutoff".
  The PG directory has no "Best cut" and no rank sort (ordering colleges by their cut publishes the order).
- **The flow is `/neet-college-predictor` → `ChanceFinder`:** start (course, rank, category) → `ChanceInsight`
  (free report + blurred list) → `AuthFlow skipProfile` (OTP) → `ProfileWizard` (course-specific steps,
  saved per step, live "N options match") → `ChanceResults` + `CounsellingCTA`. MBBS/BDS ask gender, PwD,
  domicile, city, score, attempt, states, college types, budgets, seat types, guardian phone; PG adds MBBS
  college + state, internship, service quota, branches (≤5), bond. All in `users` and copied onto `leads`
  (migration 0029, `parseProfile` allow-lists every field), and the counsellor alert carries every one.
- `/api/predict` reads up to 2,500 seats server-side (`MAX_SCAN`) ordered by chance then tightest seat,
  drops misfiled dental/AYUSH names from MBBS, and only reports a fee spread when ≥30% of options publish one.
- Verified by `node scripts/verify_gate.mjs <url>` (33 checks) and `tests/gate|signed-in|crawler-spoof.spec.ts`.
- **The SEO middle path (same day, owner's choice): rank bands.** A college page answers "what is the
  cutoff" with a band — "≈ 15K–20K\*" (`rankBand` in `lib/chance.ts`, widening with the rank) — for the
  **general category on merit quotas only** (`GENERAL_CODES`, `isMeritQuota`; AIQ first), plus a trend in
  words. `lib/cutoffBands.ts` builds the rows, `CutoffBands` (college pages) and `BranchBands` (branch pages,
  general category only — any other category gets the sign-in prompt) render them, and `collegeFaqs` answers
  "What is the NEET UG/PG cutoff for X?" with the bands. Titles say "Cutoff 2026, Fees & Seats" again. OBC/
  SC/ST/EWS/PwD, NRI and management stay behind sign-in as chance words (since 2026-11-05 EWS/OBC/SC/ST are bands too —
  see "Decided by the owner, 2026-11-05"). Never print the rank behind a band.
- **The case for a counsellor:** `components/home/CounsellorEdge.tsx` (homepage, predictor, compact on
  college pages) — five facts counted live by `lib/counsellingFacts.ts` (share of seats that moved after
  round 1, number of counsellings, last-round-tighter seats, category and quota codes, 5×-fee colleges),
  "how students lose golden seats", and what the counsellors bring (all-India network, direct college
  contact — the team's own account of its work). Never replace a counted fact with a typed number.
- **Nudges — `components/engage/EngagementLayer.tsx`, mounted in SiteShell:** WhatsApp greeting (8 s,
  hours-aware 10 AM–10 PM IST, plus a desktop floating button), newest-alert toast (15 s, once per alert id),
  rank nudge (25 s, not on the predictor or for signed-in visitors) and an exit offer (desktop pointer
  leaving; phone after 60 s and half the page) that posts to `/api/leads` as "Exit offer (<path>)". One big
  nudge at a time, the rest queue 15 s behind; dismissals remembered in localStorage `ah_nudges_v1`; none on
  /login, /account, /admin. Events go to GA as `nudge_shown` / `nudge_click` / `nudge_dismissed`.
- **Trust/USP:** "15+ years of excellence" is the owner's figure (code and CMS updated from 12+ via
  `scripts/sql/years_15_2026_10_12.sql`); `components/home/TrustShield.tsx` (homepage + predictor) pairs it
  with things a parent can verify and six general signs of a fraud agent — facts about counselling, not
  promises about us.

### The rule for every data surface: Googlebot reads it, a visitor signs in (2026-09-26)

> **Superseded on 2026-10-12** by the section above — kept for the reasoning and history.

This replaces "a real slice free, the depth gated" (2026-09-22). That rule was a compromise forced by
a constraint that turned out not to be real: pages needed indexable content, a cached page is the same
for everybody, so some rows had to be public. The business objection to it is decisive and the user
made it — *"data open bhi na rahe otherwise candidates hume kyu puchenge"*. If the page answers the
question, nobody rings up.

**Google's paywalled-content markup resolves it.** Serving a crawler more than a visitor is cloaking —
and cloaking can remove a site from the index — *unless* the page declares the gate with
`isAccessibleForFree: false` and a `hasPart` naming the withheld section's CSS selector. Then it is a
paywall, which Google supports explicitly. So:

| Who | What they get |
|---|---|
| Verified Googlebot / Bingbot | every row, so the pages still rank for "MD radiology cutoff 2025" |
| A visitor with no session | counts, and **per-quota** rank and fee ranges. Zero seat rows |
| Signed in | every row |
| Anything claiming to be a crawler | nothing, unless the IP proves it |

| Surface | Free | Gated |
|---|---|---|
| Seat predictor | all four band counts; since 2026-10-11 the top 30 colleges reached (name, state, best band, seat-option count, PG branches) — never a closing rank or fee | every seat row |
| After Round 1 | both totals | every row |
| Per-college page (~3,500) | headline stats, fees, net over three years, the per-quota summary | every cutoff row |
| PG branch page (101) | seats/colleges/states/quotas + per-quota ranges | every seat row |
| NRI / management quota | the same summary, per level | every seat row |
| College directory | everything — rank bar, band chips, the whole list | nothing |

The directory stays open on purpose: a band is four buckets and cannot be turned back into the cutoff
table, and it is the hook that sends people to the predictor where the gate is.

**Three files, and none of them works without the others:**

- `src/lib/crawler.ts` — `isVerifiedCrawler()`. A user-agent is not evidence; `curl -A Googlebot` is
  one flag. A crawler is believed only when its IP is in the ranges Google and Bing publish (fetched,
  cached 24h) or reverse DNS resolves into their domains *and* forward DNS returns the same address.
  Fails closed on any error.
- `src/lib/paywall.ts` — `paywallJsonLd()` and `GATED_CLASS`. The declaration must name the selector the
  gated block actually uses; a typo silently turns a declared paywall back into undeclared cloaking.
  **Never ship the crawler half without this half.**
- `src/lib/depth.ts` — `canSeeDepth(request)` / `canSeeDepthServer()`. The single answer to "may this
  caller see rows": a session or a verified crawler. Separate from `userAuth.ts` so authentication does
  not depend on DNS, and because the dependency only makes sense one way.

**What a locked visitor sees instead** is `summariseSeats()` in `src/lib/seatSummary.ts`, rendered by
`src/components/seats/LockedSummary.tsx`: counts, and per quota a closing-rank range and a fee range.
Per quota rather than overall because a government seat closing at 2,130 and a management seat closing
at 2,20,761 are not two ends of one scale — that is the bug of 2026-09-25 and it would be the same bug
here. **The rank range and the fee range are printed in separate columns and never joined into a
sentence**, because within a quota both are still minima and maxima over different colleges.

It is a real answer — "NRI seats here run ₹18L to ₹1.2 Cr and stay open past rank 90,000" — that cannot
be turned back into a row. Which is exactly the point: it proves we have the data and leaves *which
college* to the conversation.

**The pages are `force-dynamic` now, and that is the cost.** The college, branch and quota pages were
`generateStaticParams` + ISR at 24h; one cached page cannot be two different answers, so the decision
has to be per request. Every query behind them is still `unstable_cache`d, so the database is not
re-read — what is paid per request is the render.

**The X-Forwarded-For trap, found by the verification script on its first run.** Caddy's
`reverse_proxy` *appends* the peer address, so a forged header arrives as
`66.249.66.1, <the real address>` and reading the **left-most** hop let a spoofed Googlebot through.
`clientIp()` takes the **right-most**. This only holds because Caddy is the only thing that can reach
the app — it binds `127.0.0.1`. Change that binding and the whole check stops meaning anything.

Verified by `node scripts/verify_gate.mjs <url>`: no seat-table markup for an anonymous visitor on six
pages, a spoofed UA and a forged forwarded-for chain both refused, `isAccessibleForFree:false` present
wherever the gated class is, the three depth APIs 401, the counts still served, and a verified session
seeing the full table.

The lesson generalises: **the gate is only as strong as the most generous page behind it.** A new page
that lists seats is a new hole unless it goes through `GatedSeatTable` or `LockedSummary`.

**The one cost of this, and the decision left open: bounce.** Somebody arrives from a search where
Google indexed the table and meets a gate. That is the normal cost of a paywall and the reason
publishers *meter* rather than hard-wall — Google's flexible-sampling guidance suggests 6–10 free
articles per user per month, and its whole point is that a first visit which converts beats a first
visit that leaves. A hard wall is what was asked for and is what is built. Metering would be a cookie
counting full views before the gate closes, entirely inside `canSeeDepthServer()`; nothing else would
change. Worth revisiting once there is enough Search Console data to see whether the gated pages hold
their position.

Google's own references: "Subscription and paywalled content" (structured data) and "Flexible sampling"
under Search Central. Both say the same thing — a paywall is fine, an undeclared one is cloaking.

**`/md-ms-india/fees` is gone**, 308 to the college list. It was a whole page for one number, and
that number — three years of stipend against the fee — is already on every college's own page, where
someone is standing when they actually ask what a seat costs. `listNetCost` in `cutoffQueries.ts` is
now unused and can go with it.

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

### Working on this repo — two traps that cost time

1. **Never run `next build` while `next dev` is running.** They share `.next`, and the dev server then throws
   `Cannot find module './NNNN.js'` or `Cannot read properties of undefined (reading 'call')` on unrelated
   pages. Fix: stop dev, `rm -rf .next`, restart. Both were chased as code bugs before this was understood.
2. **Bash heredocs mangle TypeScript.** Backticks and `${}` in a `sql` template get eaten. Write `.ts` files
   with the file tools, not `cat <<EOF`.

## Design system (rebuilt 2026-09-17)

Tokens live in `src/styles/base.css` under `:root` / `.dark`. **Never hardcode a colour in a component —
use the token classes**, so dark mode and future re-skins keep working.

| Token | Role |
|---|---|
| `primary` (#0891B2 = cyan-600) | All actions, links, active nav. `primary-soft` for tinted backgrounds, `primary-strong` for text on light |
| `secondary` (#22D3EE = cyan-400) | Gradient end-stop, highlights |
| `accent` (#15803D = green-700) | Success, WhatsApp, confirmation. `accent-soft` for its tint. Was #16A34A until 2026-11-12 — white on it was 3.35:1, so every WhatsApp button failed WCAG AA (PSI accessibility 96); now 5.07:1, 4.72:1 on `accent-soft`. Do not lighten it again |
| `signal-safe` / `signal-borderline` / `signal-stretch` | **Reserved for admission chance only.** Never decorative — colour is data here |
| `surface-1/2/3` | Three elevation levels, used instead of stacking shadows |

Utility classes in `src/styles/utilities.css`: `.tnum` (tabular figures — put on every rank/fee/seat number),
`.text-gradient-brand` and `.bg-gradient-brand` (the teal→cyan brand gradient), `.ambient-blob` (the drifting
background light), `.panel-glass`, `.card-lift`, `.bg-grid`, `.marquee-track`.
Shadows: `shadow-glow` / `shadow-glow-lg` (brand-tinted, for primary actions) and `shadow-lift` (neutral cards).

**Colour discipline:** the whole app was migrated off blue/indigo/violet/purple/pink onto
cyan (primary) + teal (depth) + emerald (accent). If you reach for `blue-*` or `violet-*`, you are off-brand —
the design brief explicitly rules out AI purple/pink gradients.

**Motion:** `src/components/ui/Reveal.tsx` wraps marketing sections for a single scroll reveal (once, never
replays). The hero runs one staggered entrance on load. Ambient blobs drift continuously. Everything is
switched off under `prefers-reduced-motion`, which `utilities.css` enforces globally — do not add an
animation that escapes that block.
- Contact details are centralised in `src/lib/constants.ts` (`CONTACT_INFO`) and overridden at runtime by the
  `contact_info` table via `useContactInfo`.
- `POST /api/leads` is `force-dynamic`, rate-limits 5 req/min per IP in memory, and fires a WhatsApp notification.
  The limiter is in memory, which is a real boundary now that the app is **one Node process** behind
  Caddy (verified: one PID in the service's cgroup). Run it as more than one process and it silently
  becomes per-process again.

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
to write unless the rows add up to MCC's printed totals; no college is named. **When MCC revises a round's vacancy list,
re-run it and redeploy**; a new round needs a new JSON and `components/reduction/RoundVacancy.tsx` pointed at it. The Round 3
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

## What the gate asks for (2026-09-28)

The gate had been earning phone numbers and almost nothing else. Of the six enquiries before this,
**four reached the counsellors as "Not given" with no rank**, so every call opened by asking a
stranger questions the website could have asked while they were still reading. The team needs the
same eight things every time: name, attempt, rank, branch, budget, domicile, category, MBBS college.

**Asking all eight at the gate would cost more enquiries than it gains detail.** The split is by what
the visitor gets back for answering, never by what we would like to know:

| Asked | Where | Why there |
|---|---|---|
| Name, phone | the gate | One field each. The name is now **required** — it was marked `optional`, which is how it became "Not given" |
| Rank, category, branch, domicile, budget | **`ProfileTuner`**, the moment the seats appear | Every one visibly narrows the list in front of them, so answering is the fastest route to a better answer rather than a toll on the way to it |
| Attempt, MBBS college | **`CounsellingCTA`** | Neither changes anything on screen. They tell a counsellor who they are talking to, so they are asked where the visitor is the one asking us for something |

**The mandatory step sits after the number is verified, not before it** (migration `0017`). Seven
fields on the first screen loses people who would have answered all seven once they were in, and an
abandoned form leaves nothing at all. So screen one is name and phone, and the questions a counsellor
cannot work without — rank, category, **several branches**, budget a year, budget in total — are the
last step before the seats appear. The number is recorded whatever happens next.

- **Branches are plural.** Nobody aims at one: somebody at rank 38,000 is weighing Radiology against
  Dermatology against Paediatrics, and a counsellor told only the first builds the wrong shortlist.
  `users.preferred_branches` is a real `text[]`, capped at five; `leads.preferred_branch` keeps the
  single column and receives the list joined with commas, because a lead is read by a person and both
  the admin screen and the CSV already render it.
- **Both budgets are asked, and the total is not multiplied.** Three years × the yearly figure is wrong
  often enough to matter — a deposit, a bond, hostel and city costs, and later years priced
  differently — and what a family can raise across three years is simply not three times what it can
  find this year. Every label says its unit; "₹15 lakh a year" and "₹15 lakh in total" are different
  answers and the difference is the whole decision.
- **Checked on the server, not only in the form.** The form validates so somebody is told what is wrong
  while looking at it; `parseProfile` decides what is stored, because a POST need not come from the
  form. A budget arrives as a **band id that is looked up**, so a client cannot hand itself a ceiling
  the seat query would trust; a rank outside 1–2,000,000 becomes null; branches must be strings, and
  are deduplicated, trimmed and capped rather than coerced. Verified against production: 13 checks,
  including `{"evil":1}` in the branch array being dropped rather than stored as `"[object Object]"`.
- **`sql` and arrays, the trap again.** Drizzle expands a JS array in a template into `$1, $2, …`, so
  `COALESCE(${arr}, col)` compiled to `COALESCE($1, $2, col)` — not a type error, just quietly the
  wrong statement, and branches were silently never stored. `textArray()` builds the literal in SQL.
  Same trap as `= ANY(${arr})` in the predictor.

- `src/lib/counsellingOptions.ts` — the choices and types, **no imports**. `counsellingProfile.ts` holds
  the queries and re-exports them. That split is not tidiness: importing the constants from the query
  module pulled the `postgres` driver into a client bundle and the build failed with
  `Can't resolve 'net'` — the **fourth** time in this codebase after `mediaService`,
  `documentCatalogue` and `branchSlug`.
- `POST /api/profile` saves to `users`, copies onto the enquiry, and alerts the counsellors. Migration
  `0016` adds the columns to both tables, and they are **deliberately two copies**: `users` is what the
  visitor says about themselves and changes; `leads` is what was true when they asked, and must not.
- **Saved after every answer, not at the end.** Somebody who answers three of five and closes the tab
  has still told us three things. `notify` is sent on the last step only — five questions must not be
  five WhatsApp messages about one person, which is how a team stops reading the alerts.
- **Never ask what is already known.** The tuner drops any question whose answer it was given: the
  predictor arrives with rank and category already typed, a branch page *is* a branch preference
  (`presetProfile`), and a returning visitor has the lot on their account.
- The alert now carries every field plus a `Still to ask:` line, because a counsellor who knows the
  budget is missing opens with it instead of finding out halfway through that the shortlist they have
  just read out is unaffordable.

**The counselling panel is the honest version of "you still need us".** It names four things published
closing ranks genuinely cannot answer — what order to fill, float or freeze, home-state versus All
India, which documents your state stops you on. That is true, it is the actual product, and it is the
opposite of the "95% accuracy" claims this site removed: it describes a limit rather than inventing a
certainty.

Verified end to end against production: four tuner answers then the counselling request took one
enquiry from 2 filled fields to 8, each step attaching to the same lead rather than creating a second
one, and `POST /api/profile` answers 401 without a session.

## Validation — one rule per field, shared by forms and routes (2026-10-06)

Three import-free modules, so a client form shows the same rule the server enforces (and the server
enforces it regardless — a POST need not come from the form):

| Module | Rule |
|---|---|
| `lib/phone.ts` | Indian mobile: 10 digits starting 6–9; `+91`, `91`, a leading `0`, spaces and dashes accepted. A wrong length is **refused, never trimmed** (the sign-in screen used `slice(-10)` and sent codes to strangers). Invented numbers (one digit ×8+, runs like 9876543210) refused. International only where a form opts in (`checkPhone(…, { allowInternational })` — NRI families), and only written with its `+code` |
| `lib/neetLimits.ts` | A rank is at most the number who **appeared**: NEET UG 2026 19,99,895, NEET PG 2026 2,65,960 — per level, not a flat 20 lakh. Score −180…720 (NEET PG went to 180 questions in 2026). `1.5 lakh`, decimals and minus signs refused with a reason. **Update the figures each cycle** — sources are in the file |
| `lib/formRules.ts` | Names in any script, no digits / links / emails, 2–60 chars; emails checked; free text tidied and capped |

Two forms had never sent anything: the NRI page's "Get Free Counselling" (no submit handler — the leads
table holds no NRI-page lead before this date) and the footer's newsletter box (now "Get updates on
WhatsApp"). The homepage's `InlineLeadForm` showed NEET UG students the PG form and an invented
"opportunity analysis" of MD specialities; its copy now follows `level` and the analysis is a link to the
predictor with the rank filled in. **A form is not finished until a test submission reaches the leads table.**

## The candidate document vault (2026-09-25)

Counselling asks for fourteen documents at reporting. They used to arrive over WhatsApp, mixed into
chat history, where nobody could tell whose set was complete. Now a signed-in candidate fills a
checklist at `/account/documents`, and `/admin/documents` shows them **grouped by person** — staff
are answering "can this one report?", which a flat list of everybody's files cannot answer.
`/admin/dashboard` carries the to-check count.

**The bytes are a `bytea` column, not a file** (migration `0015`). The first version wrote to
`/opt/admissionhands/uploads/documents`, which was covered by no backup at all — so a lost disk meant
every candidate's certificates were gone while the rows describing them survived. The nightly backup
(`deploy/oracle/backup.sh`) already dumps this database, so one store means one backup, and it is the one
that already exists and is already tested.

Three things fall out of that and each was a thing to get wrong: a row and its file can no longer
disagree (no orphan holding an identity document with nothing to say whose); there is no path, so
nothing to traverse and no filename to sanitise into one; and deploys stop mattering, which for a
release-directory layout is a hazard somebody has to remember every time they add a write.

The cost is size — a few GB per thousand candidates in the nightly dump. Deliberate: a slower backup
is a problem you can see coming, an unbacked-up directory is one you find out about once.

- **The bytes are encrypted at rest** — `src/lib/documentCrypto.ts`, AES-256-GCM, keyed from
  `DOCUMENT_KEY` in the box's 0600 env file. Sealed in the upload route, opened in the download route,
  nowhere else. The reason is the backup, not the database: a nightly dump is one 4 MB file that gets
  copied to a laptop while debugging or into a bucket during a migration, and access control does not
  travel with it. A blob carries an `AHD1` header, so a future re-key can tell sealed rows from plain
  ones. **A missing key refuses the upload with a 503** rather than storing an Aadhaar scan in the
  clear — the failure has to be visible, because a silently unencrypted vault is not discoverable.
  What it does not defend: root on the box can read the env file and decrypt everything. The key must
  live where the app runs; this protects the copy that leaves the machine.
- **Access control is `/api/documents/[id]`** and nothing else. Exactly two parties can read a
  document: the candidate it belongs to, and signed-in staff. Anyone else gets **404, not 403** —
  a 403 confirms it exists. Ownership is checked *before* `content` is selected, so a stranger's
  request never pulls 15 MB out of the database.
- Served `Content-Disposition: attachment` with `default-src 'none'; sandbox`. Rendering an upload
  inline would run script inside a mislabelled file in our own origin against a signed-in session.
- **Format comes from magic bytes**, never the filename or the declared type — both are supplied by
  whoever is uploading. A `.docx` is the one exception: every Office file and every zip share a
  header, so the declared type is consulted to tell them apart. It can only narrow, never widen.
- `content` is **never selected by the list endpoints**. Postgres leaves a TOASTed column alone
  unless asked for, so listing stays cheap however large the files are.
- `src/lib/documentCatalogue.ts` holds the fourteen types and has **no imports**, because both the
  student and admin screens are client components — `documents.ts` is server-only.

**Google Drive was built and then removed.** It mirrored each candidate into a named folder, and it
brought a Google Cloud project, an OAuth consent screen, a refresh token that expires silently if the
screen is left in Testing, and a second copy of every identity document somewhere with its own
sharing rules. One copy, one backup, one permission model was the better trade. If it is ever wanted
again, the commit is in the history — the reason it went is not that it did not work.

Verified by `node scripts/verify_documents.mjs <url>`: 19 checks, most of them about who *cannot*
read a document.

- **Heavy jobs run at night (2026-11-18, owner: "night like 01 or 03 am … lesser traffic"):** the Google index check
  (`/api/cron/index-status`) at 19:35 and 22:05 UTC (01:05 and 03:35 IST; was 09:05 and 21:05 IST), the related-links
  rebuild (`search-links`, re-reads every page) Sundays 20:17 UTC (Monday 01:47 IST), the NMC sync Sundays 21:45 UTC
  (Monday 03:15 IST, after the 02:45 IST backup). `/api/health` allows the index check 26 h between runs. Jobs timed for
  people stay put: the 10 AM digest, follow-ups in sending hours, the owner's outreach previews and hunt.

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

## One page skeleton — read before adding a block to any page (2026-11-13)

Owner: "SEO ke chakkar mai bhot sare patches, chije tukdo mai add ki thi … complete website & mobile site ko organise
kardo … SEO na bidge … inter linking na bigde". Measured first (31 templates at 390 and 1440px, scratchpad
`section_map_before.json`; the whole sitemap's tags and links in `crawl_before.json` — 3,650 pages, 0 broken, 119
orphans): most data pages ended with the same thing said two or three times — a Telegram round alert AND a Telegram
invite with the same heading, and three "talk to a counsellor" blocks (ExpertPlaybook, DataPageCounsel's card,
LeadCapture's band), plus a CtaBand on branch and college pages. The rule now:

- **A data page ends with `components/lead/DataPageEnd.tsx`**, placed right after its data and before its FAQ:
  Cite this → one Telegram box → the counsellor (the playbook + ONE card: `counsel` = the PG card with the quick form,
  or `lead` = the counsellor band where a page has no card) → the page's FAQ → (layout) searched questions, related
  searches, "More on" → footer. Pages that keep their own order (PG state, branch, choice filling, MBBS state) follow
  the same sequence by hand.
- **One Telegram box per page.** `TelegramJoin unlessRound` steps aside while the round cue is set on a page that also
  carries `TelegramRoundAlert` (which shows only while a NEET PG result is next). `DataPageEnd` does this itself.
- **At most two counsellor blocks, side by side in one place** (the playbook + one card). No CtaBand after them; the
  college templates' closing CtaBand is gone too (the Ask box, playbook and CounsellorEdge already carry WhatsApp,
  call and the form). Service pages (/counselling/…) and the low-score landing page are the exception: there the
  counsellor IS the content.
- **Nothing hidden, no link lost**: only repeated CTA blocks were merged; every section with information stays, and
  links that lived inside a moved block moved with it. Long link lists use `components/colleges/CollegeLinkGroups`
  (grouped by type, names running on with "·" on a phone, columns from `sm`) — the PG state page's ~200 college cards
  were 18,500px on a phone.
- Check a change with `scripts/tmp/harness/section_map.mjs <base> <out.json> [paths]` (sections, CTA counts, links)
  and, after the deploy, the whole-site crawl copy that keeps links (`scripts/tmp/harness/seo_crawl_links.mjs`):
  orphans and broken links must not go up.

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

## The state PG fee PDF on WhatsApp (2026-11-11; spec `D:/Admisson Hands/seo_data/research_2026_11/lead_magnet_pdf.md`)

- **Flow:** a page's button (`components/lead/FeePdfCta.tsx`, shown only for a state with a built PDF) opens WhatsApp on
  the **official number** (`site.fee_pdf.number`, 917023081792 — the only number whose replies the site can send by Meta's
  API) with "Send me the <State> PG fee & stipend PDF (ref MH-PDF)" typed. The student sends it; `/api/whatsapp/cloud`
  records it and calls `handlePdfMessage` (`lib/waPdf.ts`), which replies in the same chat with the PDF (a document by
  link, `/api/wa-pdf/<token>`) and a menu: *1* counsellor call (lead flagged, team alerted), *2* another state, *YES*
  fee updates (`wa_optins`), *STOP*. The student wrote first, so every reply is a free-form message inside the 24-hour
  window — no template. A first request creates a lead ("WhatsApp PDF — <State> PG fees"); **every PDF sent alerts the team**
  (+91 92206 26002 and the staff list: number, WhatsApp name, the state, earlier states taken, new lead or lead #) and marks
  an existing lead unread with a note (owner, 2026-11-11: "kis number ne kaha ka data li hai… follow up/connect karke").
- **Guard rails:** only a message asking for a PDF (ref code or the word "pdf"), or a menu reply / state name from someone
  sent a PDF in the last 7 days, is answered; each inbound message once (`wa_pdf_events`); 3 PDFs a number a day, 300
  site-wide; Cloud API only, never the WAHA gateway. No outbound message to anyone who has not written in the last 24
  hours. **A YES gets a fee update (same day, owner: "I permit you")**: when a state's PDF is rebuilt with a later
  `data_date` than the copy a student took, the hourly follow-up run (`lib/waPdfUpdates.ts`, 10 AM–9 PM IST, once
  per student per build in `wa_pdf_updates`, migration 0062, ≤200 a day) sends the MARKETING template
  `ah_fee_pdf_update` (submitted 2026-11-11, id 1650239883271856; `node --env-file=.env.local
  scripts/wa_fee_update_template.mjs --status`). Nothing goes until Meta approves it. It carries no file: its quick
  replies come back as taps — "Send the new PDF" (payload `(ref MH-PDF)`) gets the PDF in the window the tap
  opened, "Stop updates" withdraws the opt-in (STOP works for any live opt-in, however old). The 10 AM digest
  carries the day's PDF tally (PDFs, numbers, states, calls asked, YES).
- **The PDF is a 3-page brochure, not a data dump (v2, owner 2026-11-11: "kafi detailed information… logo sahi nhi… counsellor
  ke bare mai unchi baate… contact highlighted… marketing lines")**: the real logo (`public/logo.png`) and brand navy/mint;
  page 1 the team's own figures, why families choose us and a large contact box; page 2 the state at a glance (fee by kind
  of seat, stipend, bond — group figures) with the college-wise list offered through a counsellor; page 3 what Expert
  Counselling gives, the counsellor (`site.reviewer`), the four steps and the call to action. Contact on every page and in
  the footer. Strong but true: no promised seat, no invented student.
- **Building the PDFs** (migration 0061: `lead_pdfs`, `wa_optins`, `wa_pdf_events`): `npx tsx --tsconfig
  scripts/pdf/tsconfig.json --env-file=.env.local scripts/pdf/build_fee_pdfs.ts --states <slugs> [--out <dir>] [--apply]`
  — the same live data as the state fee pages (official 2026-27 notices first), the stipend and bond pages; cover with
  bands, stipend and bond cards and the "ask before you pay" box (page 1 stands alone), fees college by college, stipend
  and bond tables, "where a counsellor helps", sources; the caveat on every page footer. `--apply` stores it and switches
  the state's older PDF off. Built 2026-11-11: Maharashtra, Karnataka, Rajasthan, Tamil Nadu, Madhya Pradesh. **Re-run
  after a fee, stipend or bond import.** Placed on PG state, fee state, stipend state, `/counselling/neet-pg/<state>` and
  city pages; every state's button on `/neet-pg-fees-pdf`. Words: Admin → Content → "Site: PG fee PDF on WhatsApp".

## The OCR bridge for the AH tool (2026-11-11)

zyn-3c asked for OCR on public notices (its poster bot checks every date against the notice's real text); the owner, here:
"haan OCR de do lekin public url etc par expose na ho sirf secret tarike se encrypted bridge". `lib/ocrBridge.ts`,
`POST /api/bridge/ocr`, reference client `scripts/ocr_bridge_client.mjs`.
- **Google Cloud Vision** (enabled on admissionhands-seo-1008 that day), DOCUMENT_TEXT_DETECTION, called as the site's own
  service account (`lib/google.ts`, scope cloud-vision) — no new key. **No language hint by default**: Vision detects the
  script, and read Kannada, Tamil, Telugu, Gujarati, Marathi, Bengali, Malayalam, Punjabi, Hindi and English exactly in a
  test (Odia: one look-alike letter, ୱ↔ଵ; dates exact); the caller may pass `langs`. PDF: `files:annotate`, ≤5 pages.
- **Hidden:** every method, every address not in `ocr.bridge.allow_ips` (default the AH tool's server, 130.210.53.166 —
  the address the edge vouches for) and every request not sealed with the key gets a bare 404. Request and answer are
  AES-256-GCM under HKDF-SHA256(`counselor.sync_key`, salt "admissionhands-ocr-bridge", info "v1"); the key is never sent,
  Cloudflare sees ciphertext; timestamp ±5 min and a one-time nonce stop replays. Wire format in the file's header.
- **Limits:** 900 pages a calendar month (`ocr.bridge.used`; Vision's free tier is 1,000 units and the project is billed
  to a trial — never spend), 10 calls a minute, 15 MB. The document and its text are never stored or logged.
- Switch off: `ocr.bridge.enabled` = "false".

## Outreach email, approved on Telegram (2026-11-10)

Owner: "email bhi auto bhejne ka banao… telegram ke through approval and preview and send and changes… I permit you".
`lib/outreach.ts` + `lib/mailer.ts` (nodemailer 10.2.1 — ≤10.1.3 has SMTP-injection advisories) + `lib/telegramBot.ts`,
table `outreach_emails` (migration 0050, raw SQL), Admin → Outreach (the card above the kit).

- **Mailbox:** gulshantomar@admissionhands.com through **smtp.nevtan.com:465** (the domain's MX; `mail.nevtan.com` is only
  the webmail and answers 443 alone — tested from this PC and the server). Password write-only in `integrations`
  (`email.smtp.pass`), pasted by the owner.
- **The site's own Telegram bot** (made by the owner with @BotFather; token write-only). "Link Telegram" sets the webhook
  `/api/telegram/webhook` with a secret header and shows a one-time `t.me/<bot>?start=<code>` link; only the chat that
  sends that code counts, every other chat is ignored.
- **Flow:** a person adds a target (an address from the organisation's own public page). Its draft is written from live
  figures (stipend by state, the bond with its "as listed" caveat), never typed numbers. Daily 05:35 UTC
  (`/api/cron/outreach`, heartbeat `outreach`), drafts and due follow-ups go to Telegram up to the daily cap (default 10,
  max 20) less today's sends. Send / Skip / Opted out; a reply to a preview replaces its text ("Subject: …" first line
  replaces the subject). Send claims the row atomically (`status = 'sending'`), so a double tap sends once. One row per
  address ever (unique on lower(email)).
- **Cadence and replies (migration 0051, same day — owner: "twice a week max… jiska response aa jaye wo ruk jaye"):** at
  most three emails per address (`MAX_EMAILS`), at least three days apart (`GAP_DAYS` — so never more than two a week),
  each on the owner's Send. Hourly `/api/cron/outreach-inbox` (minute 47, heartbeat `outreach-inbox`, `lib/mailInbox.ts`)
  reads the INBOX over IMAP (smtp.nevtan.com:993, same login; cursor `outreach.imap_uid`): a message from the address, or
  from the same organisation's domain unless it is a free mail service, marks it `replied`; a delivery failure naming it
  marks it `bounced`. Both stop it for good and tell the owner on Telegram. The signature puts "Phone / WhatsApp: +91 92206
  26002" on its own line (one line "site · number" came out badly in mail apps).
- **Finding addresses (migration 0052, `lib/outreachDiscover.ts`):** `outreach_sources` (Admin → Outreach "Websites to
  find emails on"); weekly `/api/cron/outreach-discover` (Tuesdays 05:50 UTC) reads each site's own home + up to four
  contact/about/team/editorial pages at most monthly, robots.txt respected, honest user agent, and adds at most two of the
  organisation's own published addresses as drafts (never role addresses like privacy/careers/sales/no-reply). Drafts
  still wait for Send.
- **Three runs a day, AI-judged, more than the stipend (2026-11-13, owner: "daily 3 times run karo… extensive search…
  AI use karo… blogs dekhe… stipend ke alaawa ranking trend ya data se jo bhi").** Server crontab: discovery 03:50, 09:50,
  15:50 UTC and previews 04:05, 10:05, 16:05 UTC (09:20/09:35, 15:20/15:35, 21:20/21:35 IST). `findNewSites` runs six of
  30 searches a run (reporters, blogs, associations, forums, Hindi; India-boosted, news/blogs from the last month) and
  one Gemini call judges the new hosts — relevant or not (government, coaching sellers, agents, hospitals, foreign sites
  and counselling competitors are not), kind (journalist / blogger / association / forum) and `topic`
  (migration 0063). Contact reading also opens write-for-us / contribute pages. **Pitch angles** (`lib/outreachAngles.ts`,
  all live data, group figures or counts only): `trend` (MCC's running round against the same round last year, clinical
  branches, AIQ open), `seats` (MCC's added seats), `colleges` (NMC's new MBBS colleges), `fees` (private and deemed PG
  fee middles), `stipend` (associations always; the old pitch). A site's topic picks its first angle; a follow-up offers
  a different angle instead of repeating the note. Tavily: `DISCOVER_PER_DAY` (18) is reserved beside the hunt's share.
- **Daily hunt (migration 0052, `lib/hunt.ts`):** Reddit refuses automated reading from servers (403/429; its Data API
  needs approval for commercial use) — and faking a browser to get past that is not done. So the questions come from
  Search Console: daily `/api/cron/hunt` (06:05 UTC) takes the week's searched questions that land on our pages, one
  item per page, each with an answer built from that page's own first line or meta description (live figures) plus its
  link and a disclosure line, and Quora / Reddit / Google search links. The owner posts by hand and records the link
  (Admin → Outreach → Daily hunt; Telegram ping). Reddit/Quora links are nofollow — the gain is readers and mentions.
- **Tavily web search (`lib/webSearch.ts`, owner's two accounts):** keys `search.tavily.key` and `search.tavily.key2`
  (write-only, Admin → Outreach), each with a monthly budget of 900 basic searches (1,000 free each, no card) — the first
  key with room is used, so neither reaches pay-as-you-go. With both keys the daily hunt runs 24 searches (Reddit/Quora
  only, the open web minus competitors, Hindi and English queries, and a quarter inside forums found earlier) and
  `findNewSites()` (twice a week, Tue/Fri 05:50 UTC with discovery) adds up to 10 new forums, communities and sites,
  flagging forums `is_forum` so the hunt searches inside them.
- **Asked for and not built:** auto-posting answers with links on Reddit, forums or other sites' article sections —
  automated promotional posting is spam under Reddit's rules and a link scheme under Google's; drafts for a person to
  post are the line.
- **Data posts for the owner to post himself (2026-11-13, owner: "stipend + alag alag muddo ko hum khud bhi reddit quora
  etc par post kar sakte").** `lib/socialPosts.ts`: one topic a day in rotation (trend, seats, colleges, fees, stipend —
  the outreach angles plus the stipend hub), written per platform: Reddit (title, body, its own source line, disclosure),
  Quora (two questions to answer + the answer), an X thread, LinkedIn, our Telegram channel. Sent to the owner's
  Telegram after the daily hunt (06:05 UTC); `/posts [topic]` in the bot's chat asks for one any time. Never posted by code.
  Also **Admin → Outreach → Data posts** (`components/admin/DataPosts.tsx`, `allPacks()`; owner: "post mujhe admin mai do, whi se
  copy paste karunga"): every topic, today's first and open, a Copy button per part (Reddit title/post, Quora answer + its
  questions, each X thread part, LinkedIn, Telegram) and links to where each goes.
- **Sent folder:** SMTP sends do not land in the mailbox's Sent on this server, so `sendMail` builds the message once
  (nodemailer MailComposer), sends those bytes and appends the same bytes over IMAP to the folder flagged `Sent`.
  **2026-11-12:** the owner's NevTan Mail web view showed "Nothing in Sent" while IMAP's `Sent` (\Sent) held 4 messages —
  today's four; the 10 Nov sends were before the append. Each append's result is now in `email.imap.last_append`
  (folder, uid or error) and the folders with counts in `email.imap.folders`, written by the hourly check. If the web view
  still shows nothing, it is not reading that IMAP folder — check it in any IMAP client (Thunderbird, phone mail app).
- **The hourly reply check hung for hours** (2026-11-12): one `UID FETCH n:*` stopped answering. It now searches UIDs and
  reads one message at a time (15 s each, skipped and counted if the server holds back), every IMAP step time-limited
  (`imapTimeout` in lib/mailer.ts). A **delay notice** ("Delayed Mail (still being retried)") is not a bounce — it had
  marked both MediQuorum addresses bounced; only a final failure stops an address.
- **Never:** send without the owner's Send, ask for a link in exchange for anything, or add addresses scraped in bulk.
- **Answers the hunt writes (`lib/huntAnswers.ts`, same day — owner's model answer: AIIMS New Delhi's resident pay, "aise
  detailed answers… signup wala etc bhi rehna chaiye").** Shape: the answer first, the figures that make it, "Check these before
  you accept the seat", Source, one comparison, "The full … is free and needs no sign-up: <url>" (said only of open pages; the
  predictor gets its own line), the disclosure and the signature — all wording in Admin → Content "Outreach: answers the daily
  hunt writes". Order: the owner's **Saved answers** (`hunt_library`, migration 0053; "aiims, stipend | salary" = commas AND,
  `|` OR; matched word for word) → a builder for what the question asks (a PG college's stipend/fee/bond, a state's stipend,
  India's stipend, bond by state, marks → rank, a clinical branch's cut, low score clinical, seats/statistics, choice-filling
  rules, deemed/private fees) → the landing page's first line. No LLM. A bond / seat-leaving figure carries the
  `pg_seat_terms` caveat once, in the Source line; rank figures are group figures (3+ colleges); never a college's closing
  rank. Admin → Outreach → Daily hunt: "Write an answer for a question", Rewrite, Save as my answer, and the Saved answers
  list; the Telegram bot answers `/answer <question>` in the owner's chat. Test offline:
  `npx tsx --tsconfig scripts/tmp/harness/tsconfig.json --env-file=.env.local scripts/tmp/harness/ask.ts "<question>"`
  (the harness shims `next/cache`; scripts/tmp is git-excluded).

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

## The competitive review's week: title test, quick form, taps, datasets, new pages (2026-11-11, second release)

Owner: "itne pending task complete karo" (Meta's Conversions API token comes later — the owner generates it).

- **Title test on MD/MS college pages** (`lib/titleTest.ts`): a hash of the slug puts each page in "control" (title as
  before, untouched) or "figures" (`figureTails` in `collegeSnippet.ts` leads with a figure the page prints: the lowest
  2026-27 notice fee "PG Fees from ₹40,900", the stipend "PG Stipend ₹1.01 L/Month" — "up to" when seats differ — the
  NIRF rank, or 10+ seats). DNB and MBBS pages are not in it. Started 2026-11-11; Admin → Search research → "Title test"
  (`lib/titleTestReport.ts`) compares the halves' CTR before and from a week after, as a difference in differences;
  **decide after 21 days of after-data (~9 Dec)**: adopt the winner in `collegeTitle` and delete the test, or set `on`
  false. Do not change the PG college title code while it runs — both halves would move and the test is void.
  **Decided 2026-12-11:** figure-first titles for every MD/MS page (CTR lift +3.4% DiD; median page CTR +12% against −14%
  for the control; the figures half lost less position). On from `TITLE_TEST.adoptFrom` = 29 Dec 2026, so the switch does
  not land inside Google's December 2026 core update (began ~10 Dec) — move the date if the update is still rolling out.
- **Quick PG enquiry** (`components/lead/QuickPgForm.tsx`, `QuickAsk.tsx`): name, mobile, NEET PG rank (optional) →
  `/api/leads` (level pg, source "Quick form — <college or topic> (<path>)"). On PG college pages after the cut off bands
  with "Ask on WhatsApp" prefilled with the college's name; under the counsellor card of every `DataPageCounsel` page
  (branch, branch × state, PG state, stipend, fees, cutoff, marks vs rank, choice filling, MD vs DNB, updates). Words:
  "Site: quick PG enquiry".
- **Taps by page** (migration 0057 `cta_taps`, `POST /api/tap`, Admin → Taps by page): ClickTracker beacons every
  WhatsApp, call and Telegram tap — IST day, page path **without its query string**, kind, placement, a count. Nothing
  about the person or the number.
- **Dataset markup on the data pages** (`components/seo/PageDatasets.tsx`, `datasetLd()` / `DATASET_PAGES` in
  `lib/openData.ts`): the /data descriptions on the page each table comes from, dated by the page's data date, licence
  only on the CC BY tables. Not on the bond page (a compilation — the no-CiteThis rule).
- **`/how-we-check-data`** — sources, checks, what we never publish, corrections. Linked from every "Reviewed by" line
  (`site.reviewer.method`). Standards only, never mechanics (the 2026-10-21 rule). Org node carries
  `publishingPrinciples` and `correctionsPolicy`.
- **`/mbbs-india/new-medical-colleges`** (`lib/newColleges.ts`): NMC's register, MBBS courses whose inception year is the
  latest — 36 colleges, 3,500 seats for 2026-27 (8 govt) — with the LoP date NMC prints, state, university, our page;
  the year before and colleges that raised intake. The address has no year; next year's list takes it over.
- **`/md-vs-dnb`** (`lib/mdVsDnb.ts`): MCC's matrix (MD/MS 25,841 · DNB 9,401 at 1,487 hospitals in 2026), the latest
  round's last Open rank per branch on each side (the round pages' 3+ college figures, paired by `branchKey`) with the
  score, and DNB vs AIQ stipend/fee medians from `pg_seat_terms` with its caveat.
- **`/neet-counselling-updates`** (`getHubNotices` in `lib/stateNotices.ts`): MCC, NBEMS, NMC and every state's notices
  from the last 75 days on one page, PG and UG, deduplicated by link and by wording; linked from every StateNotices block.
  One page, never a page per notice.
- Menu rows for the three pages: `scripts/sql/nav_new_pages_2026_11_11.sql` (after the release).
- **Two regexes had held a backspace character instead of `\b` since 2026-11-05** (written through a Python heredoc):
  the PG state page's main-quota pick (`\bAIQ\b`) and the Siddha course label (`\bsiddha\b`). Fixed. After writing code
  through a script, `grep -rln $'\x08' src` must find only the two PNG icons.
- `/neet-pg-cutoff` weighs 518 KB of HTML (55 KB with Brotli); about half is the App Router's flight payload repeating
  the server tree. PSI mobile 91/100/95 (re-measured the same day), so it was left alone.
- **Hero images fetch with `fetchPriority="high"`** (img and its preload): PSI mobile on a PG college page scored 71–80
  with LCP 4.9–6.4 s on the campus photo and "fetchpriority=high should be applied to the image preload request". A new
  hero `<Image priority>` takes `fetchPriority="high"` too (Next 15's preload only carries it when the prop is given).
- **The real cause: every AVIF went out unoptimised from 9 to 11 Nov.** Next 15.5.29 passes an AVIF source through
  untouched unless sharp reports libheif ≥ 1.23.2 (`canDecodeAvif` in next/dist/server/image-optimizer.js). sharp reads
  that from `@img/sharp-libvips-<platform>/versions.json`, which Next's file tracing leaves out of `.next/standalone`, so
  on the server `sharp.versions` had no `heif` and every college/hero photo reached phones at full size (118 KB where a
  640px WebP is 40 KB) — the same file at every width, `content-type: image/avif`. `deploy_oracle.sh` now copies
  versions.json into the release and **refuses a release whose sharp reports no libheif**. After it went live: the
  cached `.avif` files in `/opt/admissionhands/next-cache` were deleted (255) and Cloudflare purged with `--everything`
  (a prefix purge left some widths stale). Check after any Next or sharp upgrade: one `/_next/image?url=…avif&w=640` and
  `&w=828` must differ in size and say `image/webp`.
- **Search research v2 — hourly** (owner: "weekly nhi hourly review lagao abhi build kar raha hu… bot ko smart banao"):
  `lib/serpSuggest.ts` asks Google's and Bing's public autocomplete (from the Mumbai server, honest user agent, 8 seeds an
  hour, least recently asked first) about states × intents, branches × intents and English/Hinglish question heads; real
  searches land in `serp_suggest` (migration 0058, also `serp_seeds`). `lib/serpResearch.ts` runs hourly (crontab `50 * * *
  *`): `allowance()` keeps the daily hunt's Tavily share and spends the rest of the month front-loaded, at most 6 an hour;
  half Search Console queries at #3–20, half autocomplete searches we are not shown for. Per search: landing (Search
  Console's page, the closest sitemap page of the same level, or a hub by kind of question — `HUBS`), title gap (only where
  Google shows that page), figures with their sites and confidence (official = gov.in/nic.in/NMC/NBEMS/MCC/NIRF, agreed = 2+
  sites, single), the long-search H2 advice (5+ words with a question word, from the owner's reels), priority. Telegram review
  each hour 08:00–23:00 IST (`digest()`, the night's wait for the morning); `serp.digest` = `weekly` (integrations) moves it to
  Monday 09:00, `off` stops it. Figures found are leads — verify against the official source before a page prints them.
- **Broader, aimed at the season (2026-11-28, owner: "bot ka research broader and more aggressive and targeted kardo… path se
  bhatak raha hai").** Found: research had ~12 Tavily searches a day (studied 9 on the 28th) while the daily hunt took 24 a day
  and had 624 drafts nobody posted; Search Console picks skipped the relevance filters (hospital names, a BAMS stipend, a 2024
  stray list were studied); seeds still said Round 2. Now: `HUNT_PER_DAY` 8 (lib/serpResearch.ts) and the hunt 3 web searches
  a key (lib/hunt.ts), research's hourly cap 8, autocomplete 24 seeds an hour with the season's first (`PG_SEASON`,
  `SEASON_FIRST` in lib/serpSuggest.ts: round 3, stray, mop-up, special stray, cut off reduction, 2027 — **move these with the
  season**); Search Console picks pass `worthStudying` and must ask something (`ASKS`), ranked by `worth` = impressions × 2
  for a deciding word (`INTENT`: round, result, cut off, fees, stipend, bond, quota, counsellor…) × 1.5 in season (`SEASON`)
  × 1.3 at #4–10; suggestions sorted season → intent → times seen; an odd slot alternates suggestion / Search Console by hour.
  If the hunt's drafts start being posted again, give it its searches back (HUNT_PER_DAY, PER_DAY_WEB). **A spent month
  (1,696 of 1,800 used by 28 Nov) stops only the studying**: until that day the run returned before answering Search
  Console's searches from our own data and before `rehomeSearchFaqs`, both of which cost no search (it bit on 27–28 Nov,
  when the old 30-a-day reserve passed what was left: 2 answers placed on the 27th).
- **Google's December 2026 core update** was pre-announced (Search Central, late Nov 2026). Any before/after measured across
  it — the bot answers' effect (17–23 Nov sat in the November update), the PG title test (decide ~9 Dec) — compares two
  algorithms as well as two versions of a page: read the control group's move first, and avoid template-wide changes to
  titles or descriptions while it rolls out.
- **"Positions are falling" — read like-for-like first (2026-12-02).** GSC's average-position line rose from ~6.2 to 7.4–8.4
  at the end of November while clicks held ~700–1,050 a day. Two things moved it: impressions on new, deeper searches
  (47k → 66k a day; the cut off reduction surge alone ~7k at #7) and a sitewide 3-day dip, 28–30 Nov, in every page family
  at once (pages ranked every day since 9 Nov: ~6.1 on 27 Nov → 7.5 / 8.3 / 7.5 → 6.2 on 1 Dec), with no server error and
  no change of ours that touched every family — Google's side. `scripts/tmp/gsc_daily_like.mjs <start> <end>` (pages
  ranked every day, fixed weights), `gsc_family_daily.mjs`, `gsc_page_pos.mjs <A1> <A2> <B1> <B2>`, `gsc_pos_decompose.mjs`
  (same query×page vs new vs gone) answer it in a minute; never act on the raw average alone.
- **An official answer about another year stays off the page (2026-12-02).** The cut off reduction page's searched-question
  block showed 2023's zero percentile under "NEET PG cutoff reduction" and NBEMS's 2025 reduction under "NEET PG reduced
  cut off 2026", which reads as if 2026's had been cut. `wrongYear()` in lib/officialAnswer.ts: a search naming a year needs
  that year in the answer, one naming none takes no answer whose newest year is older than last year, and a year that is
  only part of a date ("13.01.2026", "13 January 2026") does not count. Applied when the answer is made and on render
  (5 hidden, all on that page). Test: `scripts/tmp/harness/wrong_year_check.ts`.
- **WhatsApp PDF lead notes failed for three weeks (fixed 2026-12-02).** `concat_ws` takes VARIADIC "any", so Postgres could
  not type a bare parameter: every PDF request or "1" reply from a student already on the leads list threw in
  `waPdf.noteLead` and skipped the team's alert (15 times since 11 Nov, 8 of them a student asking for a call). The note is
  `::text` now (waPdf.ts, waReplies.ts); the 15 missed notes were added to their 12 leads, marked "[recovered 2 Dec]". Any
  parameter passed to `concat_ws`, `concat`, `format` or `json_build_object` needs a cast.
- **The bot implements, not only advises — search answers on our pages** (owner: "review to ara hai lekin usko hum
  website mai kese implement + target karenge… implementation bhi to chaiye"). `lib/searchFaq.ts` + `search_faqs`
  (migration 0059): a real search a page is shown for (Search Console's page) or the hub autocomplete points to goes on
  that page as an H3 in the searcher's words under "Questions people ask" (`components/seo/SearchFaqs.tsx`, root layout),
  answered in its first sentence by a data builder (`draftFor` in `lib/huntAnswers.ts` — the hunt's builders, without
  the forum link and signature). **Only the question is stored; the answer is rebuilt from live data on render**, and a
  question whose builder stops answering disappears. Guards learnt on the first batch: a search naming a state or a branch
  only when the builder reads that state/branch (India's seat total was about to answer "md nuclear medicine seats in
  india"); one answer per builder per page (three stipend searches gave the same text three times); ≤6 a page, ≤5 an
  hour; no builder, no answer — never a page's first line. Each hour it answers studied searches and, without Tavily,
  Search Console queries at #3–20. Telegram's review leads with "Done on the site"; Admin → Search research lists them
  with Remove / Put back. No FAQPage markup (many pages carry one already). Wider coverage = more builders in huntAnswers.
- **…and from official pages when our data has no answer** (owner: "jinka result nhi hai hamare DB mai unka MCC ya
  authorised bodies ke website se… dhundke verify karke laga sakte hai… Gemini"; "middle model… 4 gemini keys hai to rotate"):
  `lib/officialAnswer.ts` — one Tavily search limited to official sites (zynNotices `officialLink`: *.gov.in, *.nic.in,
  NBEMS, NMC, the alert feed's boards) with the pages' text → Gemini (`lib/gemini.ts`: `gemini-flash-latest`, never
  Flash-Lite or Pro; the owner's keys in Admin → Outreach, `ai.gemini.keys`, up to 4, used in turn, a 429 key skipped; 60
  calls a day) answers from that text alone → **the code rejects it unless the page is official, every figure in the answer
  is in that page's text, and it has no college's closing rank, promise or donation talk**. Stored in `search_faqs`
  (migration 0060: answer, source_url, as_of, checked_on), shown 45 days then re-checked; a miss (`status = 'none'`) is
  retried after 30 days; a staff "Remove" stays removed. At most 2 tries an hour. The page links the official source.
  Claude never looks for or handles the keys — the owner pastes them. The Gemini box is a visible textarea (one key per
  line; commas, spaces or new lines all separate), Save says how many were saved, and **"Test Gemini keys"** reports each as
  works / refused from a free metadata request (`testGeminiKeys` in lib/gemini.ts) — never the key itself. On 2026-11-11 the
  first attempt had saved nothing (`ai.gemini.keys` absent) and the screen had said so only in a hint. The second refused the owner's keys at the old "AIza…" shape check, with the error at the top of a
  long page: keys are now any one word of 30–200 letters/digits/._- (`lib/geminiKeys.ts`, form and route alike), Google's test
  is the real check and runs by itself after a save, and the settings card's messages show under its buttons.
- **"<state> neet pg website" searches** (owner: "jaise mai search karta hu JK neet pg website… city state college
  university etc"): `authoritySite` in lib/huntAnswers.ts names the state's counselling site — PG: the page the owner
  approved in Zyn for that state's notices (newest), else `state_authorities` with scope "UG and PG"; UG: `state_authorities`,
  else the state board in the alert feed — with its three latest notices and MCC for the AIQ seats; no state or "mcc" →
  NBEMS/NTA for the exam and MCC for counselling. A held Zyn notice (Tripura) is not used. The answer goes on the state's
  counselling page unless Google shows the search on another page of that state. `STATE_ALIAS` reads short names (jk, j&k,
  mh, hp…), misspellings and the authorities themselves (kea, bopee, bfuhs, centac…), compared by `stateKey` — "jk" had
  matched nothing, because the alias said "Jammu & Kashmir" and our list says "Jammu and Kashmir". Research seeds (732):
  short state names, every state × "counselling website", the authorities and health universities, 20 cities, 45 colleges
  searched most; 12 an hour; suggestions about nursing, pharmacy, AYUSH, engineering or jobs are dropped.
- **Branch searches as typed (`lib/huntBranch.ts`, same day; owner with "Neet pG 2026 MD radio cut off": "half name full
  name… year round wise… college ki branch ki + college round ki, State +… edge cases").** `BRANCH_WORDS` reads short and
  full names (radio/rd/radiology, derma/dvl/skin, obg/gynae, ortho, peds/paeds, anaes, eye, chest/pulmo, psm…; named
  "… medicine" branches before general medicine), `roundIn` (round 2, r2, 2nd round, stray, mop up), `yearIn`, `categoryIn`
  ("general surgery" is a branch, not the general category), the seat family (dnb, deemed/management/paid). Builders:
  `branchRound` (MCC's round result: last rank per category over 3+ colleges, score, other rounds, last year's same
  round; a round not out says so and gives the latest), `branchState` (MCC's AIQ in that state's colleges + the state's own
  round, 3+ colleges; **no fee figures** — a listing's whole-course or dollar fee read as "a year" said ₹90 L for Rajasthan),
  `collegeBranch` (the college page's own bands; a college named is answered with its bands or not at all — a deemed
  university has no public band, so "kmc manipal radiology cut off" gets no answer rather than the national figure),
  `roundOverall` ("neet pg 2026 round 2 cut off": the clinical branches side by side). **AIIMS, JIPMER, PGIMER, NIMHANS,
  SCTIMST cut-off searches get nothing** (INI-CET, not NEET PG). Cities map to their state in `STATE_ALIAS` (jaipur →
  Rajasthan); a search whose leftover words are only a place is never read as a college. College initials:
  `COLLEGE_ACRONYM` (kgmu, mamc, kmc, sgpgi, bmcri, kem/gsmc…), as our names spell them. Seeds: 1,021 (branch typed ×
  year/round, top branches × 12 states and × category, 24 colleges × branch/round); 16 an hour. QA list:
  `scripts/tmp/harness/branch_try.ts`.
- **Gemini model (same day, owner: "sahi model set kardo + rotation… gemini 3 flash?"):** `gemini-3.6-flash`, fallback
  `gemini-3.8-flash` (`MODELS` in lib/gemini.ts). `gemini-3-flash-preview` is a preview whose replacement Google names as
  3.6-flash; on the owner's keys 3.6 answered in ~2 s, 3.8 in 108 s. Gemini 3 settings per Google: temperature left at
  default (below 1.0 can loop), `thinkingLevel: "low"`. Rotation: next key each call; 429 rests that key 15 min on that
  model, 403 six hours.
- **The bot's answers, audited 2026-11-13 (owner: "bot jo hourly searches kar raha hai … jud rahe hai website mai? +
  janch hui?"):** 116 answers went on pages in three days (all PG), 92 live; 11 were wrong and were switched off —
  patients' searches ("dermatologist fees near me", "paediatrician near me fees") answered with MD Derma/Paeds PG fees,
  "radiology msra cut off" (the UK's exam) with NEET PG's, "md radiology salary" with the PG stipend, an MD answer on
  NEET SS and Diploma pages, "dnb stipend in west bengal" with MD/MS figures, a college's question with its city's
  spread. Guards since: `lib/searchIntent.ts` `notOurs()` (patient / foreign exam / salary without "pg"/"resident"),
  used by `worthStudying` and `offerSearchFaq`; NEET SS and MDS pages are SPECIFIC (an MD answer moves to its own page);
  a Diploma/DNB branch page takes a search only when it says diploma/dnb; a DNB search needs a DNB figure; a `city-*`
  builder never answers a named college. Audit again with `node --env-file=.env.local scripts/tmp/bot_audit.mjs` and
  `scripts/tmp/bot_list.mjs` (every live answer with its page and builder) — read every new line, not a sample.
  **Second audit, 2026-11-15** (130 live): 3 wrong, switched off — "institute of naval medicine mumbai pg stipend" (MD
  General Medicine's Mumbai figure: "naval medicine" read as the branch), "interventional radiology seats in india" (MD
  Radiology's seats; it is a DM course), "msp fee schedule general surgery" (British Columbia's billing). And **four bond
  answers had never shown**: the builder's page carried a "#state" anchor and a page reads its answers by path. Since:
  pages are stored without "#…" (and read without it); `SUPER_SPECIALTY` in lib/huntBranch.ts (interventional radiology,
  cardiology, neurology, critical care…) stops the branch and India-seat builders; a named college/institute/hospital we
  cannot find gets no city, state or India figure from the branch-money path; `notOurs` refuses billing words (msp, ohip,
  medicare, cpt, fee schedule) and is re-checked at render; a Delhi/Puducherry stipend search takes the state's figure
  (Delhi's stipend page counts 92 colleges, the city answer 15). Local check of every live answer:
  `npx tsx --tsconfig scripts/tmp/harness/tsconfig.json --env-file=.env.local scripts/tmp/harness/faq_audit.ts`.
  **Third audit, 2026-11-26** (owner: "kuch galat answers claim to nhi hai"; all 294 live read off the live pages —
  `node --env-file=.env.local scripts/tmp/harness/faq_live_dump.mjs <out>`, under a minute, where faq_audit.ts took 35 —
  then every question rebuilt by the new code beside the live text, `scripts/tmp/harness/faq_regress2.ts <dump> <out>`):
  27 switched off (`scripts/tmp/faq_off_1126.mjs`). Wrong colleges: "mp shah" read as Shahdol and "bharat" as Bharatpur
  (a search word now fits a name word whole or with ≤2 more letters, `nameFits`), "government homeopathic medical college
  jalgaon" as Kathua's (a place after the name must be in the college's name or state), "medical college with highest
  stipend" as Metro Heart Institute *with* Multispecialty ("with" and other connectors are not a name), "dnb plastic surgery
  cutoff" as Sushrut Institute of Plastic Surgery (specialty words are not a name, `SPECIALTY_WORD`), "mgm pondicherry pg
  stipend" answered with Puducherry's rate (a stipend search with an unread name word gets no state figure), "ms
  traumatology and surgery seats" as General Surgery (traumatology is in `SUPER_SPECIALTY`), "clinical branches in neet pg"
  as a low-rank question (`LOW` needs a low score or rank). Two on stipend pages that are 404 now; nine duplicates of another
  answer on the same page; eight Gemini answers that were stale (MCC's seat-matrix page with past PwD portal dates, a 2017
  page) or misleading — "dm endocrinology seats in india" answered with one college's 5 seats where NMC lists 122 at 41
  colleges, DM Onco Pathology "2 seats in India" (58 at 15): three of those now render from `ssSeats`. **And every college
  answer's bond line followed the listing while the college page showed the official rule** (Bangalore Medical College "1
  year, ₹50 lakh" against Karnataka's own 3 years, ₹25–50 L; Delhi's state hospitals "1 year, ₹20 lakh" where Delhi's
  documents set none): `officialBondCheck` now takes the page's order — the college's own official row, else a state
  government college's state rule, else the listing labelled "as listed for the counselling". A year the search names is
  the year answered ("karwar … cut off 2025"); cut-off answers lead with the newest year, then a clinical branch; a state's
  round rules in bond answers end on a whole sentence (`clip`), never "…the R".
  **Fourth audit, 2026-12-03** (the 36 answers of 30 Nov – 3 Dec read in full, then all 343 rebuilt with the new code
  beside the live text): "seth gs" read as MS General Surgery (`(?<!seth )\bgs\b`); the college lookup now tries the
  longest name first ("seth gs medical college" had matched GS Medical College, Hapur; "ashwini rural medical college"
  had been answered with Rural Medical College, Loni — row 501 moved to Ashwini's page); Bhopal Memorial Hospital (ICMR)
  had MP's state rate and bond (`CENTRAL` gained bhopal memorial / ICMR / national institute of TB); an NBEMS entry (name
  ends in a PIN) says "DNB resident" when the figure is the listing's; a round named in a process question (registration,
  dates, documents, upgrade…) gets no rank answer; "seats increased / added" gets no national-total answer; the official
  answer for "neet pg cutoff" quoting 2025's reduced marks on /neet-pg-cutoff was switched off (row 512).
  **Fifth audit, 2026-12-08** (owner: "bot ka research sahi nhi lagra … uska kam b audit kardo"; all 390 live read off the
  pages, the 45 since 3 Dec in full; `scripts/tmp/research_1208.mjs [days]` prints what research studied). Answers: patients'
  hospital / scan fee searches had DNB seat fees ("geri care hospital fees structure", "choithram netralaya fees", "mri
  fees in india") — `notOurs` now refuses a care place + a cost word with no course word; "gmc mumbai cut off" answered for
  GMC G.T. Hospital (the CET Cell's "GMC Mumbai" is Grant); "neet pg total marks cut off" carried 2025's marks out of 800 —
  `wrongYear` now wants the counselling year in progress for a yearless search (July–Dec this year, Jan–Jun last), not last
  calendar year; AFMC Pune's "≈ 75K–1L" bands were MCC's "Armed Forces Medical" / the source's "AFMS" seats, which go to
  in-service AFMS officers — `isMeritQuota` drops them, on the college pages too; round-3 answers said only "not out yet"
  while MCC held the round — they lead with the hold now (`notOutNote` in lib/huntBranch.ts). Research (the owner's
  Telegram review): a state's counselling search landed on the state's bond page (the shortest address naming the state)
  — `intentFit` weighs what is asked against the page kind; "no page of ours answers" was said of "mcc neet pg counselling
  2026", "medical pg fees in india", "how to register for neet pg counselling" (process words are generic now, an empty
  query still reaches the hubs, a counselling search reaches that year's hub, register/process → /neet-pg-process); last
  year's counselling searches ("kerala pg medical counselling 2025", seen 105×) led the review — `staleYear` in
  lib/serpSuggest.ts keeps last year only for cut off / fees / stipend / bond; AIIMS / JIPMER / PGIMER (INI-CET) searches
  rest while the focus is NEET PG; the "Not in the web's top 10" line came from Tavily's order and contradicted Google's
  own position — gone for Search Console searches, reworded for the rest, tavily.com never a competitor; title advice
  stopped asking a state page to carry a college's name and reads "Mallareddy" as containing "malla reddy"; figures are
  kept only when they are of the kind asked (a stipend ₹20,000–₹2.5 lakh, a bond in years or ₹10,000+…). Same day: MCC
  extended the reopened resignation to 6 PM of 7 Dec — the round rules (`resign7Dec`) and Round 3's hold
  (`scripts/sql/pg_schedule_round3_hold_extended_2026_12_08.mjs`) say so.
  **Second measurement and sixth audit, 2026-12-10** (owner: "bot kya kar raha hai kuch kam ka hai ya nahi?";
  `scripts/tmp/faq_effect_1210.mjs`: the 169 answers placed 17–30 Nov, 3–16 Nov against 1–8 Dec). Answered searches that
  sat at #3–20 moved #7.66 → #6.50 (median −1.09; 50 better, 21 worse), impressions +16%, clicks 0.4 → 1.3 a day; the
  control (11,790 unanswered searches, same band and families) moved #7.49 → #7.31 (median −0.30), impressions −24%.
  The same gap as November's measurement: about a position and two to three times the clicks on the searches it
  answers — small in absolute clicks. Builders that work: `college` (#7.6 → 6.0), `branch` (#6.9 → 5.0), `ss-seats`;
  `college-round` and `college-cut` did not move. Of the 9 answers placed on 9–10 Dec, 3 were wrong and were switched off
  (rows 660–662): "jss mysore medical college fees" on the government Mysore Medical College (`collegeByPhrase` dropped
  "jss" and matched the shorter name — a word left off the front must now be in the college's name or state); "neet cut
  off 2026" on /neet-pg-cutoff answered with Telangana's NEET UG list (`wrongExam` in lib/officialAnswer.ts: a NEET UG /
  MBBS / BDS answer needs a search that names it and a page of that family); "neet pg counselling registration" answered
  with MCC's "Round 3 registration extended up to 01.12.2026" a week after the date (`pastDeadline`: an answer about a
  window whose dates have all passed is not shown). Both checks run when an answer is made and on render. Check every
  official answer with `scripts/tmp/harness/official_check_1210.ts`, every data answer with `answer_regress_1210.ts`.
  The research log's own summaries (the Telegram review) carry the same kind of slip — "Round 3 result date confirmed 4
  December", "registration opens 15 January 2026" — they are leads, never published; read them as such.
  **Every answer moves its page's date within minutes, and the pool is worked through (same day, owner: "website mai
  add hota rahe auto verify hone ke bad and keywords target hote rahe plus date and time update hota rahe … google
  recrawls every page").** Two faults found. (1) **A re-check inside the request that changed the page read the old
  page.** Next 15 applies a route's `revalidateTag` only when the route returns (it is queued; `executeRevalidates` runs
  while the response closes — next/dist/server/revalidation-utils.js, awaited by pipeToNodeResponse before `res.end()`),
  so the hourly route's `await checkPaths(...)` rendered pages from the "search-faqs" cache it had just cleared: 52 of
  the 83 answers placed 28 Nov – 8 Dec moved their page's "Updated" time, lastmod and IndexNow only at the next routine
  sweep (college pages: the next night). Same pattern in `notifyChange` (Zyn notices, MCC results, added seats, the cut
  off alarm, admin schedule saves) and answer Remove / Put back / moves. Now `lib/afterResponse.ts` runs the re-check
  with Next's `after()` — once the response has closed, after the queued clears; outside a request (a script) the caller
  runs it at once. `checkSoon` (pageWatch) for the research route; `notifyChange` defers by default and returns
  "after the response" (its outcome goes to the log and page_change_log), `{ wait: true }` only for /api/cron/notify, whose
  caller cleared the caches in an earlier request. **Rule: never re-read a page in the request that changed it — use
  `checkSoon` / `afterResponse`, and register it before the route returns** (an `after()` registered once the response
  has closed may never run; the admin schedule save now awaits `notifyChange` for that reason). (2) **The free answer
  pass tried the same top 300 every hour.** The 8 Dec pool held 822 Search Console searches (pages 1–2, 3+ words, 20+
  impressions, asks something); the 30 our data could answer all ranked past 400, so none went up. Now searches already
  answered or removed are skipped, the best 60 go first, then a window that moves 200 on each hour. And "one answer per
  builder per page" is "never the same answer twice on a page" (`sameAnswerOn`: each live answer rebuilt and compared):
  of the 232 refused by the old rule, 195 were true repeats and 37 different answers (a college's stipend where its fees
  were answered). The dry run (`offerSearchFaq(…, { dryRun: true, explain })`, `scripts/tmp/harness/faq_guards_1208.ts`
  then `faq_wouldplace_1208.ts` to read every answer) went from 30 to 62 placeable; reading all 62 caught three wrong
  ones, fixed before release: "gs medical college hapur" read as MS General Surgery (`gs` is no branch before "medical
  college"), "dm ir seats in india" given India's MD/MS total (no national total for any DM / MCh / DrNB search), and
  J&K's "no service bond" leaving out Ladakh candidates' bond (`zeroException` in lib/officialBond.ts adds the state's
  own exception to every no-bond answer). Re-run the dry run before widening a guard; read every "would place" line.
  **Does it help? Measured 2026-11-24** (`scripts/tmp/faq_effect.mjs`: the 114 searches answered 11–16 Nov that sat at
  #3–20 before, Search Console 1–10 Nov against 17–23 Nov, beside 5,868 unanswered searches of the same band, word count
  and page families): answered searches moved #6.8 → #6.0 (median −1.0; 62 better, 19 worse), kept their impressions
  (+4%) and went from 0.75% to 2.26% clicks; the control moved #7.7 → #7.3 (median −0.5), lost 16% of impressions and
  went 0.66% → 1.05%. The same gap holds at 5+, 10+ and 20+ impressions. So an answer is worth about half a position and
  roughly twice the click rate — real, but small in clicks (about +3 a day on named searches from 114 answers). By builder:
  `college` (stipend / fee of a named college) helps most (#7.2 → #5.3); `official` (Gemini from official pages) did not
  (#9.1 → #13.4, four searches). Coverage is the limit, not the hourly cap: of the 260 biggest searches off the top 3, a
  builder answers 132 (`scripts/tmp/harness/faq_gaps.ts` lists the rest). Gaps by size: a state's counselling by name
  (answered since this day — `bareCounselling` in lib/huntAnswers.ts, "haryana neet pg counselling" → who runs it, its
  site, its latest notices; never when a date, fee, result or counsellor is asked), "dm <course> seats in india" (NEET SS
  pages; `SUPER_SPECIALTY` stops them), a PG college's cut off with no branch named, hospital names alone (no answer exists).
  **Both built the same evening:** `lib/huntSs.ts` `ssSeats` — "dm cardiology seats in india", "interventional radiology
  seats", "mch neurosurgery seats", "drnb cardiology seats": NMC's approved DM/MCh seats and colleges (a course's every name
  alternative summed, colleges counted once) plus MCC's NEET SS round 1 allotments of the latest year we hold; DrNB from MCC's
  allotments alone; every word the search uses for the course must be in one course's name, the closest name wins, a tie or a
  state named gets no answer; on `/neet-ss/<slug>`. And `collegeCut` in lib/huntAnswers.ts — "sms jaipur cut off", "lady
  hardinge medical college cut off neet ug 2026", "grmc gwalior cut off marks 2026": the college page's own bands (PG: MCC's
  live bands of the year in progress via `collegeBranch(…, anyBranch)`; MBBS: `generalBands`), the level the search names,
  PG first when it names none; `collegeIn` takes a level now. Their MBBS (UG-worded) AIIMS searches pass the INI-CET guard.
- **Research specs (Sonnet agents, 2026-11-11), in `D:/Admisson Hands/seo_data/research_2026_11/`:** `lead_magnet_pdf.md`
  (state PG fee & stipend PDF over WhatsApp: tap → prefilled message → free-form document reply inside the 24-hour window;
  Maharashtra first), `hinglish_pages.md` (no /hi/ section; a Hinglish FAQ block on 8 existing pages and two "kaise hoti hai"
  explainers; 25 seeds — now in the research bot — and a 25-answer counsellor script; its questions are partly hypothesis
  until the bot's autocomplete confirms them), `city_pages.md` (`/medical-colleges/<city>`, ~9 indexable cities with 5+ MD/MS
  colleges, UG has no city data — needs `ug_all_colleges`' city or a backfill). None is built yet.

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

## Google Cloud: alarms, the second backup, billing (2026-11-10)

Owner: "existing [billing] use karenge, kardo sab setup". Project **admissionhands-seo-1008** (number 956182544169, owner
gulshantomar.1493@gmail.com) is now billed to the **tridev** account's billing account `01B0B6-F42F8B-230B47` (INR,
tridevsamania@gmail.com — a free trial, credits valid to **31 Jan 2027**). That account holds `roles/billing.projectManager`,
`serviceUsageConsumer` and `monitoring.viewer` on the project, for the link and the budget. **Before 31 Jan 2027** the trial
must be upgraded or the project moved to another billing account — otherwise the alarms and the Google backup copy stop
silently. Budget "AdmissionHands website": ₹500 a month, gross of credits (`EXCLUDE_ALL_CREDITS`, or a trial shows ₹0
forever), alerts at 50/90/100% and forecast 100%, to the billing admins and Gulshan's email channel. A budget never caps
spend; it only emails.

- **`/api/health`** (`x-health-key` = `HEALTH_SECRET` in the server's `.env`; anything else is a 404 before the database):
  each scheduled job's heartbeat (`lib/heartbeat.ts`, `integrations` rows `heartbeat.<job>` — sheets 10 min, notices 20,
  followups 75, alerts 150, digest and backup 26 h, nmc 8 days), the MCC worker (any log line within 45 min, and a successful read of MCC's pages within 75 — since 2026-12-10, when one SSL error on mcc.nic.in paged the owner for 15 minutes while everything of ours was up), official WhatsApp
  sends "accepted" with no receipt after 30 minutes (3+ fails — the 13–16 Oct outage looked like this) and the app's
  memory. 200 when all pass, 503 otherwise. A job never recorded is "pending", not a failure — a new job must be seen
  beating within its period. Every cron route calls `beat()` on success and failure; a new cron route must too.
- **Uptime checks** (Cloud Monitoring, same project): `/api/health` with the header, the homepage, the apex (its 301 comes
  from Caddy through Cloudflare, so an origin or Caddy-certificate failure shows as 52x there) and admin. **Google's
  checker follows redirects** — the apex check sees www's 200, not the 301; accepting only 3xx failed it from every
  location for the first half hour (and sent the first alert email). One alert
  policy, email to Gulshan (channel "Gulshan (email)"). Alerting is billed per condition (~$0.10 a month each), so one
  condition covers every check.
- **The second backup copy:** bucket `admissionhands-backup-delhi` (asia-south2, Delhi — another provider and city than
  Oracle Mumbai), uniform access, public access prevented, soft delete off, **30-day retention (not locked yet — lock it
  with `gcloud storage buckets update --lock-retention-period` once a few nights look right; a lock cannot be undone)**,
  objects deleted at 32 days. `backup.sh` uploads the same `.enc` files with the key of `ah-backup-writer`
  (`/opt/admissionhands/.gcs-backup.json`, 0600), which has only `storage.objectCreator` on that bucket: it cannot list,
  read or delete (a delete as the writer answers 403, tested). A failed Google copy does not fail the backup; the heartbeat
  carries `gcs: failed` and `/api/health` fails on it. The previous script is `/opt/admissionhands/bin/backup.sh.prev`.
- **GA4 → BigQuery** (linked 2026-11-10 from the admissionhandss@gmail.com profile): property 533251003 exports **daily**
  (no streaming, no user-data export) into dataset `analytics_533251003`, Mumbai (asia-south1). No backfill — data starts
  the day after linking. The project is billed, so tables do not expire at 60 days as in the sandbox. Creating the link
  needs project **Owner** in practice: the five permissions GA4's help lists were not enough ("An unexpected error
  occurred" twice), and on a project with no organization an owner can only be *invited* from the console
  (`SOLO_MUST_INVITE_OWNERS` from the CLI). Owners now: gulshantomar.1493@ and admissionhandss@gmail.com.

**The predictor signed in, without a WhatsApp code (2026-12-13):** `node --env-file=.env.local
scripts/tmp/harness/predictor_signed_in.mjs <base> <outdir> [rank] [stream]` mints a verified test user and session (as
tests/helpers/session.ts does), walks start → profile → results in Chromium at 1279/1280/390 px, screenshots each step and
deletes the user, session, chance queries and lead in `finally`. Use it with `next dev` locally when the full build times
out through the SSH tunnel (start the tunnel as its own background task; it drops when a command that started it ends).
Visual consistency across card rows: `scripts/tmp/harness/visual_scan.mjs` (wrap / foot / ragged / chip / orphan) and
`visual_scan2.mjs` (card titles at heading size, names with codes); `displayName()` in lib/collegeName.ts tidies a name
for a list (no "(905837)" codes, lower-case "and"/"of").

## Checking the work (2026-09-23)

Three suites, all runnable against production:

| Script | What it proves |
|---|---|
| `scripts/smoke.mjs` | 57 black-box checks — routes answer, the gate holds, removed pages redirect, no claim we cannot back, the sitemap is real |
| `scripts/audit_site.mjs` | Renders every route in Chromium at 390px and 1440px: headings, labels, tap targets, text sizes, metadata, broken images and links, console errors |
| `scripts/verify_auth_flow.mjs` | Sends a **real** code to our own gateway number, reads it back out of the gateway, redeems it, sets a password, signs in again on the password alone — then deletes its own rows |
| `scripts/verify_documents.mjs` | Uploads as one candidate and proves another candidate, an anonymous caller and three guessed URLs all fail to reach it; that magic bytes beat the filename; and that deleting the account takes the documents with it |
| `scripts/verify_lead_alert.mjs` | Submits a real enquiry and reads the WhatsApp alert back off the gateway — delivery, not just acceptance |
| `scripts/verify_gate.mjs` | That no seat row reaches an anonymous visitor on six page families, that a spoofed crawler user-agent and a forged `X-Forwarded-For` both stay locked, that every gated page declares `isAccessibleForFree: false`, and that a verified session does get the rows |
| `scripts/perf_lab.mjs` | Lighthouse from this machine for us and four competitors, median of `RUNS`. `MODE=observed` turns the simulation off — run from India, that is the real experience including the distance to each server |
| `scripts/perf_field.mjs` | Google's real-user Core Web Vitals (CrUX) for the same five sites. Needs `PSI_KEY` — the keyless quota is shared worldwide and runs out |
| `scripts/load_test.mjs` | Run **on the server** against the app at 127.0.0.1:8150. Ramps 5→100 concurrent and stops itself on errors, p95 > 3 s, load > 75% of cores, or a neighbouring site failing. It never hunts for the breaking point — there is no staging |
| `scripts/verify_ipranges.mjs` | The other direction, which fails silently: that `inRanges()` matches **all 617** prefixes Google and Bing publish, and no ordinary address. A matcher that wrongly rejects serves Googlebot the locked page, logs nothing, and stops 3,600 pages ranking weeks later |

### The Playwright suite, rebuilt 2026-09-27

`playwright.config.ts` points at **production by default** and `BASE_URL` overrides it. That is
deliberate: the crawler check reads the forwarded address, which only Caddy sets, so a gate tested
against `next dev` is not the gate. A dev server is started only when the target *is* the dev server.

```bash
npm run test:e2e                                        # everything, against production
BASE_URL=http://localhost:8150 npm run test:e2e         # the server, through a tunnel to its 8150
BASE_URL=http://localhost:3000 npm run test:e2e         # local dev, started for you
LEGACY=1 npx playwright test --project=legacy           # the 42 May specs, deliberately
```

| Spec | What it proves that a `curl` check cannot |
|---|---|
| `gate.spec.ts` | That nothing appears **after hydration**. The HTML can be clean while a client component fetches rows on mount and renders them — which is exactly what `CollegeCutoffs` used to do. It also records every request the browser makes and fails if any depth endpoint answered 200 |
| `paywall.spec.ts` | That the `cssSelector` in the JSON-LD **matches a real element**, and that the locked block is inside it. Rename the class and the markup still reads perfectly while pointing at nothing — and the site is then cloaking, silently |
| `crawler-spoof.spec.ts` | That a Googlebot user-agent, a forged `X-Forwarded-For`, and a forged multi-hop chain all stay locked, through pages *and* the APIs |
| `signed-in.spec.ts` | That the gate **opens** — a gate that never opens passes every other assertion here and is an outage — and that revoking the session closes it again, which a signed-token shortcut would not |
| `responsive-width.spec.ts` | What the cascade actually resolved `--page-max` to at 11 viewport widths. Reading `layout.css` only confirms what was written |

Both gated components carry a `data-testid` (`seat-table`, `locked-summary`) so the assertions name an
element rather than a wording. But a `data-testid` is checked **alongside** a column-heading match, not
instead of it: `expect(SEAT_TABLE).toHaveCount(0)` is *vacuously true* the moment somebody drops the
attribute, and would pass with the whole table on the page. `signed-in.spec.ts` is the third leg — it
asserts the hook does match when the gate opens, so the hook cannot quietly disappear either.

The heading check is scoped to `table thead`. A first version searched the whole page for "Widest" and
failed on the college pages, where the prose explains what the word means — a canary that cannot tell
copy from a leak is one nobody keeps.

**Console errors are filtered; uncaught exceptions are not.** Three browser projects at four workers
each against a live site collect "Failed to load resource" from their own load, which fails the run and
means nothing. `pageerror` is the signal that is always the page's fault.

**What this suite found on its first full run:** the CSP's `img-src` allowed
`www.google-analytics.com` but not `www.googletagmanager.com`, and GA4 sends some hits as an image to
`googletagmanager.com/a`. Those beacons were blocked — the page worked, the console said so, and nobody
reads the console. Analytics had been quietly losing data. Fixed in `next.config.mjs`; the comment there
says why the host is needed so it is not tidied away again.

`signed-in.spec.ts` writes a verified session row to the live database and removes it in `afterAll`
even when the run is red. It needs `DATABASE_URL`, so the SSH tunnel has to be open; without it that
file fails fast with a message saying so rather than silently skipping.

**Do not run the audit across a deploy.** It reported two branch pages as broken internal links
(HTTP 502); both answer 200, the logs are clean, and a sweep of all 101 passes. The service
restarts when `deploy_oracle.sh` switches the release, and the crawl was in flight. Finish deploying, then
audit.

**Two traps the audit harness fell into first, both worth remembering:**

1. `networkidle` never settles on a page with a marquee and an analytics beacon, so it timed itself
   out and reported 22 working pages as broken. Wait for `load` and settle for a fixed beat instead.
2. Counting every inline link in a sentence as an undersized tap target buried the standalone
   controls that can actually be fixed. WCAG 2.5.8 exempts inline links for the same reason.

A number a tool produces is worth nothing until you have checked the tool is measuring the thing you
think it is.

### The deep test of 2026-11-16 (owner: "in depth testing… hidden chije bhi… deep root") — what it fixed

Ran: smoke 72/72, verify_gate 33/33, Playwright gate + width, a crawl of all 3,666 sitemap pages (0 broken links),
SEO drift on 12 templates, the rank-leak check (48 analytics requests, no exact rank), PSI on 9 templates, and
`scripts/tmp/hidden_probe.mjs` (secret files, source maps, admin/cron/API doors, the content API's allow-list, CORS,
open redirects, hosts, TLS expiry, SPF/DMARC, TTFB). Hydration sweep: `scripts/tmp/hydration_sweep.mjs` (38 templates,
IST and UTC browsers). Fixed:
- **The edge's origin host read as its own site** (`middleware.ts`): Caddy passes X-Forwarded-Host origin.admissionhands.com,
  so www/admin showed the admin login inline and a signed-out admin page bounced to origin.*/admin. origin.* is now www.
- **/terms threw React #418 for every visitor in India**: client components formatted dates in the browser's zone while
  the server rendered UTC. Any date a client component formats at render takes `timeZone: "Asia/Kolkata"`.
- **Contrast**: the seat-offer WhatsApp button (`TrustShield`), the selected category pill on /neet-pg-cutoff and the
  predictor's branch chips use `primary-strong`/`accent-soft`, never white on `bg-primary` or `cyan-600`/`emerald-600`.
- **Generic college names keep their place in the description** ("Government Medical College — …" was one description
  on two pages); and two colleges of one short name + place keep the official name's first part in the title (Pacific Dental).
- **A UG college page needs rounds or NMC's record** (page `thin` and the sitemap agree): 134 fee-only pages — AYUSH and
  veterinary colleges whose scraped fee is filed under "MBBS" — are noindex and out of the sitemap.
- `/neet-pg-fees-pdf` is linked from every fee-PDF button ("Other states' PDFs", `site.fee_pdf.all_states`).
- `.cv-auto` (utilities.css: `content-visibility: auto`) on the below-the-fold sections of /neet-pg-cutoff and
  /md-ms-india/stipend — rendering + layout of their tables was ~2.1 s of desktop main thread. Never on a block with a sticky child.
- Tap targets to 44px on phones (desktop unchanged) on the older pages: know-us, MBBS hero, deemed list, MD/MS FAQ and
  specialisation tabs, NEET UG process, DataTools chips, college filter chips, rank lens, login tabs, NMC button.
- `public/.well-known/security.txt` (expires 2027-11-16 — renew it).
- tests/signed-in.spec.ts expects the one-screen profile ("… quick details"), not the old "Step 1 of".
Left on purpose: c.bing.com errors (Clarity's pixel, blocked by local DNS), DMARC p=none (tightening needs a report
mailbox first — the owner's call), the NE Institute of Ayurveda twin (its two entries hold conflicting BAMS ranks), and
"Secure your seat" wording in ~10 places (owner's call; the rule bans "Seat Secured" and seat promises).

### The whole-site review of 2026-12-10 (owner: "ache se website analyse karo … load speed … kuch gira to nhi … searchability")

Ran against production: smoke 72/72, gate 33/33, SEO drift on 12 templates (no critical), a crawl of all 3,722 sitemap
pages (all 200, 0 broken links among 4,399, one H1 / self-canonical / JSON-LD on every page), the hidden-door probe (83
pass), the hydration sweep (0 of 38 in IST and UTC), the in-browser QA pass (HIGH 0), the section map against the 13 Nov
baseline (same CTA counts on every template, no overflow, no link lost), PageSpeed mobile on 30 templates (26 at 94–100;
the four lower ones were lab noise, 100 on a second run), and the app's own render time for 40 templates (0.08–0.48 s).
Google's real-user data for the origin: LCP 1.75 s, INP 129 ms, CLS 0 — all good; first byte 0.87 s (p75) the one weak
metric (1.25 s on 14 Nov). Index status from the nightly checks: 3,420 of 4,212 pages indexed (81%); every hub family
92–100%, the gap is college pages (PG 75%, MBBS 83%). Search Console: ~700 clicks a day, steady; 91% of impressions sit at
positions 4–10 (authority, not pages); since 28 Nov positions dip every weekend (college pages 6.5 → 8–10) and return on
weekdays — Google's December update, not ours. Scripts: `scripts/tmp/psi_all_1210.mjs <dir> mobile [paths]` (all four
PageSpeed categories + the field data), `crawl_read2_1210.mjs`, `index_fam_1210.mjs`, `weak_vs_index_1210.mjs`,
`secmap_cmp_1210.mjs <before> <after>`, `nav_1210.mjs`, `edge_sim_1210.mjs`. What it changed:

- **The edge never shows the origin's error while it holds any copy of the page** (`deploy/edge/_worker.js`). A deploy's
  switch answers 502 for some seconds; Search Console had "Server error (5xx)" on four pages crawled in those windows
  (16–23 Nov), and the background refresh *deleted* the good copy when it met the 502. Now: a 5xx or an unreachable origin
  is answered from the saved copy (`x-edge: STALE-ERROR`), however old; the refresh keeps the copy on a 5xx; with no copy,
  a 503 with `Retry-After: 30`. `scripts/tmp/edge_sim_1210.mjs` runs the worker against a pretend cache and a failing
  origin (12 cases) — run it after any worker change.
- **Data pages may be served to visitors up to 24 hours old** (was 6; crawlers have had 24 since 11 Nov), MBBS state pages
  and the MBBS directory included (`DATA_PAGE`). Safe because a page whose words change is dropped from the edge within a
  minute of the watcher seeing it. Live pages keep ten minutes. Judge on the field first-byte time in a month (CrUX is a
  28-day window).
- **Menus:** Cut Off Reduction 2026 and Qualifying Marks 2026 under MD/MS → Cutoff & results (the qualifying-marks page
  was linked from two pages in all; the reduction page only from the alerts bar, whose row expires mid-January), NEET PG
  Statistics moved to Colleges & seats, Fee & Stipend PDFs under Fees, Counsellor in Noida & Delhi and How We Check Data
  under Know Us (`scripts/sql/nav_priority_pages_2026_12_10.sql`, applied; backup
  `D:/Admisson Hands/content_backups/nav_items_before_2026_12_10.json`). Columns are now 7 / 8 / 7 / 6.
- **"Similar colleges" never links a switched-off entry** (`getSimilarColleges`: `is_active`): 205 college pages linked
  six merged duplicates, each a 308. **PG state pages list the colleges MCC's matrix holds that our results do not**
  ("Also in MCC's 2026 seat matrix", 74 colleges in 16 states, thin single-course DNB entries left out; counts and titles
  untouched) — three such pages were linked from nowhere.
- **More internal links would not fix indexing:** college pages linked from only 1–2 pages are indexed at least as often
  (PG 84%, MBBS 99%) as those linked from six or more (75%, 65%). Do not reshuffle link blocks for it; the limit is crawl
  priority and authority.
- **Weight:** `/mbbs-india/colleges` fetched four raw campus photos at once (1.1 MB of 1.7 MB on a phone) — now through
  the image optimiser at 828px, the one on show and the next only. The Google map on /know-us and the Noida & Delhi page
  loads when the reader reaches it (`components/ui/LazyMap`; ~500 KB of Maps scripts were fetched on every phone visit),
  a link to the place until then.
- **Phones:** the MBBS directory's page-number buttons used `w-7.5 h-7.5`, which is no Tailwind class, so they were 5×17px
  — now 44px; the MD/MS page's sticky bar and WhatsApp buttons are 44px; low-contrast labels on the MBBS and MD/MS pages
  use `slate-500`, `primary-strong`, `emerald-700`, `amber-700`.
- Branch × state descriptions with no rank to quote were 62–69 characters on 13 pages; they say what the page lists.
- Left as they are: 846 college titles of 66–80 characters (by design), 11–11.5px uppercase labels, inline links under
  44px (WCAG exempts them), five `http://` links (the authorities' own files), the North Eastern Institute of Ayurveda
  twin's duplicate title, DMARC `p=none` (the owner's dashboard step, due since ~1 Dec), no web manifest.

## AutoLoom Analytics, beside GA4 (2026-10-17)

> **Removed 2026-11-17 (owner: "Autoloom sdk hatado — google search console use kar hi rahe hai").** No AutoLoom script,
> CSP host or `aaTrack` remains; `cutoff_search` and the counselling panel's `whatsapp_click` / `call_click` now go to GA4;
> college views, PDF downloads and counsellor-app links are GA4's own page views, file downloads and outbound clicks. Its
> SDK sent batches with `fetch(…, keepalive: true)`, which the DevTools protocol never reports as finished, so Lighthouse
> sat to its time limit on every page. **The speed pass of the same day:** GA4's gtag.js and Clarity load on the first
> scroll, tap, key or mouse move, or 10 s after load (`window.__ahLater` in app/layout.tsx; their queues start at once, so
> nothing is dropped) — Lighthouse stops ~5 s after the page goes quiet, so a shorter timer lands inside its window; the
> phone's floating call/WhatsApp buttons (MobileFooter) are CSS, drawn with the page, and start hiding only after the first
> interaction; the footer and the shared bottom blocks carry `.cv-auto`. The rest of this section is history.

The SDK tag is in the root layout `<head>` on the public site only (not the admin host), with the public
browser key; `analytics.theautoloom.in` is in CSP script-src and connect-src. Page views, sessions,
referrers, UTM, clicks and form submits are automatic. Session replay is off (`replay: false`) on purpose —
it records the page, forms included, where students type name, phone and rank; turn it on only if the owner asks.

**The SDK is initialised from the queue, not by `data-write-key` on the tag** — an inline
`aa.push(["init", {…}])` before it — because only `init()` takes `redactQueryParams`, and the predictor and
rank lens keep the rank in the URL (`?rank=23456`). The SDK drops those params from the page URL, referrer and
clicked links' hrefs. Do not put `data-write-key` back: it would start a second, unredacted init path.
Our events go through `aaTrack()` in `lib/analytics.ts`, which strips any name/phone/email/rank/roll key or
phone/email-looking value: `lead_form_submitted` (after a successful submit only, 7 forms), `whatsapp_click`,
`call_click`, `counsellor_chat_opened`, `pdf_download` (one capture listener, `components/analytics/ClickTracker`),
`college_viewed` (`TrackView` on both college pages), `cutoff_search` (predictor run and the directory rank lens).
The SDK's own click capture records the clicked element's text — put `data-aa-mask` on anything that shows a
student's details (the header account button does, and every line that prints their rank),
`data-aa-ignore` to drop clicks in an area altogether.

### The exact NEET rank never goes to analytics — only `rank_band` (owner's rule, 2026-10-17)

`rank_band` is `"1-10k" | "10k-25k" | "25k-50k" | "50k-1L" | "1L+"`, from `rankBand()` in `lib/analytics.ts`.
GA4's `lead_submit` and every AutoLoom `lead_form_submitted` that knows a rank send it; `trackEvent` drops
any `rank`/`*_rank`/`air` key, and `aaTrack` lets `rank_band` through its personal-key filter and nothing else.

**The URL was the bigger leak, not the events.** GA4's enhanced measurement sends its own `page_view` on
every `pushState`/`replaceState` with the raw `location` as `dl` and the previous URL as `dr` — it ignores
`gtag('set', {page_location})` and `send_page_view: false` (tested against the real gtag.js). So GA4 is
fixed in **GA4 Admin → Data streams → Admission Hands → Redact data → URL query parameters: `rank`, `air`**
(set 2026-10-17, with the owner's approval). gtag.js applies it in the browser to page_location,
page_referrer, page_path, link_url, video_url and form_destination: hits read `rank=(redacted)`. If the stream
is ever recreated, that setting goes with it — redo it. A new URL param that carries a person goes in both
lists: GA4's redaction keys and `redactQueryParams` in `app/layout.tsx`.

Check: `node scripts/tmp/check_rank_leak.mjs <url> [--form-page=/md-ms-india] [--live]` — loads `?rank=`
pages, runs the rank lens, submits the inline lead form (`/api/leads` always mocked) and clicks its rank
link; prints every GA4/AutoLoom hit and fails if `23456` appears in any. `--live` sends the analytics hits
for real, GA4 flagged for DebugView. `node scripts/tmp/check_lead_submit.mjs <url> [/md-ms-india] [--live]`
proves the `lead_submit` call and hit themselves. Two traps it handles: the inline form leaves for `wa.me`
3 s after success, so GA4 sends `lead_submit` as an unload beacon that Playwright never routes (the script
answers wa.me with 204 so the page stays); and GA4 drops `HeadlessChrome` as a bot, so a live run uses an
ordinary Chrome user agent. Each run is a new DebugView device — **Realtime → Event count by Event name →
lead_submit** shows every run's parameters in one place (verified 2026-10-17: 11 keys, `rank_band`
`10k-25k`, no `rank`).

### GA4 lead events, and tests that never count as visitors (2026-10-17)

- **`generate_lead` and `sign_up` go to GA4 from the same calls that send AutoLoom's `lead_form_submitted`:**
  `trackLead({ form, course, state, rank })` and `trackSignUp({ course, rank })` in `lib/analytics.ts`, used by
  all seven forms (inline lead form, NRI, exit offer, sign-in profile, predictor profile, counselling request,
  and sign-up when the code is redeemed). One sanitizer for both services: no name, phone, email, exact rank or
  roll number by key or by the look of the value; `rank_band` only. `trackEvent` queues for up to 20 s when
  `gtag` has not loaded yet (it is `lazyOnload`) instead of dropping the event. `lead_submit` from the inline
  form is kept for continuity. GA4 had **zero key events** until then — mark `generate_lead` and `sign_up` as key
  events in GA4 Admin (the service account has no GA4 access and the Admin API is not enabled on its project).
- **Tests and verify scripts never send analytics.** Specs import `test`/`expect` from `tests/helpers/noAnalytics.ts`
  (an auto fixture that aborts every request to google-analytics.com, googletagmanager.com and
  analytics.theautoloom.in); a spec that opens its own context calls `blockAnalytics(context)`. Scripts use
  `scripts/lib/noAnalytics.mjs` (`audit_site`, `shoot_pages`); `perf_lab` blocks only our GA4 `collect` hits and
  AutoLoom's `/v1/` (Lighthouse still loads the scripts, so the page is measured as visitors get it). Before this,
  our own runs were ~253 two-second "visitors" a month on `/md-ms-india/branches/md-general-medicine` and most of
  the "Direct" channel. PSI (`perf_bench`) runs on Google's machines and cannot be blocked.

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

### Live alerts update themselves (2026-10-08) — `lib/alertFeed.ts`

The bar used to be typed by hand and went stale (a UGC-NET notice; nothing newer than two weeks while MCC
posted round results every few days). Now the server's crontab calls `POST /api/cron/alerts` every two
hours (`7 */2 * * *`, secret in `/opt/admissionhands/.cron-secret` and `CRON_SECRET` in the app env —
unset, the route 404s everything). Last run's JSON: `/opt/admissionhands/backups/alerts-last.json`.

- **Sources:** MCC UG/PG/SS pages, NBEMS `deptnotice` (its homepage has a Turnstile human check — do not
  try to pass it; the notice list is not gated), NTA NEET, and 14 state boards. UP, Rajasthan, Telangana,
  Haryana, J&K and Odisha failed from the server (certificate faults, timeouts) and are not in the list.
  MCC and NTA answer **403 to a non-browser user-agent**, so the fetcher sends a browser one.
- **Relevance:** MBBS / BDS / NEET PG / MDS / SS counselling only. `NEVER` refuses AYUSH, non-NEET,
  university exam results and date-sheets outright; `EXCLUDE` (nursing, pharmacy, recruitment, tenders…)
  yields to a title that also names MBBS/BDS/NEET. Both were tuned on real notices — check the dry run
  before loosening either.
- **Dates:** the date the board prints beside the link, else one in the title, else the upload month in
  the file's path (`uploads/2026/09/`). An upload month is not a publication date: those alerts are
  dated first-seen.
- **Expiry:** 30 days after publication, or the day after the latest date the title names. Hand-written
  alerts got `created_at + 30 days` in migration 0026; an admin can change `expires_at`.
- **Never floods:** a board's first read publishes nothing older than a week (and of upload-month-only
  items, only the top five) and records the rest in `alert_feed_seen`; ≤5 new per board per run;
  ≤4 live per board; the bar shows ≤3 per board, 12 in all, hand-written first.
- An admin switching an alert off is final — the feed only inserts notices it has never seen.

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

### In-country edge — LIVE since 2026-10-08 20:04 IST

Free-plan zones are routed abroad by Indian ISPs (this PC: Airtel → **MRS**, 0.70 s first byte for a page the
app renders in 54 ms). A Cloudflare **Pages** project with a DNS-only custom domain is answered in-country —
KÓSMAE's pattern (`/opt/kosmae/deploy/edge/_worker.js`, read-only to us).

| Piece | Where | State |
|---|---|---|
| Worker | `deploy/edge/_worker.js` | Caches images (`/_next/image`, uploads) and, **since the audit pass of 2026-10-08, anonymous HTML**: fresh 60 s, revalidated in the background for up to 10 min — the rule the zone's HTML cache rule applied to www before the edge. The origin's `private, no-store` still goes to the browser. Verified through the cache: gate 31/31, browser gate 40/40 (signed-in rows, revocation), smoke 69/69. A deploy reaches cached pages within ~10 min; Pages keeps the previous build's static for a week, so they still load. Never: /api, /admin, /account, /login, documents, non-GET, session cookies (`ah_user`, `ah_unlock`, `ah_admin_session`), Search Console's live test. **Search crawlers take the cached pages since 2026-11-11** (they are served what visitors are since 10-12): Googlebot gets ~0.16 s instead of ~0.7 s. **Except pages that follow a live round or MCC's notices (`LIVE_PAGE`: home, `/neet-pg-counselling/*`, updates, choice filling, process, the Hinglish guide, the Round 3 page), where a crawler keeps the visitors' ten-minute rule (2026-11-17: Googlebot was still handed the Round 2 page from before MCC's hold notice).** An awaited round page's sitemap lastmod (and the year page's) follows the schedule rows' last change (`scheduleDay`). **Data pages (one college, branch, branch × state, PG state, stipend, fee, city, SS/MDS course, counselling-by-state: `DATA_PAGE`) are served to visitors up to 6 h stale since 2026-11-14** — the competitor benchmark found real-user mobile TTFB 1.25 s (Shiksha 0.89 s); a MISS costs 0.15–0.42 s against 0.06 s for a HIT, and long-tail pages were nearly always misses under the 10-minute rule. Live-round and notice pages keep 10 minutes. A request must say `Accept: text/html` to be cached — a bare `curl` reads PASS/DYNAMIC/gzip, which is how an outside audit concluded "no edge cache"; a browser gets HIT and Brotli. Adds `x-robots-tag: noindex` on any host but www (the pages.dev address) |
| Origin host | `origin.admissionhands.com`, proxied A → 137.23.39.214; Caddy block in `deploy/oracle/admissionhands.caddy` | **Live.** No `X-Ah-Edge-Key` header → 301 to www (never a second indexed copy). The app is told Host www |
| Visitor IP | `src/lib/clientIp.ts` | **Live.** `x-ah-client-ip` believed only when `x-ah-edge-key` == `EDGE_SHARED_SECRET` (app `.env`, `/opt/admissionhands/.edge-secret`; Pages secret). Proven: buckets follow the signed IP with the key, ignore it without |
| Static files | `scripts/edge/deploy_edge.sh` + `routes.mjs` | Pages serves `_next/static` and public files itself (`_routes.json` excludes them) — free, where worker calls count against **Workers Free 100k/day**. Uploads always go to the origin |
| Deploy order | `deploy_oracle.sh` | Edge first (if `CLOUDFLARE_PAGES_TOKEN` is in .env.local), then the switch — a failed edge upload stops the deploy |
| Link prefetch | `src/components/ui/Link.tsx` | **Live.** Off by default: it was 8–80 RSC requests per page view |

**Not in-country for Jio and Airtel any more (found 2026-12-15).** Globalping probes from Indian networks: Jio → SIN,
Airtel → MRS (also for the bare `admissionhands-edge.pages.dev`; www and pages.dev now resolve to 104.21.x, the Free-plan
range), while data-centre networks reach BOM/DEL. Jio and Airtel carry most Indian mobile users, so this is the bulk of
the site's 855 ms mobile first byte (CrUX p75, Dec). Competitors' edges answer those networks in India (Collegedunia's
CloudFront: DEL/BOM/BLR/PNQ, ~130 ms full first byte; ours ~430 ms on a cache hit). Jio/Airtel reach our Oracle Mumbai
region in 14–58 ms TCP and AWS Mumbai in 6–67 ms. Measure with `scratchpad gp2.mjs`-style Globalping calls by ASN
(55836 Jio, 24560/45609 Airtel, 38266 Vi) — and set `MSYS_NO_PATHCONV=1` in Git Bash, or a path argument becomes
`C:/Program Files/Git/…` and every probe reads a 404.
The same day the worker stopped making visitors wait on the change list (only search crawlers wait), tracking tags left
the cache key, every non-live page got the 24-hour window, and HTML carries `Server-Timing: edge;desc="<colo> <state>
<asn>"`. **Real visits are measured in `edge_vitals`** (migration 0070, `POST /api/vitals`, the beacon in layout.tsx:
first byte as CrUX counts it, phases, colo, cache state, ASN; no personal data; 60 days):
`node --env-file=.env.local scripts/tmp/edge_vitals_report.mjs [hours]`. Getting mobile p75 under ~550 ms needs an edge
those networks reach in India — the worker alone cannot. CloudFront in front of www was proposed and **declined by the owner (2026-12-15: "no")**; don't re-propose it unprompted.

**Fast India routing — the hybrid (2026-12-15, owner: "hybrid setup … direct serve … jab kuch bhi issue aye to instant fall
back … website band nhi hogi … har ek edge case").** Other Cloudflare ranges (104.17 / 104.18 / 172.64 / 162.159) are
answered in Mumbai, Delhi, Chennai, Bengaluru and Chandigarh for Jio and Airtel, and Cloudflare routes by the site's name,
so they serve our Pages site with our own certificate (from this PC: Delhi, 75–117 ms first byte against ~600). Not
something Cloudflare promises — some of its addresses refuse our name (cloudflare.com's 104.16.123.96, cdnjs's
104.17.24.14 → 403) — so `lib/edgeRoute.ts` is a watchdog, `POST /api/cron/edge-route` every minute (two checks ~30 s
apart, heartbeat `edge-route`, 6 min), Admin → Settings → **Fast India routing** (`/admin/edge-route`):
- **Two names.** `www` is always one DNS-only CNAME: → `admissionhands-edge.pages.dev` (normal, exactly as before) or →
  `edge-in.admissionhands.com` (fast), whose A records are 2–3 healthy `CANDIDATES` from different ranges. Switching edits
  www's CNAME in place (one record — never a moment with no answer); edge-in's addresses change add-first, remove-second;
  going fast fills edge-in first and points www there only on a later run. Never a CNAME ↔ A type change on www: the gap it
  leaves is remembered by resolvers for the SOA minimum, 30 min, and the free plan cannot lower it (error 1003).
- **Checks:** `/favicon.ico` through each address with our name and a verified certificate (Pages serves it — no worker
  request, no origin), bytes compared with the normal route's. 2 failures in a row → out; 3 passes → a ready spare. Every
  30 min Globalping Jio/Airtel probes check the live addresses from other cities.
- **Falls back to normal by itself** when fewer than 2 healthy, the Pages domain is not "active", the certificate has < 10
  days, or the switch is off; then waits 30 min (Try fast now in the admin clears that). Everything failing including the
  normal route → no change (DNS cannot fix it). DNS in any other shape (a hand rollback) → it stands back entirely.
- **Only the watchdog turns fast on**, and only with a working token (the owner pastes it in the admin: Zone → DNS → Edit +
  Account → Cloudflare Pages → Read; saving proves edit rights with a no-op comment write). Mode changes and replaced
  addresses go to the owner's Telegram. Tested against a pretend Cloudflare: `scripts/tmp/harness/edge_route_sim.ts` (19
  cases, incl. "never pointed at an empty edge-in"). Add a candidate only after testing it from Jio and Airtel with our
  Host. Emergency by hand: point www's CNAME back at `admissionhands-edge.pages.dev` in the Cloudflare dashboard (the
  watchdog then reads "normal"); switching it off in the admin does the same.

**Budget, measured:** 6–13 worker requests per page view (≈7 typical, 11–13 home) → 100k/day ≈ 14,000 page
views; the 70k line ≈ 10,000. Past ~70k/day the user decides on Workers Paid ($5/mo) — never enable it ourselves.

**Live:** Pages project `admissionhands-edge` (account Admissionhands.gt@gmail.com; secrets ORIGIN_URL,
EDGE_SHARED_SECRET), custom domain www, www = CNAME `admissionhands-edge.pages.dev` **DNS-only**. The zone token
(`CLOUDFLARE_API_TOKEN`) was given Pages: Edit and is also stored as `CLOUDFLARE_PAGES_TOKEN`; `CLOUDFLARE_ACCOUNT_ID`
is in .env.local. Every `deploy_oracle.sh` now updates the edge before switching.
**The origin's "go to www" redirect must never be cached (found 2026-10-20).** origin.* is proxied, the worker's
fetches and a stranger's share one Cloudflare cache key, and Cloudflare keeps a 301 for hours: a crawler's key-less
`origin.admissionhands.com/robots.txt` left the redirect in the cache and `www/robots.txt` answered **301 to
itself** (smoke caught it; `?x=1` answered 200). The redirect now carries `Cache-Control: no-store` (Caddy origin
block); a key-less probe followed by a www fetch proves it. If it ever recurs: purge the exact URLs, never test
the origin without the key until the header is confirmed — a probe re-poisons it.
**Rollback:** `node --env-file=.env.local scripts/edge/switch_www.mjs --rollback` (www → A 137.23.39.214 proxied).
The apex (301 → www), admin and origin stay on proxied A records. The zone's "HTML for logged-out visitors" cache
rule no longer applies to www (Pages serves it); it would only matter again after a rollback.

**Measured from this PC (Airtel), 2026-10-08:** colo MRS → **DEL**; first byte 0.70 s → **0.10–0.13 s** (one cold
run 0.47 s); full page 0.9–1.2 s → 0.12–0.50 s. The switch itself: ~40 s of 522 while Pages validated the domain
(validation is HTTP-only, so it cannot be done ahead). Verified through the edge: smoke 69/69, gate 31/31, documents
19/19, OTP delivered, lead alert delivered, an image upload through the worker (MISS→HIT), admin login 401 on a
wrong password, and the app's rate limit keyed on the visitor's real IP (edge and direct route share one bucket).
**Two verify scripts read back from the primary's self-chat only** (`verify_auth_flow`, `verify_lead_alert`): a
code sent by Backup 1 lands in the primary's chat with the backup — check there before calling it undelivered.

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

### NEET MDS (2026-10-08)

`mds_allotments` (migration 0028), from MCC's archive: MDS 2025 R1/R2/R3/Stray, 2026 R1/R2 — 5,072 allotments,
9 specialities, 68 institutes. `scripts/mds/extract_mds_pdf.py` (rank is cell 2; the last block is the round's
allotment) and `build_mds_sql.py` (`PYTHONIOENCODING=utf-8`). Unlike SS it has quota and allotted category, so
ranges are per (quota, category). Pages: `/neet-mds-cutoff`, `/neet-mds/[slug]`. Raw files:
`D:/Admisson Hands/mds_data`.

## Cleanup baseline (2026-09-22)

The repo is Supabase-free on disk as well as in code. Deleted: `.cleanup-quarantine/` (114 MB of
2026-09-17 leftovers), the whole `supabase/` tree (migrations, edge functions, legacy dumps),
`src/integrations/supabase/`, `DATABASE_SETUP.md`, `scripts/data/pg_colleges.csv`, and the four
Supabase-Storage scripts. The `@supabase/supabase-js` dependency is gone from `package.json`, and
`.wrangler/` and `playwright-report/` were untracked (they were gitignored but still committed).

- Unused shadcn primitives were deleted. To bring one back: `npx shadcn@latest add <name>` (config in `components.json`).
- `src/components/services/*` is gone — the services page renders entirely from `ServicesClient.tsx`.
- Before adding a component, check it is actually reachable from a `page.tsx`; this repo accumulated
  parallel unused versions of the header, services and college-listing UI.
- A scan for files nothing imports under `src/` returns **zero** — keep it that way.

## Audit findings, 2026-09-22

Measured against the production build, not guessed at.

**Information architecture, settled in the second pass:**

- **The tool is called "Seat Predictor", on both sides of the site.** It never predicted a rank — it
  takes the rank you already have and finds the seats it reaches, which is what the H1 always said.
  The menu said "MBBS Rank Predictor" on one side and "Rank Predictor" on the other. `scripts/fix_navigation.mjs`
  is the repeatable fix; the `<title>` still says "College Predictor" deliberately, because that is the
  phrase people search for.
- **The row-level cutoff explorers are gone**, 308-redirected to the predictors. They asked a visitor to
  scan 230,000 rows for something the predictor answers from their rank in one step, and the per-college
  pages carry the same numbers with context. `cutoffQueries.ts` stays for `listCutoffs`/`getCutoffFacets`.
- **`/nri-quota/colleges` and `/nri-quota/documents` had no inbound link from anywhere.** Now children of
  the NRI menu.
- **Every college name in `/mbbs-india/colleges` rendered as plain text.** `CollegeItem` declared `slug`
  and the page passed it, but the `allColleges` memo never copied it — so `college.slug` was always
  undefined and the `{slug ? <Link> : name}` branch always took the second path. All ~840 per-college
  pages were unreachable from the listing that exists to reach them.
- **The UG predictor's hero was a 400.** It hardcoded `/assets/images/hero/mbbs_hero_campus.avif`; the
  file lives under `uploads/` and `media_assets` knew where. Now resolved through `getMediaAsset`.
- **`/mbbs-india/colleges` listed 749 dental, ayurveda, homoeopathy and nursing colleges** among its
  1,727, because the UG extract covers every stream NEET feeds. Filtered to MBBS by course — 839 now.

**Fixed in this pass:**

- **Two UG college lists disagreed.** `/mbbs-india/colleges` read `ug_all_colleges` (765 rows) while
  the predictor searched `institutes` level='ug' (1,727) — one site telling a student two different
  things. They are not duplicates: `institutes` is the complete list the closing ranks attach to,
  `ug_all_colleges` is the curated 765 with city, university and intake. `getUgColleges()` now joins
  them on the name with punctuation stripped (the two sources punctuate differently) so the page shows
  all 1,727, enriched where the CMS has facts.
- **Four pages made their database calls one at a time.** `/mbbs-india/colleges` and
  `/mbbs-india/deemed-universities` looped four `getMediaAsset` calls sequentially; deemed went from
  3.7s to 0.88s. `/services` and `/neet-ug-process` had the same shape.
- **`next build` opened more connections than Postgres allows.** The pool was `max: 10` *per process*
  and Next runs one worker per CPU core — 120 connections against a 100-connection server on a 12-core
  machine, and static generation failed with "Failed query" on whichever pages lost the race. Now 4.
- **Claims that argued against the product.** "95% accuracy in rank-based college predictions",
  "insider cutoff intelligence", "100% success rate in document verification" (four places) and
  "guaranteed results" in the root metadata. The differentiator here is publishing the authorities'
  own closing ranks and refusing to invent a forecast; those lines claimed the opposite. Counts the
  team can stand behind (2,100+ students, 12+ years) were left alone. The CMS rows carrying the same
  copy were updated too — a `content_blocks` row wins over the code fallback.
- **SEO.** `resolveMetadata` now emits a canonical, Open Graph and Twitter tags for every route that
  uses it; `metadataBase` added. `/videos`, `/nri-quota/colleges` and `/nri-quota/documents` had no
  metadata at all. `sitemap.xml` and `robots.txt` are now routes built from the database — 2,220 URLs
  against the 25 the static file listed, and robots finally points at the sitemap and keeps crawlers
  out of `/admin`.

**Also fixed:**

- **UG had no per-college pages.** `/mbbs-india/colleges/[slug]` now exists for all 1,727, mirroring the
  PG page; the 200 most-searched are pre-rendered and the rest are ISR at 24h. The colleges list and the
  cutoff table both link into them, so they are not orphaned.
- **A bare `header { height: 72px }` in `layout.css`** forced *every* semantic `<header>` to 72px. The new
  college page used one for its hero, which collapsed to a strip with its own white heading spilling onto
  the white page below. Scoped to `header[data-site-header]`.
- **The homepage had no lead form**, nor did the cutoff pages. `LeadCapture` is now on the homepage (as an
  orderable, hideable section), both cutoff pages, and carries a `level` — without it every UG enquiry
  landed in the admin labelled PG, because that is the API's default.
- **`/mbbs-india/colleges` forced dynamic *and* set `revalidate`**; `force-dynamic` wins, so the caching
  did nothing. `getUgColleges()` is now cached through `unstable_cache` for ten minutes instead, which
  works regardless of the page's render mode: 5.1s to 0.67s.
- **A page's static `metadata` silently shadowed its layout's CMS-backed `generateMetadata`** on
  `/neet-ug-process`, so the admin's title was ignored. Removed.
- **An active alert advertised UGC-NET** on a NEET counselling site. Hidden, not deleted.
- **Titles, canonicals, Open Graph and JSON-LD** are now complete across every page. The audit's
  canonical (18 pages), structured-data (13) and Open Graph (4) findings are all at zero.

**Still open — these are decisions, not clean-ups:**

1. **`headers()` in the root layout rules out ISR for pages that cannot enumerate their params.**
   `src/app/layout.tsx` reads the `host` header to decide whether to render `SiteShell`. Pages with
   `generateStaticParams` still pre-render — the college pages prove it — but everything else is
   per-request. The fix is a `(site)` route group so the host check leaves the root layout, which means
   moving every marketing route; domain logic is the part of this repo that bites, so it needs testing
   against all four host shapes first.
2. **`/mbbs-india/colleges` ships every college at once** (~600 KB). It renders state cards with all
   1,727 nested, so the whole country arrives to read one state. Server-side filtering through
   `/api/content/college-list` would fix it, but that is a redesign of a working component.
3. **Building through the SSH tunnel is fragile.** Two runs in this pass logged a handful of
   "Failed query" lines from a momentary tunnel drop. `safe()` catches them, so the build succeeds with
   an empty section baked into a page that is then cached for 24h. On the server the app and Postgres share
   a box, so this is a dev-environment hazard — but a build that can silently ship a blank section is
   worth a guard.
4. **Core Web Vitals are fine** — mobile LCP 1.1–2.5s, CLS under 0.05, no horizontal overflow at 390px.
   The remaining slowness is server-side and mostly the tunnel.

## Numbers on the site come from the database

`src/lib/dataStats.ts` counts what we actually hold, and every stat that describes the data reads
from it. This exists because the 2026-09-22 audit found the marketing quoting **"250+ PG colleges"
against a real 2,168**, "60+ branches" against 101, and "36 states" against 38 — underselling the
product by nearly nine times — while inflating the one number it could not back: **"5-year cutoff
intelligence"** over two years of PG data (2024–25) and two of UG (2025–26).

Removed in the same pass, from code *and* from the CMS rows that override it: "95% Success Rate",
"95%+ historical accuracy", "100% verification success rate", "Prediction Accuracy", "exact
admission probability", "Zero document rejection guarantee". Several of these sat directly beside
the predictor's own "published closing ranks, never an estimate" — the copy was arguing with itself.

Checked in both places, because **a `content_blocks` or `site_settings` row wins over the code
fallback**: fixing the component alone would have left the live site unchanged. `page_seo` too — the
PG page's description came from there.

Outcome claims that cannot be derived (2,100+ students guided, 12+ years) are the team's to state
and were left alone. Anything that describes the data must come from `getDataStats()`.

## Deployment

**The app runs as a plain Node server (Next `standalone`) on the Oracle server, beside Postgres.** Not on
Cloudflare Workers: the OpenNext preview answered one page in 9.7 s and then returned 500 on every request
after it (a connection pool held at module scope cannot be reused across Workers requests), and Postgres is
bound to localhost and should stay that way — an edge worker has no route to it. `wrangler.jsonc` and
`open-next.config.ts` are kept, but nothing uses them. On the server **TTFB is tens of milliseconds**; the SSH
tunnel on a dev machine was always the slowness, never the queries.

```bash
bash scripts/deploy_oracle.sh [--fresh-cache]   # commit + push first; builds on the server (ARM64)
npm run smoke -- https://www.admissionhands.com
```

- Releases are timestamped under `/opt/admissionhands/releases/` and `current` is a symlink, so a switch is
  atomic; the last five stay, and the deploy prints the rollback command.
- The app is bound to **127.0.0.1:8150**; only Caddy reaches it. Secrets are in `/opt/admissionhands/.env`, mode 600.
- **The server is shared.** KÓSMAE, The AutoLoom store and AutoLoom analytics (`aa-*`) run their own containers
  here. Do not restart anything you did not deploy.

### Live

**This is a live business site.** The apex, www and admin are proxied by Cloudflare to the Oracle server (www
through the in-country edge, see below); the apex 301s to www. Every deploy goes straight to production, in
front of real candidates mid-counselling — there is no staging.

The site's Caddy block is `deploy/oracle/admissionhands.caddy`, proxying to `127.0.0.1:8150`. Two things in it
matter to the app:

- `header_up -X-Forwarded-Proto` — Next sets its own.
- **`X-Forwarded-For` is replaced, never appended.** Caddy *appends* by default, which leaves a client-supplied
  value in front of the real address; the crawler check and the rate limits read that header, so a forged one
  was enough to be handed gated data. `src/lib/clientIp.ts` additionally reads the right-most hop, so either
  behaviour is safe — but do not remove the Caddy rule thinking the app handles it, because both halves exist
  on purpose.

Validate before reloading Caddy; other sites on the box share it — record every site's status before a change
and compare after.

### Images: served by Caddy, encoded once (2026-10-04)

**Next lists `public/` once, at boot** (`publicFolderItems` in
`next/dist/server/lib/router-utils/filesystem.js`, Next 14.2) and serves only that list. The release
symlinks `public/assets/images/uploads` at the shared upload directory, so every image the admin uploaded
after a deploy was a **404 until the next deploy**. Found when an ACPM Medical College photograph was
uploaded and never appeared. Two fixes, and both are needed:

- **Caddy serves `/assets/images/uploads/*` from `/opt/admissionhands/uploads/images`** for anything a
  browser asks for directly (`handle @upload…` in the site block). Node is out of the path. Only
  avif/webp/png/jpg/gif; no segment may start with a dot; no SVG.
- **`src/app/assets/images/uploads/[...path]/route.ts`** serves the files Next did not list. Caddy alone
  is not enough: `next/image`'s optimiser fetches its source *through Next, in-process*, never through
  Caddy — so a new upload would load raw and fail optimised, which is how almost every image is drawn.

**Cache lifetime is decided by the filename, in both places.** `/api/admin/upload` names files
`<folder>-<13-digit ms>-<8 hex>.<ext>` and never reuses a name, so those are `immutable` for a year.
Everything else under uploads/ is written by a script under a fixed name and may be overwritten in place
(`replace_hero_images.mjs`, the slug-named `colleges/*.avif`), so it gets a day plus
stale-while-revalidate. **If you overwrite an upload in place, browsers keep the old one for up to a day**
— give a replaced image a new name if it must show at once. `/_next/image` uses
`images.minimumCacheTTL: 86400` (Next's default was 60 seconds) and negotiates AVIF.

**Next's optimised-image cache survives deploys.** It lived in the release's `.next/cache/images`, so
every deploy threw away what had been encoded (32 MB after a day). The deploy keeps it in
`/opt/admissionhands/next-cache` across releases. Since 2026-10-09
`fetch-cache` persists too (`/opt/admissionhands/fetch-cache`): Next keys an `unstable_cache` entry on the
function's own compiled source, so changed code misses instead of reading an old shape (68 of 78 entries
carried over between two releases). A change that text does not show — a helper the cached function
calls — needs `deploy_oracle.sh --fresh-cache`.

**Measured 2026-10-04 against Shiksha, Collegedunia, Careers360 and CollegeDekho:** on Lighthouse's standard
simulated phone we were 2nd on the homepage (85) and 1st on the predictor (85), at a quarter of their page weight
and a fifth of their third-party scripts. Every competitor answers from an Indian edge, which is why the site is
served from Mumbai and the in-country edge (see "Oracle Cloud Mumbai" and "In-country edge").

**One Node process renders every page on one core.** More processes would multiply capacity, but the in-memory
rate limiters would then become per-process (see the note on `POST /api/leads`) — move them to Postgres first.

**Two hero mistakes that cost Core Web Vitals, fixed the same day.** The headline and subtitle were
framer-motion children starting at `opacity: 0`, which framer writes into the server HTML — the text
arrived and stayed invisible until hydration (1.0 s of LCP render delay on the predictor). And the
alerts bar was client-only, so every page dropped 40 px when it mounted (CLS 0.105). **Do not fade in
the LCP element, and do not let anything above the fold change height after first paint** — including
a `flex-wrap` row whose line count depends on which font has loaded: the homepage trust chips wrapped to
two rows in the fallback font and three in Inter, and the hero grew 54 px a round trip after paint.

**Uploads are backed up nightly with the database** — `deploy/oracle/backup.sh` writes `uploads/<date>.tar.gz`
(images and the private documents folder) beside the Postgres dump.

### Cloudflare in front (2026-10-04)

**DNS.** The domain is registered at **BigRock** (not Hostinger — Hostinger only hosted the DNS, which is
why hPanel had no nameserver button). BigRock now points at `apollo.ns.cloudflare.com` /
`ariella.ns.cloudflare.com`. **Rollback:** put `ns1.dns-parking.com` / `ns2.dns-parking.com` back at
BigRock — the Hostinger zone was left intact for exactly that. Twelve records, copied and checked row by
row against hPanel: `@`, `www`, `admin` A; MX ×2, SPF, DMARC, DKIM `hostingermail-a/b/c._domainkey`,
`autodiscover`, `autoconfig`. `uat` was deliberately dropped (an old copy on Hostinger's CDN with rotating
IPs). DNSSEC is off; turning it on later means adding Cloudflare's DS record at BigRock.

**Proxied (orange): `www` and the apex only.** Every email record must stay **DNS-only** — a proxied DKIM
CNAME stops answering TXT lookups and mail starts landing in spam. `admin` stays DNS-only too: its Caddy
block appends `X-Forwarded-For` and has no Cloudflare handling, so proxying it would make every admin look
like a Cloudflare edge to the login rate limit. Add the `@via_cloudflare` block there first.

**Who the visitor is — the part that would break silently.** Behind Cloudflare the TCP peer is a
Cloudflare edge. Caddy's `www` block matches Cloudflare's published ranges (`@via_cloudflare remote_ip
…`, from `api.cloudflare.com/client/v4/ips`, etag `38f79d05…`) and sets `X-Forwarded-For` to
`CF-Connecting-IP`; anything else gets `{remote_host}`; `CF-Connecting-IP`, `X-Real-IP` and
`True-Client-IP` are stripped toward the app in both. The app reads **only the right-most
`X-Forwarded-For` hop**, through `src/lib/clientIp.ts`. Get this wrong and every student shares one
rate-limit bucket (one OTP abuser locks out the country) and Googlebot fails its IP check. Verified by
tracing a request with forged headers: Caddy received `X-Forwarded-For: 7.7.7.7, <real ip>` and the app
got the real IP. Cloudflare itself answers a client-sent `CF-Connecting-IP` with **403, error 1000**.
If Cloudflare adds ranges, visitors through them fall back to the second block and look like Cloudflare
until the list is refreshed.

**`clientIp.ts` closed a hole that predates Cloudflare.** The rate limiter and logger believed
`CF-Connecting-IP` / `X-Real-IP` from anyone, and the admin login and lead form read the *left-most*
forwarded hop — on the admin host, whatever the client sent. A forged header bought a fresh bucket per
request. Proven fixed: ten wrong admin logins, each forging a different IP — eight 401s, then 429.

**Settings:** SSL **Full (strict)** (origin certs are Caddy's Let's Encrypt, valid to 2026-12-22);
**Always Use HTTPS off** — Caddy redirects, and leaving it off keeps Caddy's ACME HTTP-01 renewals
working through the proxy; email obfuscation, automatic HTTPS rewrites and server-side excludes **off**
(all three rewrite our HTML; obfuscation injects a script the CSP blocks); browser cache TTL **respect
origin**; security level **essentially off** (Indian mobile carriers put thousands of students behind one
CGNAT address — "medium" shows them challenges); browser integrity check off; minimum TLS 1.2.

**WAF custom rule "Block scanner probes" (2026-11-09, owner's OK; 1 of the free plan's 5).** Zone analytics showed bots
from South Africa, the US, Belgium and Israel asking the apex for `/.env`, `/laravel/.env`, `/.amplifyrc`, `/index.php`.
The rule blocks a lower-cased path ending `.php`/`.env`, starting `/wp-`, or containing `/.env`, `/.git`, `/.aws`,
`/.amplifyrc`, `/.ds_store`, `/.vscode`, `/.svn`, `/.ht`, `/xmlrpc`, `/phpmyadmin`, `/cgi-bin`, `/vendor/phpunit`,
`/actuator` (403). None of these exists on the site; `/.well-known` (Caddy's ACME renewals) is deliberately not in it. It
covers the proxied hosts only (apex, admin, origin, mumbai) — www is DNS-only on Pages and never reaches zone rules. In
Cloudflare's language `contains` is an infix operator (`lower(http.request.uri.path) contains "/.env"`), not a function;
`starts_with()` / `ends_with()` are functions. The API token cannot edit WAF rules (403): the rule was made in the
dashboard, in the Admissionhands.gt Chrome profile. Smoke 72/72 after it went live.

**DMARC reports through Cloudflare (2026-11-16, owner: "DMARC kardo").** Mail goes out through Hostinger and nevtan (SPF
`include:_spf.mail.hostinger.com include:_spf.nevtan.com ~all`; DKIM selectors `hostingermail-a` and `dkim`). The record was
`v=DMARC1; p=none` with no reports, so nobody could see who sends as @admissionhands.com. Cloudflare's free **DMARC
Management** (Email → DMARC Management, enabled in the Admissionhands.gt profile) added its own report address:
`v=DMARC1; p=none; rua=mailto:…@dmarc-reports.cloudflare.net;` — reports land in that dashboard, no mailbox needed.
**Next, by hand, after ~2 weeks of reports (around 1 Dec):** if every real source (Hostinger, nevtan, anything else listed)
passes SPF or DKIM aligned, edit the record to `p=quarantine; pct=25`, then 100, then `p=reject`. A real sender that fails
gets its SPF include / DKIM first, or the team's own mail lands in spam. Keep the Cloudflare `rua` when editing.

**Cache rules (three, since 2026-10-06), plus Smart Tiered Cache on:**
1. `/_next/static/*`, `/_next/image*`, `/assets/*` → edge, lifetime from the origin's `Cache-Control`.
2. Logged-out HTML on www and mumbai, 5 minutes (`scripts/cf_html_cache.mjs`) — bypassed by any session
   cookie, crawler UA, RSC request, `/api`, `/admin`, `/account`, `/login`. See the Oracle section.
3. `GET /api/content/*` except `college-list`, for the route's own `s-maxage` (`scripts/cf_content_cache.mjs`).

Everything else under `/api` is `no-store` and never cached — the gate, accounts, documents and admin are
per visitor. (The 2026-10-04 wording here, "HTML and `/api` are never cached", is superseded by rules 2
and 3.) `next/image` serves **WebP only**:
Next varies the format by `Accept` on one URL and Cloudflare's free plan does not key on `Accept`, so an
AVIF cached for Chrome would reach an iPhone that cannot draw it.

**Purging:** almost never needed — built files are content-hashed and uploads get fresh names. After a
script overwrites a file in place, `node scripts/cf_purge.mjs /assets/images/uploads/<file>` (from
PowerShell, or `MSYS_NO_PATHCONV=1` in Git Bash, which otherwise rewrites the path). It also clears all of
`/_next/image`, because Cloudflare will not purge a prefix containing a query string; the edge refills
from the server's own image cache.

**Measured from India (this ISP routes to Cloudflare's Marseille colo, not Mumbai — free-plan routing
varies by ISP):** homepage HTML first byte 0.57–0.74 s through Cloudflare against 0.89–1.21 s direct, the
whole page 0.60–0.80 s against 1.31–2.76 s; cached CSS and images ~0.44–0.56 s from the edge. But
**Lighthouse's real-network LCP through Cloudflare (2.2–4.0 s) overlaps the direct runs (2.2–4.8 s)** —
within run-to-run noise: the HTML was still fetched from a server abroad on every visit. Edge caching made
the *assets* fast, not the *page* — which is why the site moved to a server in India and the anonymous HTML is
now cached at an in-country edge (see the next two sections).

**Testing through Cloudflare before local DNS has caught up:** a `.com` delegation can sit in an ISP's
resolver for up to 48 h, and while it does, scripts on this machine silently test the *direct* route —
the first smoke and gate runs after the switch did exactly that. Check `cf-ray` in a response before
believing a result is from the new route. `--import ./scripts/lib/via_cloudflare.mjs` resolves every
`*.admissionhands.com` host through 1.1.1.1 for the run, so a check always takes the edge path.

### Oracle Cloud Mumbai — LIVE since 2026-10-05 (cut over 00:33 IST)

**Production runs here:** `137.23.39.214` (ARM64, Docker Compose project `admissionhands`), behind
Cloudflare for the apex, www and admin (all proxied). Cutover took 72 s; all 41 tables matched; smoke 59/59,
gate 31/31, documents 19/19, lead alert delivered through Oracle's WAHA. The pre-cutover staging database is
kept on Oracle as `admissionhands_before_20261004_190307`. `.env.local`'s `DATABASE_URL` points at the Oracle
tunnel (port 55443). Files: `deploy/oracle/` (compose, Caddy site, backup). The previous server is retired
(2026-11-05): nothing of ours runs there and every script and note about it is gone.

| | |
|---|---|
| Deploy | `./scripts/deploy_oracle.sh` — builds **on the server** (ARM64), purges Cloudflare after the switch. **Commit and push first** (owner's rule, 2026-10-18): it refuses a dirty tree or a HEAD that is not on origin, and logs `<release> <commit>` to `/opt/admissionhands/deploys.log`. `--allow-dirty` is for emergencies only |
| Edge HTML cache | `node scripts/cf_html_cache.mjs <hosts…>` / `--off` |
| Origin switch | `node scripts/cf_dns_origin.mjs --show \| <ip>` — apex, www, admin; nothing else in the zone |
| DB from a dev machine | `ssh -i …/admissionhands_oracle -N -L 55443:127.0.0.1:5442 admissionhands@137.23.39.214` |

**`deploy_oracle.sh` deploys only a committed, pushed tree** (`--allow-dirty` is the emergency exit). Run it as
`bash scripts/deploy_oracle.sh > log 2>&1; echo $?` — piped through `tail`, a failure reports tail's 0; that is how
a silent `set -e` exit in its own guard went unseen on 2026-10-18.

**`public/` was 404 on Oracle from 2026-10-04 to 10-06** — logo, favicon, share image, every hero under
`/assets/images/hero`. The standalone build already contains a `public/` (the uploads route traces
`public/assets/images/uploads` into it), so `cp -a src/public $R/public` nested the real one at
`public/public`. Fixed by copying *into* it; the deploy now refuses a release without `favicon.ico` and
the logo, and checks both answer 200 after the switch, and `smoke.mjs` has a "Static files answer"
section. Every page check had passed throughout, because pages render without their images.

**sharp was pinned to 0.33.5 — never 0.34 on this box; 0.35.5 since 2026-11-09, exact, released only through `check_sharp_decode.cjs`.** sharp 0.34.x on linux-arm64
(libaom 3.12+) decodes AVIF with bright-green blocks through the picture; the identical version on x86
is clean, and 0.33.5 (libaom 3.9.1) is clean on both. On Oracle it hit 39 of the 42 AVIF uploads, so
every hero, college and branch photograph optimised by `/_next/image` went out green-blotched from the
2026-10-04 move until 10-06 — a corrupt image is still a 200 with the right content type, so nothing
noticed. sharp was only ever arriving through `wrangler`/`miniflare` (0.34.5, hoisted); it is now a
direct, exact dependency. `deploy_oracle.sh` decodes three real AVIF uploads with the release's own sharp
on the server's CPU (`scripts/check_sharp_decode.cjs`) and refuses the release if they come out green.
After any sharp change, empty `/opt/admissionhands/next-cache` (the optimised-image cache survives
deploys by design) and purge Cloudflare, or the corrupt encodes keep being served.

**The app's heap is set explicitly (2026-10-09).** V8 sizes its heap from the container limit, ~790 MB
at the old `mem_limit: 1536m`, and the app died once at that ceiling 60 s after a deploy restart. A cold
replay of all 3,760 sitemap pages, and smoke + the signed-in gate suite together, never passed 250 MB, so
the cause was never reproduced; `compose.yml` now sets `NODE_OPTIONS=--max-old-space-size=1792` and
`mem_limit: 2560m` (the box has 24 GB). If it dies again, `docker logs` shows the `Mark-Compact` line —
a heap that climbs past ~1.8 GB is a leak to find, not a limit to raise again.
It happened a second time the same morning — 2.5 GB resident, 700 MB swapped, every request timing out
for minutes — so `memswap_limit` now equals `mem_limit` (a runaway is killed and restarts in a second
instead of hanging) and `src/lib/serverWatch.ts`, started from `src/instrumentation.ts`, logs the heap
against off-heap split and the oldest in-flight requests whenever resident memory passes 700 MB, plus any
request slower than 8 s: `docker logs admissionhands-app-1 2>&1 | grep '\[watch\]'`. A heap snapshot is
written to `/opt/admissionhands/diagnostics` if the heap is what fills.

**Found the same day — it was native memory, not the heap.** A burst of 50 parallel cold requests on a
throwaway copy (`--cpus 2`, production latency watched) reproduced it; a sequential replay never could.
The watch lines showed heap ~100 MB with RSS near 1 GB. Pages alone peaked at 284 MB; `/_next/image` alone
at 809 MB with a 25 MB heap — sharp/libvips allocating from many threads, glibc giving each an arena and
keeping the memory (742 MB still held 20 s after the burst), so every burst ratcheted the process up.
`MALLOC_ARENA_MAX=2` in compose: images 796 → 346 MB, mixed 974 → 482 MB and back to 336 MB at rest.
Other pieces of that morning: five deploys in an hour, each building on the same box (the build container
is now `--cpus 2 --cpu-shares 256`, and the script says so when it is daytime in India), and the data
cache emptied by every switch. The Caddy access log (`/var/log/caddy/admissionhands.log`, JSON) is
root-only — ask for it after an incident rather than guessing.

**The header has a layout budget.** At full size the row needs ~1,400px (logo, eight links, four
controls), and the page container gives it 1,216px below 1536px. Everything in it is `shrink-0` and the
body clips horizontal overflow, so a header that is too wide does not wrap or scroll — its right-hand
button silently disappears (it did, on every laptop, until 2026-10-06). The drawer serves below 1280px
and the links are compact until 1800px. Adding a top-level menu item means re-measuring at 1280 and 1536.
**Menus by course since 2026-10-17 (owner's request):** MBBS holds only MBBS pages, MD/MS only PG pages, and BDS,
NEET MDS, BAMS & AYUSH and NEET SS sit under **Other Courses** — a header item with url `#`, which `Header.tsx` renders
as a button that opens its list (desktop: hover or focus; drawer: tap). Adding it to the old eight cut the controls off
by 132px at 1280–1535, so Home left the bar (the logo is home; the row is switched off, not deleted) and Services and
Videos went under Know Us: six items, 60px spare at 1280–1535 (`scripts/sql/nav_other_courses_2026_10_17.sql`).
Measure before adding anything: `node scripts/tmp/header_budget.mjs <base> "<label>"` simulates one more item in the
browser; `--real` measures the bar as served.

**A copy is proven before it is used.** Restore into a new database beside the live one, compare every
table's row count (`scripts/sql/table_counts.sql`) with writes stopped, and only then swap by
`ALTER DATABASE … RENAME`, keeping the replaced copy — how the move to Oracle was done (41/41 tables identical).

**Edge HTML cache — what keeps it from leaking seat rows.** Logged-out HTML is cached for 5 minutes on
the hosts named. Any session cookie, `/api`, `/admin`, `/account`, `/login`, RSC requests and **every
crawler user-agent the origin is willing to verify** bypass it, because a verified crawler is served the
rows. That list is read out of `CRAWLER_UA` in `src/lib/crawler.ts` — change the regex, re-run the
script. Verified through the cached host: smoke 59/59, gate 31/31, documents 19/19, and every cache HIT
after a signed-in run was the locked page. Each release carries the previous build's hashed
`_next/static` files for a week, so a page cached a moment before a deploy can still load its scripts.

**Backups leave the machine encrypted.** `deploy/oracle/backup.sh` (cron 21:15 UTC) keeps plain copies
locally for 14 days and uploads `*.enc` — AES-256, PBKDF2 — to the private bucket for 30. The passphrase
is `/opt/admissionhands/.backup-pass` on the server and `BACKUP_PASSPHRASE` in `.env.local`; **without
it the bucket is unreadable**, so it must also be kept somewhere off both machines. No passphrase file →
the upload is refused, never sent plain. Proved by decrypting each bucket object with the dev-machine
copy alone: byte-identical, `pg_restore --list` reads 41 tables.

**WhatsApp on Oracle needs pairing** (session `default`, STOPPED until then) as a linked device of the
same number. The cutover refuses while it is unpaired unless `--allow-unpaired`, because Oracle's
gateway becomes the only sender of OTPs and lead alerts.

### The critical path, measured (2026-10-06)

`node scripts/perf_bench.mjs psi <dir> [runs]` runs Google's PageSpeed lab (needs `PSI_KEY`; `PSI_GAP=90000`
between runs, because PSI returns its cached result for a repeated URL — three identical runs are one run;
`STRATEGY=desktop`), and `perf_bench.mjs read <dir>` summarises any Lighthouse 12/13 reports: LCP element
and phases, render-blocking files, high-priority fetches, the critical chain. `perf_lab.mjs` takes
`AH_BASE` to point our pages at another route (an SSH tunnel straight to the app separates code from the
ISP's route to Cloudflare).

**Compare versions interleaved, never sequentially.** PSI's own machine stalls first paint by ~2 s in
some runs on *both* builds, and a single run swings 15 points. The previous release was run beside
production on `127.0.0.1:8151` and the `mumbai` host pointed at it, then PSI alternated www/mumbai.

What was wrong: ~330 KB of non-critical bytes started in the same instant as the 37 KB of render-blocking
CSS — gtag.js 176 KB (preloaded by `next/script` `afterInteractive`), all three fonts 98 KB (next/font
preloads through a `Link` **response header**, so they never appear in the HTML), and the homepage's
campus backdrop 27 KB at high priority — which, at 3.5% opacity, was the page's LCP element.

| Change | Where |
|---|---|
| Preload only Figtree (hero headline face); Inter and Jakarta `preload: false`, all `swap` | `app/layout.tsx` |
| Analytics `lazyOnload` — no preload, after the load event | `app/layout.tsx` |
| Phone backdrop is a 96px inline WebP (~1 KB, no request); `<picture>` source loads the photo from 640px | `lib/backdrop.ts`, `Hero.tsx` |
| Doctors photo not preloaded (display:none on phones) | `Hero.tsx` |
| Hero entrance in CSS (`animate-rise`/`animate-settle`), not framer — buttons were opacity 0 until hydration | `Hero.tsx`, `tailwind.config.ts` |
| One shared contact request (was 8 per homepage load) | `hooks/useContactInfo.ts` |
| `public/` files a day + swr instead of `max-age=0`; `/api/content/*` no longer double-headered `no-store` | `next.config.mjs` |

Measured, Google PSI mobile, interleaved, median of 5 — previous release → this one:
predictor **73 → 88**, FCP 3.1 → 1.95 s, LCP 5.3 → 3.3 s, TBT 110 → 47 ms; home **66 → 70**, FCP 4.0 →
3.2 s, LCP 6.0 → 5.8 s (now the headline, painted with the first frame), 40 → 32 requests. Desktop
unchanged within noise (home 98 → 94, predictor 98 → 99). Visual diff of the hero at 390/1440, light/dark:
identical below the rotating alerts bar.

**Not possible here: inlining critical CSS.** Next 14.2's App Router has no CSS inlining — `optimizeCss`
(critters) runs only in the Pages Router render path, and `experimental.inlineCss` is Next 15. The three
stylesheets stay render-blocking; what changed is that nothing competes with them any more.

Known cost: with Inter and Jakarta no longer preloaded the page lays out again when each swaps in —
Style & Layout up ~190 ms of real CPU on a mid phone, after first paint; TBT unchanged.

Next levers, not taken: the homepage HTML is 200 KB raw (33 KB gzip) — 58 KB of it inline SVG icons and
39 KB RSC payload; and the ₹ sign pulls Inter's 85 KB latin-ext file onto every page.

### What is gated, and what deliberately is not

The server binds everything to 127.0.0.1 — Postgres (5442), the app (8150), both WAHA gateways (3001, 3002) —
and its firewall admits 80/443 from Cloudflare only (see `deploy/oracle/compose.yml` and the Caddy file).

Every API that returns seat-level depth
(`/api/college-cutoffs`, `/api/seat-rows`, `/api/documents`, all of `/api/admin/*`) answers 401 without
a session. `/api/college-bands` stays open on purpose: four buckets per college cannot be turned back
into a cutoff table, and it is what makes the directory worth landing on.

**Full gating is not an option and asking for it is asking to be invisible.** Google does not sign in.
The 3,630 URLs in the sitemap rank because a crawler can read a real answer on them; put the lot behind
a login and the pages still exist but nobody arrives at them. The rule stays the one settled on
2026-09-22 — a real slice free, the depth gated — and the work this week was closing pages that had
drifted past "slice", not moving the line.

## Known gaps (what is left before production)

Ordered by what would hurt first.

1. **The UG source misfiles some cutoffs, and the import reproduces it faithfully.** Verified on
   2026-09-22 by reading the saved HTML: `details/1434.html` is titled "MES Dental College, Malappuram"
   and its own cutoff table carries MBBS rows. **MES is fixed since 2026-11-09** (`scripts/ug/merge_ug_twins.mjs`):
   its 27 MBBS rows are on MES Medical College (4668, NMC KL/024/P/4) and the 30 BDS rows on MES Dental (3181).
   Durgaji, North Bengal Dental and Nimra are still open. Four colleges are affected — MES Dental (27 MBBS rows),
   State Shri Durgaji Homoeopathic (24), The North Bengal Dental College (20), Nimra Institute of Dental
   Sciences (8) — **79 rank rows in total**.

   The seats are probably real and belong to a sibling institution: Nimra and North Bengal each have a
   separate medical college in the data whose MBBS count looks short, and **MES Medical College,
   Perinthalmanna — a 150-seat MBBS college in the same district, same trust — is missing from the
   import entirely.** So the rows are not junk to delete; they are real seats under the wrong banner.

   `getUgColleges()` keeps these four out of the MBBS directory by name, because a college's own name
   is better evidence of its stream than an attribution we have proved unreliable. **They are still
   reachable through the seat predictor**, which is the open decision — rename, merge or delete needs a
   human who can check the source. `node scripts/audit_ug_attribution.mjs` re-runs the whole check after
   every import and also flags the missing-sibling case.

   Two more holes in the same extract: `institutes.district` is NULL for all 1,723 UG rows and
   `ownership` is `'other'` for all of them. The directory therefore shows a Govt/Private badge only
   where the CMS curates one and says nothing for the rest, because guessing put a PRIVATE badge on
   government colleges.
2. **No error tracking and no deploy pipeline.** Nothing reports a 500 from production.
3. **Rate limiting is in memory, in one process** — `/api/leads` (5/min), admin login (8/10min),
   `/api/predict` (30/min), `/api/unlock` (5/hr), `/api/college-bands` (60/min), `/api/seat-rows`
   (40/10min). On a single Node process that is a real limit, not the speed bump the Workers plan would
   have made it. Two things still weaken it: a restart clears every counter, and the key is the client
   IP, so a rotating pool walks straight through. What it does not address at all is somebody cycling
   phone numbers through the gate.
4. **The per-college pages now show 8 cutoff rows and gate the rest** (see the table above), so the
   long tail is no longer a free full dump. What stays public by design is those 8 rows across
   ~3,500 pages — the price of the SEO, and a far smaller surface than the whole table was.
5. JSON-LD renders only on the homepage, NRI page, PG college pages and `/mbbs-india/colleges`.
6. **The May Playwright specs are in `tests/legacy/` and excluded** from the default run
   (`testIgnore`), because they were written against a site that has since been largely rebuilt —
   merged predictors, removed explorers, the whole gate. Several of their checks are worth
   salvaging; run the 42 of them with `LEGACY=1 npx playwright test --project=legacy`. The project
   is **opt-in through that variable**, because a project listed unconditionally is part of the
   default run — and a global `testIgnore` instead would have hidden them from the one project
   meant to run them, an escape hatch that silently did nothing. What replaced them covers the
   gate, the paywall declaration and the width ladder (see "Checking the work").
7. **`/services` and `/neet-ug-process` are not section-controlled** — their words and lists are admin-driven
   (2026-10-18) but the order of their sections is still fixed in code.
8. Global `cache: 'no-store'` fetch override means no client caching anywhere.
9. ESLint config is still the Vite-era flat config (`react-refresh` plugin, `dist` ignore) and does not
    cover Next.js rules.
10. **UG fees carry no quota** (see above) and only 2026 UG rows carry a per-seat fee, because that is
   the only place the source published one. The predictor shows a fee where it has one.
11. 7 possibly-unused images in `public/assets/images/` (`hero/neet-hero.avif`, `hero/dy-patil-mumbai.avif`,
    `hero/india-medical-college-campus.avif`, `hero/medical-admission-counselling-session.avif`,
    `hero/neet-counselling-students.avif`, `hero/services_hero_counselor.avif`, `exam/neet-exam.avif`).
    Check `media_assets` before deleting — the homepage CtaBand still uses the counselling-session one.

### Waiting on the user

- Change the admin password (currently a generated one from setup).

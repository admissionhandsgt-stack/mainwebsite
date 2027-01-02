# AdmissionHands — Project Memory

Marketing + lead-gen site for Indian medical-college admissions counselling (MBBS / MD-MS / NRI quota),
plus a password-protected admin CMS. Read this file first; it replaces exploring the tree.

## Where the detail is (read the file when the task touches it)

This file holds what every session needs. The dated histories — every import, page family, audit and outage, with
the reasoning — were moved **word for word** to `docs/claude/` on 2026-12-18 to save reading tokens (CLAUDE.md was
502 KB, ~125k tokens, loaded into every session and every subagent). Open the topic file before changing that area;
`grep -rn "<word>" docs/claude/` finds anything. Add new long write-ups to the topic file, not here — keep this file
to rules and pointers.

| Working on… | Read |
|---|---|
| CMS copy, `site_settings` / `content_blocks`, the copy registry (`pageCopy`, `was`, `seed_page_copy.mjs`), heroes, menus, counts, blank space, sort & filter (`DataTools`), the counsellor's playbook | `docs/claude/content-and-cms.md` |
| NMC register, MCC seat matrix / allotments / round results worker, `pg_schedule` (dates, holds, revisions), Zyn notices, posters, college-name matching, **official 2026-27 fee imports and state fee documents**, marks vs rank | `docs/claude/mcc-nmc-data.md` |
| A state's own round pages, `state_round_cuts` / `state_round_allotments`, round feed imports and their category codes, new PG colleges created for them | `docs/claude/state-rounds.md` |
| Official PG bond and stipend (`pg_bond_*`, `pg_stipend_*`), `pg_seat_terms` (the listing), seat-leaving terms | `docs/claude/bond-and-stipend.md` |
| UG/PG imports, MCC UG 2026, state UG 2026, twins, `seat_options`, the predictor and its form, after-round-1, quota/branch pages, NEET MDS data | `docs/claude/database-and-predictor.md` |
| The gate's history, accounts, what the gate asks for, the document vault | `docs/claude/gate-accounts-documents.md` |
| WhatsApp (WAHA, Cloud API, templates, follow-ups, OTP, outages), lead alerts, the counsellors' Google Sheet / AH Counselor app, the fee PDF on WhatsApp | `docs/claude/whatsapp-and-leads.md` |
| Titles, snippets, sitemaps and lastmod, Search Console studies, cannibalisation, indexing audits, canonical host, backlinks, the reviewer line | `docs/claude/seo.md` |
| Page families built for search (branch × state, cut off reduction, qualifying marks, Hinglish guide, cities, journey pages, ads landing page, counselling by state, NIRF, login, low score, statistics, PG state / fee / SS pages, top colleges, **MBBS fees** and the `dt-stack` phone tables) | `docs/claude/pages-built.md` |
| The research bot and on-page search answers (guards, Gemini official answers, audits), title test, quick form, taps, datasets, outreach email + Telegram, OCR bridge | `docs/claude/bot-and-outreach.md` |
| Deploy detail, Caddy, images, Cloudflare, Oracle, the in-country edge, page watch / notify, Google Cloud alarms and backups, checking the work, analytics, audit history, known gaps | `docs/claude/operations.md` |

Owner preferences and cross-session decisions also live in auto-memory (`MEMORY.md` index).

## Rules whose detail lives in docs/claude (apply them everywhere)

**Data and claims**
- One row is one seat; never print a college's closing rank — bands only, and group figures only over 3+ colleges (both rules are in full below). Ranks never go to analytics, only `rank_band`.
- MCC's NEET PG schedules and Round 3 vacancy lists read, check and post themselves (`mcc-nmc-data.md`, 2027-01-02): look at `mcc_schedule_files` / `mcc_vacancy_lists` before typing a date or a count by hand; rules in words are still a person's job.
- State counselling rounds of the year in progress never go into `closing_ranks` or the predictor; they live in `state_round_cuts` (`state-rounds.md`). PG closing ranks are AIRs since migration 0045.
- `pg_seat_terms` is a third-party listing: never call it official or verified, never print its bond or seat-leaving figures, never write "third-party data service" (`bond-and-stipend.md`).
- Fees: an official 2026-27 notice wins; a whole-course or period-not-stated fee is never a year's fee; a fee of 0 means "not published"; tuition shown alone and labelled (`mcc-nmc-data.md`).
- Counts: never a total of our PG list as "colleges" (NMC for colleges, MCC for DNB); no college total across MCC matrices; PwD is 0 in every AIQ row — show a PwD column only where it has figures.
- Every figure comes from data: live `{tokens}` (`lib/liveFigures.ts`) or `pageCopy` tokens, never a typed number. A token SQL file or menu SQL file is applied only **after** the release that renders it.
- Copy: no promise of a seat or a result, no negative "no one can promise a seat" lines in sales copy, no package or fee list, no "direct admission"; the refund promise and the Payment & Refund Policy change together. Public pages never say how they are made (no "we check every two minutes").

**After changing data or copy**
- Changing a code default in `PAGE_COPY`: put the old text in `was`, deploy, then run `node --env-file=.env.local scripts/seed_page_copy.mjs` — never before the deploy.
- After an import: `REFRESH MATERIALIZED VIEW CONCURRENTLY seat_options` where it applies, then `bash scripts/revalidate_tags.sh --purge <tags>`; after a hand change to pages, `bash scripts/notify_change.sh …` (`operations.md`).
- Never re-read a page in the request that changed it: use `checkSoon` / `afterResponse` (Next applies `revalidateTag` only when the route returns).
- A block that changes on every render needs `data-nohash`, or the page watcher counts the page as unstable.

**Search answers (the bot)** — every new answer goes through the guards in `lib/searchIntent.ts` (`notOurs`) and `lib/officialAnswer.ts` (`wrongYear`, `wrongExam`, `pastDeadline`, `offTopic`, `heldRoundDates`). Audit by reading every new answer off the live page (`scripts/tmp/bot_answers_since.mjs`) — `bot-and-outreach.md`.

**Front end**
- No dark heroes; tokens only (dark mode must work); no new `max-w-7xl` (width is `--page-max`); never redefine an existing utility class (`.glass-dark` lesson).
- A client component that formats a date passes `timeZone: "Asia/Kolkata"` (hydration error #418 otherwise).
- Nothing may appear under the pointer between a press and its release; anything fixed to the viewport drawn on load is an LCP candidate.
- `htmlLimitedBots: /.*/` in `next.config.mjs` stays (metadata in `<head>`); re-check it at every Next upgrade.
- A module a client component imports must not import the database (`postgres` in a client bundle breaks the build) — keep shared constants in import-free files.

**Server, edge and secrets**
- `integrations` is server-only: never in `/api/content`, never imported by a client component. Claude never handles a key: the owner pastes keys into the admin.
- The Pages custom domain `www` stays a DNS-only CNAME to `admissionhands-edge.pages.dev`; pointing it at other Cloudflare addresses gives error 1000 and Pages deactivates the domain (tried 2026-12-15, `operations.md`).
- The origin's redirect to www carries `Cache-Control: no-store`; never probe the origin without the edge key.
- sharp is pinned and its AVIF decode is checked on the server before a release; `deploy_oracle.sh` refuses a release whose sharp reports no libheif.

**WhatsApp and leads** — never send a message to the `+91 90000 001xx` test numbers (real people); never raise the OTP cap on a personal number; a code's digits are never stored; a phone written to the Google Sheet always gets the leading apostrophe; never lock with an advisory lock through the pool (`whatsapp-and-leads.md`). Telegram links on the site are the request-to-join link only.

**Database traps** — `db.execute` returns `jsonb` as a string; Drizzle expands a JS array into `$1, $2…` (use `sql.join`, and cast parameters passed to `concat_ws` / `format`); categories are unique on `(code, scheme)` and NULLs are distinct.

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

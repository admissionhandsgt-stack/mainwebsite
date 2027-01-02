# Operations: deploy, edge, monitoring, checks — detail moved from CLAUDE.md (2026-12-18)

Covers: Deployment detail (Caddy, images, Cloudflare, Oracle, the in-country edge, critical path), Google Cloud alarms and backups, checking the work, analytics, audit history, known gaps.
Moved word for word; the hard rules from here are also summarised in CLAUDE.md.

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
| `scripts/audit_site.mjs` | Renders every route in Chromium at 390px and 1440px: headings, labels, tap targets, text sizes, metadata, broken images and links, console errors. `--part k/n` runs every n-th route: start 4 parts side by side (2027-01-02) |
| `scripts/check_foot.mjs` | What a finger really hits at the foot of the screen — cookie choice, nudges, sticky bars, round buttons — at 360, 390, 1024 and 1440px (2027-01-02: the round "Call Expert" button lay over the cookie choice's "OK" on every phone). ~40 s; takes a base URL |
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

**A date after today is a deadline, never the publication day (2026-12-22).** The Round 3 page said "MCC posted a notice for
Round 3 on 24 Dec 2026" on the 22nd, and the cut off page "Updated 23 Dec": the only date in "available upto 02:00 PM of
23.12.2026" was stored as `published_on`. `extractItems` now takes only dates up to today (IST) as the publication day; a later
one is `due`, so the alert also expires with it, and a notice whose deadline is more than two days off is no longer dropped.
`normalise` (Zyn) drops a `published_on` after the approval day. A null `published_on` means "no date printed": readers fall
back to `first_seen` (IST). Rows corrected by `scripts/sql/notice_dates_2026_12_22.sql`.

**The feed's word list and the reduction notice (2026-12-30).** `extractItems` keeps a title only when it has a word of
`EVENT` in it. "On the requests received from candidates, the resignation portal has been extended till 10:00 AM on
31.12.2026" (MCC, 29 Dec) has none and was dropped, and so were "Lowering / Reduction / Relaxation of qualifying percentile
for NEET-PG 2026" — the notice /neet-pg-cut-off-reduction and its alarm wait for, with NBEMS's own list 403 since October.
`CENTRAL_EVENT` adds percentile, qualifying, resign, surrender, extended, postponed and on hold for MCC and NBEMS only.
Test a likely title with `scripts/tmp/feed_titles_1230.ts` whenever either list changes. The same day PTI's report of
25 Dec (a proposal to lower the percentile; Round 3 on hold) went into the admin's rows
(`scripts/sql/percentile_proposal_2026_12_30.sql`): attributed and dated, never as MCC's word. When a decision comes, empty
`page.pg_cut_reduction.seo_description_denied` and check the Round 3 row's `resumed`.

**Boards read at the wrong page (2027-01-02).** Gujarat, Maharashtra and Punjab had never given a notice, and Chhattisgarh and
West Bengal none since October: the feed read their front pages, which answer 200 and carry no notice. Gujarat's Round 3
schedule of 2 Jan was on no page of ours. Now:
- `gj-pg`, `gj-ug`, `mh-pg`, `wb-pg`, `cg-dme`, and two new ones, `mp-pg` and `goa`, are the pages the notices are on. The old
  entries stay with `off: "<why>"` — not read, but their hosts keep the state's links "official" (Zyn's check, the "official
  website" answers). Not readable from our server and left to Zyn: UP, J&K, Uttarakhand, Haryana, Rajasthan, Punjab, Odisha.
- `level` on a source: its titles need not say PG or UG ("Advertisement for 3rd Round Online Registration").
- `dateHeading`: Gujarat prints "[Date: 02-Jan-2027 01:30 PM]" over a block of links. `newYearSlip`: MP's "(01.01.2026)" above a
  notice of 15.12.2026 is January 2027.
- **`watchQuiet`:** a source that gives nothing for 24 hours is told to the team once on Telegram, and again when it reads
  (state in `integrations`, key `feed.quiet`). Mahacet's address carries the year (`medical2026…`), so it will fire next season.
- A state board's MD/MS round notices from our own feed now show on the state round pages beside Zyn's
  (`ownFeed` in lib/stateRoundPages.ts; state-rounds.md).
- Test: `npx tsx scripts/mcc/test_state_notices.ts` (part of `npm run test:mcc`).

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

**Pointing www at other Cloudflare addresses does NOT work — tried and removed the same day (2026-12-15).** Other
Cloudflare ranges (104.17 / 104.18 / 172.64 / 162.159) are answered in India for Jio and Airtel, and a request sent to
them with Host www is served by our Pages site — but only while www's own DNS record is the CNAME to
`admissionhands-edge.pages.dev`. A canary Pages domain (`edge-canary`) pointed at those addresses showed what happens
otherwise: Cloudflare answers **error 1000 "DNS points to prohibited IP"** (pages 403, static files hang), and within
minutes **Pages deactivates the custom domain**, which stays 522 even after the record points back to pages.dev. So any
"fast" DNS for www — an A record, a CNAME to a name of ours holding Cloudflare addresses, a watchdog switching between
them — takes the site down and cannot recover by itself. A watchdog for it (`lib/edgeRoute.ts`, cron, Admin → Fast India
routing) was built, caught by the canary before it was ever switched on, and reverted; www was never touched. **A Pages
custom domain's record must stay the CNAME to pages.dev.** A Pages-API status of "active" is not proof a route works —
fetch through it. Faster Indian edges need a different provider or plan, not a DNS trick.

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
10. **BDS fees carry no quota**, and about a third of MBBS seats still have none in the predictor: colleges with no official
   2026-27 fee, a fee printed per semester, and seats whose label is not certain (migration 0071).
11. 7 possibly-unused images in `public/assets/images/` (`hero/neet-hero.avif`, `hero/dy-patil-mumbai.avif`,
    `hero/india-medical-college-campus.avif`, `hero/medical-admission-counselling-session.avif`,
    `hero/neet-counselling-students.avif`, `hero/services_hero_counselor.avif`, `exam/neet-exam.avif`).
    Check `media_assets` before deleting — the homepage CtaBand still uses the counselling-session one.

### Waiting on the user

- Change the admin password (currently a generated one from setup).

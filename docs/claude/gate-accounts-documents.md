# Gate, accounts and documents — detail moved from CLAUDE.md (2026-12-18)

Covers: The lead gate's history, the old paywall rule (superseded), accounts, what the gate asks for, the document vault.
Moved word for word; the hard rules from here are also summarised in CLAUDE.md.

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


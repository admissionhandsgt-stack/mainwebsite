# WhatsApp and leads — detail moved from CLAUDE.md (2026-12-18)

Covers: WhatsApp verification and OTP (WAHA, Cloud API, outages, templates, follow-ups), lead alerts, the counsellors' Google Sheet and AH Counselor app, the fee PDF on WhatsApp.
Moved word for word; the hard rules from here are also summarised in CLAUDE.md.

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


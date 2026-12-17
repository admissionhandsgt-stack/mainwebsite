# Research bot, search answers and outreach — detail moved from CLAUDE.md (2026-12-18)

Covers: The research bot and search answers (guards, Gemini official answers, audits), title test, quick form, taps, datasets, outreach email + Telegram, OCR bridge.
Moved word for word; the hard rules from here are also summarised in CLAUDE.md.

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


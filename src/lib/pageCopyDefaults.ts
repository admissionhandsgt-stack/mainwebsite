/**
 * Every page's editable words, in one registry (2026-10-18).
 *
 * Each entry is one group in Admin → Content → Text & numbers. A field's
 * `value` is the shipped default: `scripts/seed_page_copy.mjs` creates the
 * `site_settings` row `<key>.<field>` with it (never overwriting an edit), and
 * lib/pageCopy.ts falls back to it when the admin's value is blank. `{tokens}`
 * in braces are filled with the page's live figures — the label lists which.
 *
 * Plain data and erasable types only: the seed script imports this file
 * directly with Node.
 *
 * Changing a default: the seeded row holds the old default, and a stored value
 * wins over the code. Put the old text in `was` — the seed replaces a row that
 * still holds exactly that text, and leaves a row somebody edited alone.
 */
export interface CopyField {
  label: string;
  value: string;
  long?: boolean;
  /** Earlier defaults that a re-seed may replace (only while the row still holds one verbatim). */
  was?: string[];
}
export interface CopyGroup {
  group: string;
  fields: Record<string, CopyField>;
}

const hero = (fields: Record<string, CopyField>): Record<string, CopyField> => fields;

export const PAGE_COPY = {
  "site.state_notices": {
    group: "Site: latest notices on state pages",
    fields: {
      eyebrow: { label: "Eyebrow — {state}, {exam}, {year}", value: "{state} · {exam} {year}" },
      title: { label: "Heading — {state}, {exam}, {year}", value: "{state} counselling {year}: latest notices" },
      intro: {
        label: "Line under the heading",
        value: "Newest first, each linked to the counselling authority's own notice — schedules, merit lists, seat matrices and allotments.",
        long: true,
      },
      note: {
        label: "Small print under the list",
        value: "Dates in a notice can change. The authority's latest notice is the final word.",
      },
    },
  },
  "site.schedule_revision": {
    group: "Site: MCC dates may change",
    fields: {
      lead: { label: "Opening words — {round}, {date}", value: "MCC posted a notice for {round} on {date}:" },
      note: {
        label: "What it means",
        value: "The dates shown here may change. MCC's notice is the final word — check it before you register, fill or lock choices.",
        long: true,
      },
      link: { label: "Link to MCC's notice", value: "Read MCC's notice" },
    },
  },
  "page.pg_low_clinical.hero": {
    group: "Page: low score clinical branches",
    fields: {
      // Ad-style since 2026-11-10 (owner: "marketing ads ki trh banana tha… users ko target kare, keywords target kare").
      eyebrow: { label: "Hero eyebrow", value: "NEET PG {now_year} · low rank, clinical branch", was: ["NEET PG · clinical branch at a low rank"] },
      title: { label: "Hero title", value: "NEET PG low rank?", was: ["Low score,"] },
      accent: { label: "Hero title, coloured part", value: "A clinical branch is still possible.", was: ["clinical branch"] },
      subtitle: {
        label: "Hero line (when the figures are missing)",
        value: "Where MD Medicine, Surgery, Orthopaedics and the other clinical branches still went at a low NEET PG rank — read from MCC's own results.",
        long: true,
      },
      answer: {
        label: "Quick answer under the title — {year}, {med_rank}, {med_score}, {surg_rank}, {deep_branch}, {deep_rank}, {deep_score}, {ranked}",
        value:
          "In {year}, MD General Medicine went to AIR {med_rank} (score {med_score}) and MS General Surgery to AIR {surg_rank} — on deemed universities' paid seats, out of {ranked} ranked. Which college, in which round, at what fee: that is the plan our counsellors make with you.",
        long: true,
        was: [
          "Yes. In {year}, MD General Medicine went to AIR {med_rank} (score {med_score}) on deemed universities' paid seats, and {deep_branch} to AIR {deep_rank} (score {deep_score}) — out of {ranked} ranked. Government seats close far earlier; the low-rank clinical seats are paid seats, DNB and the later rounds.",
        ],
      },
      cta: { label: "Hero button", value: "Get my clinical seat plan", was: ["Check my clinical chances"] },
      source: {
        label: "Source line — {year}, {now_year}",
        value:
          "From MCC's published allotment results for {year} and {now_year} so far. Each figure is the last rank admitted over three or more colleges; the score is from NBEMS's own result.",
        long: true,
      },
    },
  },
  "page.pg_statistics.hero": {
    group: "Page: NEET PG & medical seats statistics",
    fields: {
      eyebrow: { label: "Hero eyebrow", value: "NEET PG · in numbers" },
      title: { label: "Hero title", value: "NEET PG & medical seats" },
      accent: { label: "Hero title, coloured part", value: "statistics" },
      subtitle: {
        label: "Hero line (when the figures are missing)",
        value: "How many sat NEET PG, how many MD/MS seats India has, how many MCC allots in each round — counted from NBEMS's results, NMC's register and MCC's own files.",
        long: true,
      },
      answer: {
        label: "Quick answer under the title — {now_year}, {ranked}, {md_ms_seats}, {per_seat}, {mcc_seats}, {round1}",
        value:
          "NEET PG {now_year} ranked {ranked} candidates for {md_ms_seats} MD/MS seats on NMC's register — about {per_seat} for every seat. MCC's {now_year} matrix lists {mcc_seats} seats, and its round 1 allotted {round1}.",
        long: true,
      },
      cta: { label: "Hero button", value: "Check what my rank gets" },
      source: {
        label: "Source line — {nmc_date}",
        value: "From NBEMS's NEET PG result, NMC's college and course register (as of {nmc_date}) and MCC's seat matrix and allotment results. Updated when any of them changes.",
        long: true,
      },
    },
  },
  "page.pg_statistics.body": {
    group: "Page: NEET PG & medical seats statistics",
    fields: {
      scores_title: { label: "Scores section title", value: "Candidates and the score at each rank" },
      seats_title: { label: "Seats section title", value: "PG seats on NMC's register" },
      kinds_title: { label: "Clinical split title", value: "How many of them are clinical" },
      branches_title: { label: "Branches section title", value: "Seats by branch" },
      matrix_title: { label: "MCC matrix title", value: "What MCC's counselling fills" },
      rounds_title: { label: "Rounds title", value: "Seats allotted, round by round" },
      money_title: { label: "Stipend and fees title", value: "Stipend and fees" },
      counsel_title: { label: "Counsellor block title", value: "Numbers tell you the market. Your list is personal." },
      counsel_body: {
        label: "Counsellor block text",
        value:
          "Which of these seats your rank, category and domicile can actually reach — and in which round — is a list we make with you, college by college, with the fee, bond and stipend beside each.",
        long: true,
      },
      faq_title: { label: "FAQ title", value: "NEET PG statistics: questions" },
      lead_title: { label: "Enquiry form title", value: "Get your own seat list" },
      lead_body: { label: "Enquiry form line", value: "Tell us your rank and category. A counsellor calls with the colleges your rank reached last year." },
    },
  },
  "page.pg_low_clinical.drop": {
    group: "Page: NEET PG low score — drop or take the seat",
    fields: {
      eyebrow: { label: "Small line over the heading", value: "Round 2 · round 3 · the hardest call" },
      title: { label: "Heading", value: "Drop karein ya seat lein?" },
      subtitle: { label: "English line under the heading", value: "Take the seat or drop a year — how to decide" },
      intro: {
        label: "The paragraph under the heading",
        value: "The question every low-rank candidate faces in round 2 or 3. There is no single right answer — but there is a right way to decide, and it has to be done before the round's deadline, not after it.",
        long: true,
      },
      take_title: { label: "Left box heading", value: "Take the seat when…" },
      take: {
        label: "Reasons to take the seat, one per line",
        value: [
          "It is a branch you would practise for the next thirty years — clinical or not.",
          "Its fee, bond and stipend fit the family's plan, confirmed in writing with the college.",
          "Your score is close to your best. A drop year carries no promise of a better rank: next year's paper and competition are unknown.",
          "A later round can still improve it — Float after round 1, and say yes to an upgrade in rounds 2 and 3.",
        ].join("\n"),
        long: true,
      },
      drop_title: { label: "Right box heading", value: "A drop year makes sense when…" },
      drop: {
        label: "Reasons to drop, one per line",
        value: [
          "Every seat your rank reaches is in a branch you would not practise.",
          "The fee or bond of the seats in reach is beyond what the family can carry.",
          "Something you can fix cost you marks this year, and you can prepare full-time for a year.",
          "You have checked the next exam's eligibility and dates, and what the year will cost.",
        ].join("\n"),
        long: true,
      },
      before_title: { label: "Box under both", value: "Before you decide" },
      before: {
        label: "What to know first, one per line",
        value: [
          "Leaving costs money: a round 2 or later seat you do not join forfeits the security deposit, and a seat you have joined may carry a seat-leaving penalty.",
          "Once you join a round 3 seat you cannot resign it, and the stray round is only for candidates who hold no seat.",
          "A seat you give up goes to the next candidate at once — it does not wait for you.",
          "Talk it through with a counsellor who has seen the same rank's outcomes before — before the deadline.",
        ].join("\n"),
        long: true,
      },
      rules_note: { label: "Line under the box", value: "Every rule above is from MCC's 2026 counselling bulletin." },
      rules_link: { label: "Link to the rules", value: "Round by round rules →" },
      cta: { label: "Button", value: "Talk it through before the deadline" },
      wa_text: { label: "WhatsApp message, prefilled", value: "Hi, I have a low NEET rank and I am deciding between taking a seat and dropping a year. My rank: ", was: ["Hi, I have a low NEET PG rank and I am deciding between taking a seat and dropping a year. My rank: "] },
    },
  },
  "page.pg_low_clinical.body": {
    group: "Page: low score clinical branches",
    fields: {
      table_title: { label: "Table title", value: "Clinical branches: the last rank admitted" },
      table_intro: {
        label: "Table intro — {year}, {now_year}",
        value:
          "Government seats in MCC's All India Quota (open category), deemed universities' paid seats, and DNB (open), for {year} and {now_year} so far. Which colleges took these ranks, at what fee and bond, is what a counsellor works out with you.",
        long: true,
      },
      routes_title: { label: "Routes title", value: "Where a low-rank clinical seat comes from" },
      routes: {
        label: "Four routes, one per line: title | text — {year}, {deemed_fee}",
        value: [
          "Deemed universities' paid seats | MCC fills them with no category reservation, and in {year} clinical branches went past AIR 1 lakh. They cost more — {deemed_fee} a year for the middle of them.",
          "State management and NRI quotas | Each state fills its private colleges' management and NRI seats in its own counselling, often far below the government seats. Domicile rules decide who may apply.",
          "DNB in hospitals | Clinical DNB seats in private and trust hospitals closed later than government MD/MS seats, and the hospital pays a stipend.",
          "Round 3 and the stray round | Upgrades free seats every round; the widest ranks come at the end. Waiting pays only with a plan for which seat to hold.",
        ].join("\n"),
        long: true,
      },
      counsel_title: { label: "Counsellor block title", value: "What this table cannot tell you" },
      counsel_points: {
        label: "Counsellor block points, one per line",
        value: [
          "Which colleges took a clinical seat at your rank last year — and their fee, bond and stipend",
          "Whether a state's management or NRI quota is open to you, and its deadline",
          "Which round to aim for, and whether to hold a seat or keep upgrading",
          "What three years really cost, and where a college gives instalments",
        ].join("\n"),
        long: true,
      },
      wa_text: { label: "WhatsApp message", value: "Hi, I want a clinical branch. My NEET rank is ___ and category ___. Which colleges are possible?", was: ["Hi, I want a clinical branch in NEET PG. My rank is ___ and category ___. Which colleges are possible?"] },
      urgency: {
        label: "Round strip — {round}, {filling}, {locking} (hidden between rounds)",
        value: "{round} choice filling: {filling}. Locking: {locking}. Get your clinical order checked before you lock — the order decides the seat.",
        long: true,
      },
      bands_title: { label: "Rank bands title", value: "NEET PG rank vs clinical branch: what your rank reached" },
      bands_intro: {
        label: "Rank bands intro — {year}",
        value: "Find your rank. Each card lists the clinical branches whose last seat in {year} went at that rank or later — government seats in the All India Quota, DNB, and deemed universities' paid seats. Which colleges, and at what fee, is the part we work out with you.",
        long: true,
      },
      band_button: { label: "Rank band button", value: "Get colleges for my rank" },
      band_wa: { label: "Rank band WhatsApp message — {rank}", value: "Hi, my NEET rank is around {rank}. Which clinical branches and colleges are possible for me?", was: ["Hi, my NEET PG rank is around {rank}. Which clinical branches and colleges are possible for me?"] },
      cases_types_title: { label: "Cases we work on — title", value: "Cases we work on every season" },
      cases_types_intro: {
        label: "Cases we work on — intro",
        value: "The cases families bring us when the rank looks low, and how our counsellors turn them into a plan. Every case is different; the method is the same — every quota, the right order, every round.",
        long: true,
      },
      case_types: {
        label: "Cases, one per line: who | what we do | where it lands — {med_rank}, {surg_rank}, {deep_rank}, {moved_pct}, {year}",
        value: [
          "AIR 1.2 lakh · wanted MD Medicine | The family had written off a clinical branch. We mapped every deemed university's paid seat in Medicine, matched each fee to their budget and set the order for the later rounds. | MD General Medicine went to AIR {med_rank} on deemed paid seats in {year}.",
          "Just qualified · AIR around 1.6 lakh | Everyone around them said drop a year. We built a last-rounds plan for ENT, Surgery and Orthopaedics on paid seats, with documents and fee ready before the stray round opened. | Clinical paid seats went as far as AIR {deep_rank} in {year}.",
          "AIR 40,000 · government fee only | We kept All India ENT, Ophthalmology and Anaesthesiology high for the later rounds, added DNB Anaesthesiology and Emergency Medicine, and ran the state quota alongside. | A government-fee clinical seat in a later round, or DNB with a stipend.",
          "Holding a non-clinical seat after round 1 | Float or freeze? We worked out which clinical seats round 2 could free at their rank, and what leaving the seat would cost. | {moved_pct}% of PG seat options went to a later rank after round 1 — that is where upgrades come from.",
        ].join("\n"),
        long: true,
      },
      plans_title: { label: "Example plans title", value: "What a counsellor's plan looks like at your rank" },
      plans_intro: {
        label: "Example plans intro — {year}",
        value: "Three example students and the plan we would start them on, built from {year}'s rounds and how the rounds actually move. Your own plan is made on your rank, category, state and budget.",
        long: true,
      },
      plans_note: {
        label: "Example plans note",
        value: "Examples, not students: the plan changes with category, domicile, budget and each round's result.",
        was: ["Examples, not students: the plan changes with category, domicile, budget and each round's result. No one can promise a seat — counselling allots it."],
        long: true,
      },
      eligible_title: { label: "Just eligible title", value: "Just eligible or just qualified in NEET PG? What a low rank can still get" },
      eligible_intro: {
        label: "Just eligible text — {year}, {deep_branch}, {deep_rank}, {deep_score}, {ranked}, {stray}",
        value:
          "Qualified with a low score? In {year}, the deepest clinical seat on deemed universities' paid seats went to AIR {deep_rank} ({deep_branch}, score {deep_score}), out of {ranked} ranked. Past that rank, the clinical seats left are in the states' own management and NRI quotas and in the last rounds — MCC's stray vacancy round alone allotted {stray} seats in {year}. They go to whoever is registered, has a budget ready and is watching the day the list opens.",
        long: true,
      },
      eligible_points: {
        label: "Just eligible checklist, one per line",
        value: [
          "Register in your state's counselling as well as MCC's — a just-eligible rank needs every list",
          "Fix your budget before choice filling: the seats at this rank are paid seats",
          "Keep every document ready for the stray round, which runs on short notice",
          "Never resign a seat you hold without a plan for the next round",
        ].join("\n"),
        long: true,
      },
      eligible_wa: { label: "Just eligible WhatsApp message", value: "Hi, I just qualified NEET with a low score (rank ___, category ___). Which clinical seats can I still try for?", was: ["Hi, I just qualified NEET PG with a low score (rank ___, category ___). Which clinical seats can I still try for?"] },
      scores_title: { label: "Score cards title", value: "NEET PG marks vs clinical branch" },
      scores_intro: {
        label: "Score cards intro — {now_year}, {year}",
        value: "Your NEET PG {now_year} score, the rank it held, and the clinical branches whose seats went that far last year ({year}).",
        long: true,
      },
      category_title: { label: "Category table title", value: "Clinical branch at a low rank for OBC, SC, ST and EWS" },
      category_intro: {
        label: "Category table intro — {year}",
        value: "Government seats in MCC's All India Quota, {year}: the last rank admitted in each category, over three or more colleges. Each state's own quota reserves its seats differently — ask us for yours.",
        long: true,
      },
      lowest_title: { label: "Lowest rank cards title", value: "Lowest NEET PG rank for each clinical branch" },
      strategy_title: { label: "Strategy title", value: "How our counsellors find a clinical seat at a low rank" },
      strategy: {
        label: "Strategy steps, one per line: title | text",
        value: [
          "Every quota you can use | All India Quota, your state's quota, deemed universities, state management and NRI seats where you are eligible — most students fill only one or two.",
          "A seat list built for your rank | Every college that took a clinical branch near your rank last year, with its fee, bond and stipend beside it, so the list is one you can afford.",
          "The order that decides the seat | Choices are filled in the order you would take them, round by round — a clinical seat lower in the list is never lost to a non-clinical one above it.",
          "Freeze, float or upgrade | After every result we decide together whether to hold the seat or go for an upgrade, and what leaving it would cost.",
          "Round 3 and the stray round | The deepest clinical seats come at the end. We track the vacancies and are ready the day the list opens.",
          "Fees in writing | We speak to college offices about instalments and hostel terms, and get the terms in writing before you pay.",
        ].join("\n"),
        long: true,
      },
      cases_title: { label: "Students' seats title (shown only when Admin → Content → \"Low rank clinical: students' seats\" has rows)", value: "Clinical seats our students got at a low rank" },
      cases_intro: {
        label: "Students' seats intro",
        value: "Real students, shared with their permission. Each one is a rank, the seat, and what we did differently.",
        long: true,
      },
      faq_title: { label: "FAQ title", value: "Questions about clinical branches at a low rank" },
      lead_title: { label: "Enquiry form title", value: "Tell us your rank — we will tell you the clinical seats" },
      lead_body: {
        label: "Enquiry form text",
        value: "A counsellor calls with the colleges that took your rank for a clinical branch last year, their fees and bonds, and the round to aim for.",
        long: true,
      },
    },
  },
  "site.playbook": {
    group: "Site: counsellor's playbook (insights on data pages)",
    fields: {
      eyebrow: { label: "Small heading", value: "Counsellor's playbook" },
      claim: {
        label: "The team's line under the points — {years}, {students}",
        value: "{years} years of NEET counselling and {students} students guided. Every strategy we make is for one student — your rank, category, domicile, budget and the career you want after the course.",
        long: true,
      },
      badges: {
        label: "Expertise badges, one per line: figure | words — {years}, {students}, {colleges}, {counsellings}",
        value: [
          "{years} | years of NEET counselling",
          "{students} | students guided to their seats",
          "{colleges} | colleges across India, known seat by seat",
          "{counsellings} | counsellings followed — MCC and every state",
        ].join("\n"),
        long: true,
      },
      cta: { label: "WhatsApp button", value: "Get my personal strategy" },
      call: { label: "Call button", value: "Talk to a counsellor" },
      wa_text: { label: "WhatsApp message — {topic}", value: "Hi, I want a personal counselling strategy ({topic}). My rank is ___ and category ___." },
      note: {
        label: "Small note",
        value: "What we bring is the plan, round by round: every seat your rank can reach, in the right order.",
        was: ["No one can promise a seat: counselling allots it. What we bring is the plan, round by round."],
      },
      branch_title: { label: "Heading — branch pages", value: "How we plan {name} for you — beyond last year's cut-off" },
      branch_points: {
        label: "Four points, one per line: title | text — branch pages",
        value: [
          "Last year's rank is the start, not the answer | {moved_pct}% of PG seat options went to a later rank after round 1. We read how {name} moved round by round and plan which round you aim for.",
          "Every quota, not one | The same {name} seat can be an All India seat, a state seat, a management seat and an NRI seat — each closes at its own rank and fee. Most students fill one or two lists; we check every one you can use.",
          "The college behind the branch | Two {name} seats at the same rank can mean very different training — patient load, stipend, bond, hostel, city. We weigh these with you before the choice list, not after.",
          "Order wins seats | A careless order loses a seat a better one would have won. We build your list in the order you would actually take the seats, and rebuild it every round.",
        ].join("\n"),
        long: true,
      },
      state_title: { label: "Heading — state pages", value: "PG in {name}: what our counsellors check that a table does not" },
      state_points: {
        label: "Four points, one per line: title | text — state pages",
        value: [
          "Two counsellings, one plan | MCC and {name}'s own counselling run side by side, and joining a seat in one can take you out of the other's later rounds. We time every step so you keep the better seat.",
          "Domicile and service rules | {name}'s state quota, its in-service seats and its private colleges' state seats each have their own eligibility. We confirm yours before you register.",
          "Bond and penalty first | Many state government seats carry a service bond and a penalty for leaving. We put the bond beside the stipend, so the choice is made with both in view.",
          "Management seats move late | Private colleges' management and NRI seats often fill in the later rounds. We track them round by round and tell you when to move.",
        ].join("\n"),
        long: true,
      },
      mbbs_state_title: { label: "Heading — mbbs state pages", value: "MBBS in {name}: the counselling plan, not just the cut-off" },
      mbbs_state_points: {
        label: "Four points, one per line: title | text — mbbs state pages",
        value: [
          "State quota and All India Quota together | {name}'s own counselling fills its state seats; MCC fills the All India Quota. We plan both, so a seat in one does not cost you the other.",
          "Domicile decides more than rank | Who counts as a {name} candidate is set by the state's rules. We check your eligibility before you pay a registration fee.",
          "Government, private, deemed — a different fee each | Fees differ several times over between seat types. We match your list to what the family can pay for the whole course.",
          "Rounds change the answer | {moved_pct}% of MBBS seat options went to a later rank after round 1. Knowing when to hold and when to upgrade is where seats are won.",
        ].join("\n"),
        long: true,
      },
      stipend_title: { label: "Heading — stipend pages", value: "Stipend is one number. Here is what we weigh with it." },
      stipend_points: {
        label: "Four points, one per line: title | text — stipend pages",
        value: [
          "Stipend against fee | A high stipend at a high-fee seat can cost more over three years than a smaller stipend at a government seat. We work out the three-year net for every seat on your list.",
          "Stipend against bond | Many of the best-paying government seats carry a service bond. We put both side by side before you choose.",
          "Years two and three | Some colleges raise the stipend every year, some do not. We read all three years, not the first.",
          "What is actually paid | Whether it is paid from the first month, and what is deducted — we ask the college office, so you are not surprised after joining.",
        ].join("\n"),
        long: true,
      },
      fees_title: { label: "Heading — fees pages", value: "Before you pay a PG fee: what our counsellors check" },
      fees_points: {
        label: "Four points, one per line: title | text — fees pages",
        value: [
          "A year or the whole course | Fee notices differ — some print a year, some the whole course, some only the first year. We confirm which before you compare two colleges.",
          "The same branch, five times the fee | At {fee5x} PG colleges one seat's fee is at least five times another's. The quota decides it; we find the least costly seat your rank can reach.",
          "Instalments and terms in writing | We speak to college offices about instalments, hostel and deposits, and get the terms in writing before you pay.",
          "The cost after the fee | A service bond or a seat-leaving penalty can cost more than a year's fee. We check both before you lock.",
        ].join("\n"),
        long: true,
      },
      mbbs_fees_title: { label: "Heading — MBBS fees pages", value: "Before you pay an MBBS fee: what our counsellors check" },
      mbbs_fees_points: {
        label: "Four points, one per line: title | text — MBBS fees pages",
        value: [
          "The seat first, then the college | One college can charge three or four different fees. We work out which kind of seat your rank and home state allow, and only then compare colleges on price.",
          "The whole bill, in writing | Tuition is one line of it. We ask the college for hostel, mess, development fee, deposit and the yearly rise, and get the answer in writing.",
          "State rounds and MCC rounds together | The same budget can reach a management seat in one state and a deemed university through MCC. We plan both counsellings side by side.",
          "Refund and exit rules | What you lose by leaving a seat grows with each round. We read that round's notice with you before any money goes out.",
        ].join("\n"),
        long: true,
      },
      quota_title: { label: "Heading — quota pages", value: "Management and NRI seats: where experience matters most" },
      quota_points: {
        label: "Four points, one per line: title | text — quota pages",
        value: [
          "Eligibility before money | NRI seats need documents and sponsorship as each counselling defines them. We check yours before you pay any registration fee.",
          "Late rounds, wide ranks | Paid seats often fill in the last rounds, far below the government cut-off. We watch them round by round and tell you when to move.",
          "Deemed or state management | The same branch can be a deemed university's paid seat through MCC or a private college's management seat through the state — different fee, rules and deposit. We compare both for you.",
          "Terms in writing | Fees, instalments, hostel and the refund on leaving — agreed in writing with the college before any payment.",
        ].join("\n"),
        long: true,
      },
      cutoff_title: { label: "Heading — cutoff pages", value: "A cut-off table is history. Your plan needs more." },
      cutoff_points: {
        label: "Four points, one per line: title | text — cutoff pages",
        value: [
          "Cut-offs move every round | {moved_pct}% of PG seat options went to a later rank after round 1, and {tighter} seats closed tighter in their last round than in an earlier one. We plan round by round, not from one number.",
          "{quota_types} quotas, {category_codes} category codes | Every counselling names its quotas and categories its own way. We read the ones that are yours and leave out the rest.",
          "Your category, your state, your budget | Two students with the same rank get different lists. Yours is built on your category, domicile, service status and what you can pay.",
          "What moves late | New seats, new colleges and paid seats tend to appear in the later rounds. Years of watching the rounds tell us where to look and when.",
        ].join("\n"),
        long: true,
      },
      marks_title: { label: "Heading — marks pages", value: "Your score is a rank. Your rank is a plan." },
      marks_points: {
        label: "Four points, one per line: title | text — marks pages",
        value: [
          "Same score, different rank each year | A score holds a different rank every year — the paper and the number of candidates change. We plan on your rank, not on last year's marks.",
          "What your rank reaches changes by round | {moved_pct}% of PG seat options went to a later rank after round 1. What you can take in round 3 is not what you can take in round 1.",
          "Category and domicile | Your category and state open seats that the open list does not show. We bring them into your list.",
          "A list you can afford | We place every seat with its fee, bond and stipend, so the list in front of you is one you would actually join.",
        ].join("\n"),
        long: true,
      },
      college_pg_title: { label: "Heading — college pg pages", value: "Before you put {name} in your choices" },
      college_pg_points: {
        label: "Four points, one per line: title | text — college pg pages",
        value: [
          "Which seat at this college | The same college has All India, state, management and sometimes NRI seats, each with its own rank and fee. We tell you which one your rank can reach.",
          "Stipend, bond and hostel together | We read the stipend for all three years beside the bond and the leaving penalty, so the seat is judged as a whole.",
          "Where it sits in your list | We place this college against the others your rank reaches, in the order you would actually take them.",
          "A word with the college | We speak to the college office about fees, instalments and joining, and tell you what they say before you lock.",
        ].join("\n"),
        long: true,
      },
      college_ug_title: { label: "Heading — college ug pages", value: "Before you put {name} in your choices" },
      college_ug_points: {
        label: "Four points, one per line: title | text — college ug pages",
        value: [
          "Which seat at this college | Each kind of seat here closes at its own rank and fee. We tell you which one your rank can reach.",
          "The whole course, not one year | Fee, hostel, deposits and any bond — we add up the whole MBBS course before you choose.",
          "Where it sits in your list | We place this college against the others your rank reaches, in the order you would actually take them.",
          "A word with the college | We speak to the college office about fees and joining, and tell you what they say before you lock.",
        ].join("\n"),
        was: [
          [
            "Which seat at this college | Government, management, NRI and All India seats here each close at their own rank and fee. We tell you which one your rank can reach.",
            "The whole course, not one year | Fee, hostel, deposits and any bond — we add up the whole MBBS course before you choose.",
            "Where it sits in your list | We place this college against the others your rank reaches, in the order you would actually take them.",
            "A word with the college | We speak to the college office about fees and joining, and tell you what they say before you lock.",
          ].join("\n"),
        ],
        long: true,
      },
    },
  },
  "page.login": {
    group: "Page: sign in / create account",
    fields: {
      eyebrow: { label: "Hero eyebrow", value: "Your free AdmissionHands account" },
      title: { label: "Hero title", value: "Your NEET seat plan," },
      accent: { label: "Hero title, coloured part", value: "in one account." },
      subtitle: {
        label: "Hero line — {years}, {students}",
        value: "MBBS or MD/MS: the colleges your rank reached, your chance at each, fees, your documents, and an expert counsellor who already knows your profile. {years} years, {students} students guided.",
        long: true,
      },
      benefits_title: { label: "Benefits heading", value: "What your free account gives you" },
      benefits: {
        label: "Benefits, one per line: title | text",
        value: [
          "Your colleges, with your chance | Every college your NEET rank reached last year, marked High, Good, Possible or Reach, with an approximate fee — MBBS, BDS and MD/MS.",
          "Latest updates, picked for you | MCC's and your home state's newest notices — round dates, results, seat matrices — on your account as they come out, and the result alert on our Telegram channel.",
          "A counsellor who already knows you | One tap asks for a call; the counsellor has your rank, budget and branches before saying hello.",
          "Your profile, remembered | Rank, category, state and budget saved once; the predictor and every page open where you left off.",
          "Your documents in one place | Upload the counselling documents once; our team checks the set before reporting day.",
          "Expert Counselling when you want it | The strategists who plan every round: choice order, float or freeze, fees in writing. You hear the fee before anything starts.",
          "Sign in from any device | Your number and a password, or a code on WhatsApp — no app to install.",
        ].join("\n"),
        long: true,
      },
      steps_title: { label: "How-to heading", value: "How to use it" },
      steps: {
        label: "Steps, one per line",
        value: [
          "Create the account with your mobile number — a code on WhatsApp confirms it.",
          "Add your rank, category and budget — about a minute.",
          "See your colleges with your chance, then talk to an expert about the order and the rounds.",
        ].join("\n"),
        long: true,
      },
      trust: {
        label: "Small line under the steps",
        value: "Free. Your number is how we reach you about counselling and nothing else — never sold or passed on.",
        long: true,
      },
      // The form (owner, 2026-11-11: "ye sab admin se manageable banao").
      secure_chip: { label: "Form: the small chip above the tabs", value: "Secure · verified by a WhatsApp code" },
      tab_signin: { label: "Form: first tab", value: "Sign in" },
      tab_signup: { label: "Form: second tab", value: "Create free account" },
      tab_signup_short: { label: "Form: second tab on a phone (short)", value: "Create account" },
      signin_title: { label: "Form, sign in: heading", value: "Welcome back" },
      signin_text: {
        label: "Form, sign in: line under the heading",
        value: "Your mobile number, then your password — or a code on WhatsApp if you have not set one.",
        long: true,
      },
      signin_button: { label: "Form, sign in: button", value: "Sign in" },
      signup_title: { label: "Form, create account: heading", value: "Create your free account" },
      signup_text: {
        label: "Form, create account: line under the heading",
        value: "Your number, your name, your rank. We send a code on WhatsApp to confirm the number is yours.",
        long: true,
      },
      signup_button: { label: "Form, create account: button", value: "Create my account" },
      no_account: {
        label: "Form: when a number has no account yet (on the sign-in tab)",
        value: "There is no account with this number yet. Create a free one — it takes a minute.",
        long: true,
      },
      privacy: {
        label: "Form: line under the button",
        value: "Your number is how we reach you about counselling, and nothing else. It is never sold or passed on.",
        long: true,
      },
      team_line: {
        label: "Line beside the counsellors' faces (after their first names)",
        value: "— expert admission strategists, on WhatsApp every day, 10 AM – 10 PM.",
        long: true,
      },
      // The brand panel's chips and preview cards.
      stat_years: { label: "Panel chip after the years figure", value: "years of NEET counselling" },
      stat_students: { label: "Panel chip after the students figure", value: "students guided" },
      stat_colleges: { label: "Panel chip after NMC's college count", value: "medical colleges known seat by seat" },
      card_colleges_title: { label: "Card 1 (colleges): heading", value: "Your colleges" },
      card_colleges_tag: { label: "Card 1 (colleges): small tag", value: "MBBS · BDS · MD/MS" },
      card_colleges_note: { label: "Card 1 (colleges): line at the foot", value: "An approximate fee beside every college." },
      card_notice_title: { label: "Card 2 (latest notice): heading — the notice itself is the newest on the alerts bar", value: "Latest notice" },
      card_notice_note: {
        label: "Card 2 (latest notice): line under the notice",
        value: "MCC's and your home state's notices, on your account as they come out.",
        long: true,
      },
      card_counsellor: {
        label: "Card 3: the counsellor shown — akhtar-khan, nitin-tomar, gulshan-tomar or dev-kumar",
        value: "gulshan-tomar",
      },
      card_counsellor_title: { label: "Card 3: the counsellor's title (blank: the title on their card page)", value: "Admission Counsellor & Strategist" },
      card_counsellor_hours: { label: "Card 3: the green line under the name", value: "On WhatsApp, 10 AM – 10 PM" },
      card_counsellor_text: {
        label: "Card 3: the line under the counsellor",
        value: "Your counsellor sees your rank, budget and branches before the first call.",
        long: true,
      },
      card_whatsapp_label: { label: "Card 3: WhatsApp button", value: "WhatsApp" },
      card_call_label: { label: "Card 3: call button", value: "Call" },
      card_whatsapp_message: {
        label: "Card 3: the message WhatsApp opens with",
        value: "Hi, I am creating my AdmissionHands account and would like to talk to a counsellor.",
        long: true,
      },
      card_docs_title: { label: "Card 4 (documents): heading", value: "Your documents" },
      card_docs_count: { label: "Card 4 (documents): count — {docs}", value: "{docs} on the list" },
      card_docs: {
        label: "Card 4 (documents): one per line, document | status (a status with “upload” or “pending” shows grey)",
        value: ["Result / rank letter | Checked", "Domicile certificate | Checked", "Category certificate | Upload"].join("\n"),
        long: true,
      },
      preview_note: {
        label: "Line under the cards",
        value: "A preview of the account — your own colleges, notices and documents appear once you sign in.",
        long: true,
      },
    },
  },
  // The counselling-guidance pages by state (2026-11-11, owner: "best NEET (PG) counsellor in <state>… MBBS ke sath + PG
  // alag"): /counselling/neet-pg/<state> and /counselling/mbbs/<state>. Words here; every figure is a live {token}.
  // A FAQ or line whose figures a state does not have is left out by the page, never printed half-filled.
  "page.counsel_pg": {
    group: "Page: NEET PG counselling by state (service pages)",
    fields: {
      seo_title: {
        label: "Search title, when a round's result is out and the authority is known — {state}, {year}, {round_label} (\"Round 2 Result\", or \"Round 3 Notice\" once the state has posted one)",
        value: "{state} NEET PG Counselling {year}: {round_label} & Official Site",
        was: ["NEET PG Counselling in {state} {year}: Expert Counsellors"],
      },
      seo_title_mid: { label: "Search title, shorter, with the round — {state}, {year}, {round_label}", value: "{state} NEET PG Counselling {year}: {round_label} & Notices" },
      seo_title_plain: { label: "Search title, before any round's result — {state}, {year}", value: "{state} NEET PG Counselling {year}: Rounds, Notices & Official Site" },
      seo_title_short: {
        label: "Search title, shortest (used when the others are over 65 characters)",
        value: "{state} NEET PG Counselling {year}",
        was: ["NEET PG Counselling in {state} {year}"],
      },
      seo_description: {
        label: "Search description — {state}, {year}, {round_line} (\"Round 3 notice (12 Dec), round 2 result out, \" or empty), {authority}, {mdms}, {money_part} (\", fees and stipend\" as the page shows them, or empty)",
        value: "{state} NEET PG counselling {year}: {round_line}notices and official site of {authority}, {mdms} MD/MS colleges{money_part} — plus expert help.",
        long: true,
        was: [
          "NEET PG counselling guidance for {state} {year}: {authority} and MCC rounds planned with you, {mdms} MD/MS colleges, {nmc_seats} PG seats, fees, stipend and bond — by counsellors with {years} years and {students} students guided.",
        ],
      },
      seo_description_short: {
        label: "Search description, shorter (used when the first is over 160 characters) — {state}, {year}, {round_line}, {mdms}, {money_part}",
        value: "{state} NEET PG counselling {year}: {round_line}latest notices, official site, {mdms} MD/MS colleges{money_part} — plus expert help.",
        long: true,
      },
      seo_description_noauth: {
        label: "Search description where no state authority is listed (no official site on the page) — {state}, {year}, {round_line}, {mdms}, {money_part}",
        value: "{state} NEET PG counselling {year}: {round_line}latest notices, who fills its seats, {mdms} MD/MS colleges{money_part} — plus expert help.",
        long: true,
      },
      eyebrow: { label: "Hero eyebrow — {state}", value: "NEET PG counselling · {state}" },
      title: { label: "Hero title — {state}, {year}", value: "{state} NEET PG counselling {year}:", was: ["NEET PG counselling in {state},"] },
      accent: { label: "Hero title, coloured part — {year}", value: "rounds, notices and expert help", was: ["planned with an expert in {year}"] },
      subtitle: {
        label: "Hero line — {state}, {authority}, {years}, {students}",
        value: "{state}'s MD/MS seats are filled two ways: {authority} runs the state quota, and MCC fills the All India Quota and the deemed universities. Our counsellors plan both with you, round by round — {years} years, {students} students guided.",
        long: true,
      },
      cta: { label: "Hero button (to the predictor)", value: "Check your colleges free" },
      wa_text: { label: "WhatsApp message — {state}", value: "Hi, I need NEET counselling guidance for {state}.", was: ["Hi, I need NEET PG counselling guidance for {state}."] },
      routes_title: { label: "Section: the two counsellings — heading, {state}", value: "Two ways into a PG seat in {state}" },
      route_state: {
        label: "Section: the state counselling card — {state}, {authority}",
        value: "{authority} — {state}'s own counselling | The state quota seats at government colleges and the private colleges' seats, in the state's merit list. Domicile, service and bond rules are {state}'s own, and change year to year.",
        long: true,
      },
      route_mcc: {
        label: "Section: MCC card — {state}, {mcc_year}, {mcc_total}",
        value: "MCC — the All India counselling | The All India Quota at government colleges, deemed universities and central institutions, open to candidates from every state. MCC's {mcc_year} matrix lists {mcc_total} seats in {state}.",
        long: true,
      },
      money_title: { label: "Section: fees, stipend and bond — heading, {state}", value: "What a PG seat in {state} costs, and pays" },
      money_note: {
        label: "Section: fees — the line under the figures ({bond_caveat} = the bond's source, written by the page)",
        value: "Fees are the middle of what colleges publish for a year, one figure per college; stipend is the median first-year stipend a month. {bond_caveat}",
        long: true,
        was: [
          "Fees are the middle of what colleges publish for a year, one figure per college; stipend is the median first-year stipend a month. Bond terms are as listed for the counselling, not an official notice — confirm with the state's notice or the college before you pay a fee or sign a bond.",
        ],
      },
      how_title: { label: "Section: how we work — heading, {state}", value: "How our counsellors work with {state} students" },
      how_steps: {
        label: "Section: how we work — one per line, title | text ({state}, {authority})",
        value: [
          "Before you register | We check your eligibility for {state}'s quotas — domicile, service, category — against {authority}'s rules for this year, and MCC's.",
          "One list for both counsellings | Every {state} college you can take and MCC's seats across India, in one order built from your rank, budget and branches.",
          "Round by round | When a result is out, we tell you whether to join, float or freeze, and when an upgrade is worth the risk.",
          "Fees and bonds in writing | The fee, deposit and service bond of each college on your list, as the college and the state publish them.",
          "Reporting day | Your documents checked before you travel, so nothing stops you at the college.",
        ].join("\n"),
        long: true,
      },
      faq_title: { label: "FAQ heading — {state}", value: "NEET PG counselling in {state}: common questions" },
      faq_best_q: { label: "FAQ: best counsellor — question", value: "Who is the best NEET PG counsellor in {state}?" },
      faq_best_a: {
        label: "FAQ: best counsellor — answer ({state}, {authority}, {years}, {students})",
        value: "Look for a counsellor who knows both {authority}'s rules and MCC's, plans every round with you, tells you the fee before anything starts, puts its refund terms in writing, and never promises a seat — counselling allots it. AdmissionHands has guided {students} students over {years} years; we work with {state} students on WhatsApp and calls, and from our office in Noida.",
        was: ["Look for a counsellor who knows both {authority}'s rules and MCC's, plans every round with you, tells you the fee in writing before anything starts, and never promises a seat — counselling allots it. AdmissionHands has guided {students} students over {years} years; we work with {state} students on WhatsApp and calls, and from our office in Noida."],
        long: true,
      },
      faq_how_q: { label: "FAQ: how it works — question", value: "How does NEET PG counselling work in {state}?" },
      faq_how_a: {
        label: "FAQ: how it works — answer ({state}, {authority})",
        value: "There are two counsellings. MCC fills the All India Quota and the deemed universities' seats; {authority} fills {state}'s state quota and its private colleges' seats. You can register for both, and a seat taken in one has rules for leaving it in the other — that order is what a counsellor plans with you.",
        long: true,
      },
      faq_seats_q: { label: "FAQ: seats — question", value: "How many PG seats are there in {state}?" },
      faq_seats_a: {
        label: "FAQ: seats — answer ({state}, {nmc_seats}, {nmc_colleges}, {nmc_govt})",
        value: "NMC's register lists {nmc_seats} MD/MS seats in {state} at {nmc_colleges} colleges, {nmc_govt} of them at government colleges. DNB seats in hospitals are counted separately by NBEMS.",
        long: true,
      },
      faq_fee_q: { label: "FAQ: fees — question", value: "What are the PG fees in {state}?" },
      faq_fee_a: {
        label: "FAQ: fees — answer ({state}, {fee_list} = the figures, written by the page)",
        value: "The middle of the yearly fees colleges in {state} publish: {fee_list}. Each college's own fee by branch and quota is on the {state} fee page.",
        long: true,
      },
      faq_bond_q: { label: "FAQ: bond — question", value: "Is there a service bond after PG in {state}?" },
      faq_bond_a: {
        label: "FAQ: bond — answer ({state}, {bond_line} = the figures, {bond_caveat} = their source, both written by the page)",
        value: "{bond_line} {bond_caveat}",
        long: true,
        was: ["{bond_line} These terms are as listed for the counselling, not an official notice — confirm with {state}'s notice or the college before you sign a bond."],
      },
      faq_online_q: { label: "FAQ: online help — question", value: "Can I get NEET PG counselling help for {state} without visiting an office?" },
      faq_online_a: {
        label: "FAQ: online help — answer ({state}, {hours})",
        value: "Yes. Most {state} students work with us on WhatsApp and calls, from registration to reporting. Our office in Noida is open {hours} for those who want to meet.",
        long: true,
      },
      lead_title: { label: "Enquiry form heading — {state}", value: "Planning NEET PG counselling in {state}?" },
      lead_body: {
        label: "Enquiry form line — {state}",
        value: "Tell us your rank, budget and branches. A counsellor plans your {state} and MCC choices with you and tells you the fee before anything starts.",
        long: true,
      },
      links_title: { label: "Links section heading — {state}", value: "{state}: the data behind this page" },
      others_title: { label: "Other states heading", value: "NEET PG counselling in other states" },
    },
  },
  "page.counsel_ug": {
    group: "Page: MBBS counselling by state (service pages)",
    fields: {
      seo_title: { label: "Search title — {state}, {year}", value: "MBBS Counselling in {state} {year}: Expert NEET Counsellors" },
      seo_title_short: { label: "Search title, shorter (used when the first is over 65 characters)", value: "MBBS Counselling in {state} {year}" },
      seo_description: {
        label: "Search description — {state}, {year}, {authority}, {seats}, {colleges}, {years}, {students}",
        value: "MBBS counselling guidance for {state} {year}: {authority} and MCC rounds planned with you, {seats} MBBS seats in {colleges} colleges — by NEET counsellors with {years} years and {students} students guided.",
        long: true,
      },
      eyebrow: { label: "Hero eyebrow — {state}", value: "MBBS counselling · {state}" },
      title: { label: "Hero title — {state}", value: "MBBS counselling in {state}," },
      accent: { label: "Hero title, coloured part — {year}", value: "planned with an expert in {year}" },
      subtitle: {
        label: "Hero line — {state}, {authority}, {seats}, {colleges}, {years}, {students}",
        value: "{state} has {seats} MBBS seats in {colleges} colleges on NMC's register. {authority} fills the state quota; MCC fills the All India Quota, deemed universities and central institutions. Our counsellors plan both with you — {years} years, {students} students guided.",
        long: true,
      },
      cta: { label: "Hero button (to the predictor)", value: "Check your MBBS colleges free" },
      wa_text: { label: "WhatsApp message — {state}", value: "Hi, I need NEET counselling guidance for {state}.", was: ["Hi, I need MBBS counselling guidance for {state}."] },
      routes_title: { label: "Section: the counsellings — heading, {state}", value: "Who fills the MBBS seats in {state}" },
      route_state: {
        label: "Section: the state counselling card — {state}, {authority}",
        value: "{authority} — {state}'s own counselling | The state quota at government colleges, and the private colleges' seats — government, management and NRI — in the state's merit list. Domicile rules are {state}'s own.",
        long: true,
      },
      route_state_no_paid: {
        label: "Section: the state counselling card, where private colleges have no management or NRI quota — {state}, {authority}, {no_paid_note}",
        value: "{authority} — {state}'s own counselling | The state quota at government colleges, and the seats at private colleges. {no_paid_note} Domicile rules are {state}'s own.",
        long: true,
      },
      route_mcc: {
        label: "Section: MCC card — {state}",
        value: "MCC — the All India counselling | 15% of the seats at government colleges (the All India Quota), every seat at deemed universities, and AIIMS, JIPMER and the central universities — open to students from every state, apart from the domicile and internal seats some keep (JIPMER's Puducherry seats, the central universities' internal quotas).",
        long: true,
      },
      counsellings_title: { label: "Section: counsellings in our results — heading, {state}", value: "Counsellings that allotted MBBS seats in {state}" },
      how_title: { label: "Section: how we work — heading, {state}", value: "How our counsellors work with {state} students" },
      how_steps: {
        label: "Section: how we work — one per line, title | text ({state}, {authority})",
        value: [
          "Before you register | Your {state} domicile, category and documents checked against {authority}'s rules for this year, and MCC's.",
          "One list for both counsellings | Government, private and deemed colleges in {state} and across India, in one order built from your rank and budget.",
          "Round by round | When a result is out, we tell you whether to join, upgrade or wait — and what leaving a seat costs.",
          "Fees in writing | Each college's fee, hostel and deposit as the college publishes it, before you choose it.",
          "Reporting day | Your documents checked before you travel, so nothing stops you at the college.",
        ].join("\n"),
        long: true,
      },
      faq_title: { label: "FAQ heading — {state}", value: "MBBS counselling in {state}: common questions" },
      faq_best_q: { label: "FAQ: best counsellor — question", value: "Who is the best NEET counsellor for MBBS in {state}?" },
      faq_best_a: {
        label: "FAQ: best counsellor — answer ({state}, {authority}, {years}, {students})",
        value: "Look for a counsellor who knows both {authority}'s rules and MCC's, plans every round with you, tells you the fee before anything starts, puts its refund terms in writing, and never promises a seat — counselling allots it. AdmissionHands has guided {students} students over {years} years; we work with {state} families on WhatsApp and calls, and from our office in Noida.",
        was: ["Look for a counsellor who knows both {authority}'s rules and MCC's, plans every round with you, tells you the fee in writing before anything starts, and never promises a seat — counselling allots it. AdmissionHands has guided {students} students over {years} years; we work with {state} families on WhatsApp and calls, and from our office in Noida."],
        long: true,
      },
      faq_how_q: { label: "FAQ: how it works — question", value: "How does MBBS counselling work in {state}?" },
      faq_how_a: {
        label: "FAQ: how it works — answer ({state}, {authority})",
        value: "Two counsellings fill {state}'s MBBS seats. MCC fills the All India Quota (15% of government college seats), deemed universities and central institutions; {authority} fills the state quota and the private colleges' seats. Most students register for both — the order in which you take and leave seats is what a counsellor plans with you.",
        long: true,
      },
      faq_seats_q: { label: "FAQ: seats — question", value: "How many MBBS seats are there in {state}?" },
      faq_seats_a: {
        label: "FAQ: seats — answer ({state}, {seats}, {colleges}, {govt_seats}, {govt_colleges})",
        value: "NMC's register lists {seats} MBBS seats in {state} at {colleges} colleges — {govt_seats} of them at {govt_colleges} government colleges, the rest at private colleges and deemed universities.",
        long: true,
      },
      faq_online_q: { label: "FAQ: online help — question", value: "Can I get MBBS counselling help for {state} without visiting an office?" },
      faq_online_a: {
        label: "FAQ: online help — answer ({state}, {hours})",
        value: "Yes. Most {state} families work with us on WhatsApp and calls, from registration to reporting. Our office in Noida is open {hours} for those who want to meet.",
        long: true,
      },
      lead_title: { label: "Enquiry form heading — {state}", value: "Planning MBBS counselling in {state}?" },
      lead_body: {
        label: "Enquiry form line — {state}",
        value: "Tell us your rank and budget. A counsellor plans your {state} and MCC choices with you and tells you the fee before anything starts.",
        long: true,
      },
      links_title: { label: "Links section heading — {state}", value: "{state}: the data behind this page" },
      others_title: { label: "Other states heading", value: "MBBS counselling in other states" },
    },
  },
  "page.counsel_hub": {
    group: "Page: counselling by state (the index)",
    fields: {
      // 2026-12-08: "best neet pg counsellor", "best counsellor for neet pg", "best neet pg counselling services in india" are
      // what Google's autocomplete offers; the title asks the question and the page answers it with what a family can
      // check (the "how to choose" checklist), never a self-awarded "best".
      seo_title: {
        label: "Search title — {year}",
        value: "Best NEET PG Counsellor {year}? How to Choose | Expert Counselling",
        was: ["NEET Counselling by State {year}: MBBS & NEET PG Counsellors", "NEET PG Counsellor {year}: Expert Counselling Guidance, All India"],
      },
      seo_description: {
        label: "Search description — {year}, {years}, {students}",
        value: "Best, trusted or top NEET PG counsellor? Check any, us included: a walk-in office, named counsellors, fee told upfront, refund in writing. {years} years.",
        was: [
          "Best NEET PG counsellor? Check any counsellor, us included: a walk-in office, named counsellors, fee told upfront, refund in writing. {years} years.",
          "Expert MBBS and NEET PG counselling for every state in {year}: each state's counselling authority, seats, fees and how we plan the rounds with you — {years} years, {students} students guided.",
          "Independent NEET PG and MBBS counsellors, {years} years, {students} students guided: MCC and every state's counselling, government, private and deemed seats. Not agents, no seat booking — how to choose a counsellor and spot fraud.",
        ],
        long: true,
      },
      ncr_link: { label: "Link to the Noida & Delhi NCR office page (blank hides it)", value: "Meet your counsellor at our office in Noida (Delhi NCR) →" },
      eyebrow: { label: "Hero eyebrow", value: "Counselling by state" },
      title: { label: "Hero title", value: "NEET counselling guidance," },
      accent: { label: "Hero title, coloured part — {year}", value: "state by state, {year}" },
      subtitle: {
        label: "Hero line — {years}, {students}",
        value: "Every state runs its own counselling beside MCC's, with its own quotas, rules and dates. Pick your state for what its counselling asks of you, and how our counsellors plan it with you — {years} years, {students} students guided.",
        long: true,
      },
      pg_title: { label: "NEET PG list heading", value: "NEET PG (MD/MS) counselling" },
      ug_title: { label: "MBBS list heading", value: "MBBS (NEET UG) counselling" },
    },
  },
  // 2026-12-08 (owner: "noida ka best counsellor, delhi ka best counsellor … target karke upar lao, google + ai"): the
  // one local page, built on the real office (the Google Business Profile's place). Never a page per city: one office.
  "page.counsel_ncr": {
    group: "Page: NEET PG counsellor in Noida & Delhi NCR (/neet-pg-counsellor-noida-delhi)",
    fields: {
      seo_title: { label: "Search title — {year}", value: "NEET PG Counsellor in Noida & Delhi NCR {year}: Walk-in Office" },
      seo_description: {
        label: "Search description — {years}, {students}",
        value:
          "Looking for a trusted NEET PG counsellor in Noida or Delhi? A walk-in office in Sector 32, Noida, open daily: named counsellors for MCC, Delhi, UP and Haryana rounds.",
        was: [
          "Walk-in NEET PG counselling office in Sector 32, Noida, open daily 10 AM to 10 PM: named counsellors for MCC, Delhi, UP and Haryana rounds. {years} years.",
        ],
        long: true,
      },
      eyebrow: { label: "Hero eyebrow", value: "Our office · Sector 32, Noida" },
      title: { label: "Hero title", value: "NEET PG counsellor in Noida," },
      accent: { label: "Hero title, coloured part — {year}", value: "for Delhi NCR, {year}" },
      subtitle: {
        label: "Hero line — {years}, {students}",
        value:
          "Meet your counsellor at our office in Bhutani City Centre, Sector 32, Noida — or on WhatsApp and video from anywhere. One counsellor plans MCC's rounds and your state's with you, from choice filling to reporting. {years} years, {students} students guided.",
        long: true,
      },
      visit_title: { label: "Office section heading", value: "Visit our office in Noida" },
      visit_note: {
        label: "Line under the address — {hours}",
        value: "Open {hours}. Call or WhatsApp before you come, so your counsellor has your rank, category and state ready.",
        long: true,
      },
      directions: { label: "Directions button", value: "Directions on Google Maps" },
      reviews: { label: "Reviews link", value: "Our reviews on Google" },
      team_title: { label: "Team heading", value: "The counsellors you will meet" },
      team_intro: {
        label: "Line under the team heading",
        value: "Named counsellors with their own numbers — the same people from your first call to the day you report.",
        long: true,
      },
      where_title: { label: "Counsellings heading", value: "Which counselling an NCR student registers for" },
      where_intro: {
        label: "Line under the counsellings heading",
        value:
          "Your rank counts in MCC's All India rounds wherever you live. Which state counselling you can also join depends on your domicile and where you did your MBBS — your counsellor checks yours before registration closes.",
        long: true,
      },
      where_items: {
        label: "One card per line: who | what applies | link words | link (a page of this site) — {year}",
        value: [
          "Everyone | MCC's All India Quota of government colleges, the deemed universities and the central institutions — open to every NEET PG rank in India. | NEET PG counselling {year} | /neet-pg-counselling/{year}",
          "Delhi | Delhi's university quotas are filled in MCC's counselling; who is eligible depends on where you did your MBBS. | Delhi NEET PG counselling | /counselling/neet-pg/delhi",
          "Noida, Greater Noida, Ghaziabad | Uttar Pradesh runs its own state counselling for government and private colleges; your domicile decides which seats you can take. | Uttar Pradesh NEET PG counselling | /counselling/neet-pg/uttar-pradesh",
          "Gurugram, Faridabad | Haryana runs its own MD/MS counselling for the state's seats. | Haryana NEET PG counselling | /counselling/neet-pg/haryana",
          "From another state | Private seats some states open to other states' candidates, beside MCC's rounds. | Open states | /neet-pg-open-states",
        ].join("\n"),
        long: true,
      },
      colleges_title: { label: "City links heading", value: "MD/MS colleges in Delhi NCR, city by city" },
      faq_title: { label: "FAQ heading", value: "Questions Delhi NCR families ask" },
      faqs: {
        label: "FAQs, one per line: question | answer — {years}, {students}, {address}, {hours}",
        value: [
          "Who is the best NEET PG counsellor in Delhi? | Judge any counsellor in Delhi NCR, us included, by what you can check: an office you can walk into, counsellors with names, the fee told before anything starts, refund terms in writing, and the official notice behind every rule. Ours is at {address}, open {hours}.",
          "Who is the best NEET PG counsellor in Noida? | No list can tell you that; the same checks can. Meet the counsellor who will handle your case, ask for the fee and the refund terms in writing, and ask which official notice a rule comes from. Our office is in Noida itself, at {address}, and our counsellors' names and numbers are on our team page: check us on each point.",
          "Is there a trusted NEET PG counsellor near me in Noida or Delhi? | Trust the one you can check: ours is a walk-in office in Bhutani City Centre, Sector 32, Noida, open {hours}, where you meet the named counsellor who will handle your case, hear the fee before anything starts and get the refund terms in writing. Families from Delhi, Ghaziabad and Greater Noida usually visit once and do the rest on WhatsApp and calls.",
          "Do I have to visit the office? | No. The choice lists, round decisions and document checks happen on WhatsApp and calls, so students anywhere in India work with us. A visit is for those who want to meet their counsellor.",
          "How much does NEET PG counselling cost? | Your counsellor tells you the fee for your course and counselling before anything starts. The rank check and the first call are free.",
          "Is the counselling fee refundable? | Yes. If no seat is allotted to you in the counsellings we handle, our counselling service charges are refunded in full. Fees paid to MCC, a state authority or a college follow their own rules. The terms are in our payment and refund policy.",
          "Can a counsellor in Delhi or Noida get me direct admission? | Nobody can. Every MD/MS seat, management and NRI seats included, is allotted through counselling (NMC's PG Medical Education Regulations 2023, regulation 4.3). If someone offers you a seat, send us the offer and we check it free.",
          "Noida ya Delhi mein NEET PG counsellor kahan milega? | Hamara office Bhutani City Centre, Sector 32, Noida mein hai, roz {hours}. Aane se pehle call ya WhatsApp kar dijiye, taaki counsellor aapka rank aur category dekh kar baithe.",
        ].join("\n"),
        was: [[
          "Who is the best NEET PG counsellor in Delhi? | Judge any counsellor in Delhi NCR, us included, by what you can check: an office you can walk into, counsellors with names, the fee told before anything starts, refund terms in writing, and the official notice behind every rule. Ours is at {address}, open {hours}.",
          "Who is the best NEET PG counsellor in Noida? | No list can tell you that; the same checks can. Meet the counsellor who will handle your case, ask for the fee and the refund terms in writing, and ask which official notice a rule comes from. Our office is in Noida itself, at {address}, and our counsellors' names and numbers are on our team page: check us on each point.",
          "Is there a NEET PG counsellor near me in Noida or Delhi? | Yes: our office is in Bhutani City Centre, Sector 32, Noida, open {hours}. Families from Delhi, Ghaziabad and Greater Noida usually visit once and do the rest on WhatsApp and calls.",
          "Do I have to visit the office? | No. The choice lists, round decisions and document checks happen on WhatsApp and calls, so students anywhere in India work with us. A visit is for those who want to meet their counsellor.",
          "How much does NEET PG counselling cost? | Your counsellor tells you the fee for your course and counselling before anything starts. The rank check and the first call are free.",
          "Is the counselling fee refundable? | Yes. If no seat is allotted to you in the counsellings we handle, our counselling service charges are refunded in full. Fees paid to MCC, a state authority or a college follow their own rules. The terms are in our payment and refund policy.",
          "Can a counsellor in Delhi or Noida get me direct admission? | Nobody can. Every MD/MS seat, management and NRI seats included, is allotted through counselling (NMC's PG Medical Education Regulations 2023, regulation 4.3). If someone offers you a seat, send us the offer and we check it free.",
          "Noida ya Delhi mein NEET PG counsellor kahan milega? | Hamara office Bhutani City Centre, Sector 32, Noida mein hai, roz {hours}. Aane se pehle call ya WhatsApp kar dijiye, taaki counsellor aapka rank aur category dekh kar baithe.",
        ].join("\n")],
        long: true,
      },
      lead_title: { label: "Enquiry band heading", value: "Book a call or an office visit" },
      lead_body: {
        label: "Enquiry band line",
        value: "Leave your number and a counsellor calls you back to set a time, at the office or on video.",
        long: true,
      },
    },
  },
  "page.counsel_where": {
    group: "Counselling: where are you right now? (/counselling and the state counselling pages)",
    fields: {
      eyebrow: { label: "Small line over the heading", value: "Start where you are" },
      title: { label: "Heading", value: "Where are you right now?" },
      intro: {
        label: "Line under the heading",
        value: "Pick the line that is you. Each opens the free guide for it, or a WhatsApp chat with a counsellor that already says where you stand, so the first reply is about your case.",
        long: true,
      },
      wa_label: { label: "WhatsApp button on each card", value: "Ask a counsellor" },
      pg_items: {
        label:
          "NEET PG situations, one per line: situation | what a counsellor does | link words | link | WhatsApp message — {round} is the round running now (\"Round 2\"), {round_page} the words for its page, {round_link} its page, {fees_link} the state's fee page (else India's), {state} the state on a state page",
        value: [
          "My result is out and I have to fill choices | We turn your rank into an ordered choice list for MCC and your state, round by round — one wrong order can cost a seat your rank could take. | Choice filling rules | /neet-pg-choice-filling | Hello AdmissionHands, my NEET PG result is out and I need help with choice filling for {round}. My rank: , category: , state: {state}",
          "I got a seat: join, upgrade or exit? | We weigh your seat against what last year's later rounds opened up, and the deposit and bond at stake, before MCC's deadline. | Freeze, float and upgrade | /neet-pg-choice-filling#freeze-or-float | Hello AdmissionHands, I got a NEET PG seat and need to decide: join, upgrade or exit? My seat: , rank: , category: ",
          "No seat yet | We plan your next round with you: which seats open up after upgrades, what the stray round holds, and where your rank can still reach. | {round_page} | {round_link} | Hello AdmissionHands, I have no NEET PG seat yet. Please help me plan {round}. My rank: , category: , state: {state}",
          "My rank is low and I want a clinical branch | We look for the clinical seats ranks like yours took last year — DNB, deemed paid seats and open states — and what each costs. | Clinical branches at a low rank | /neet-pg-low-score-clinical-branches | Hello AdmissionHands, my NEET PG rank is low. Is a clinical branch possible for me? My rank: , category: , state: {state}",
          "I have a budget for a private or deemed seat | We list the seats your budget covers, with fee, stipend and bond, ordered by what your rank can reach. | PG fees by college | {fees_link} | Hello AdmissionHands, I can pay for a private or deemed NEET PG seat. Budget a year: , rank: , state: {state}",
          "My seat is allotted and reporting is next | We check every document before you travel, and confirm the fee, hostel, deposit and bond with the college in writing. | Documents for reporting | /neet-pg-documents | Hello AdmissionHands, I have been allotted a NEET PG seat and reporting is next. Please check my documents. College: , state: {state}",
        ].join("\n"),
        long: true,
      },
      ug_items: {
        label: "MBBS situations, one per line: situation | what a counsellor does | link words | link | WhatsApp message — {state_link} is the state's MBBS page, {state_page} the words for it, {state} the state, {next_year} the coming NEET UG",
        value: [
          "I have my NEET UG rank: which colleges? | We read your rank against every counselling you can join — MCC, your state and the deemed universities — and tell you where it stands. | Check your colleges | /neet-college-predictor?course=mbbs | Hello AdmissionHands, I have my NEET UG rank and want to know which MBBS colleges I can get. My rank: , category: , state: {state}",
          "State quota or All India: where do I register? | We register you where your rank and domicile count most, and keep both routes open through every round. | {state_page} | {state_link} | Hello AdmissionHands, I need help deciding between my state quota and All India counselling for MBBS. My rank: , state: {state}",
          "I got a seat: join or wait for an upgrade? | We weigh the seat against what last year's later rounds opened, and what leaving it would cost you. | How NEET UG counselling runs | /neet-ug-process | Hello AdmissionHands, I got an MBBS seat and need to decide whether to join or wait for an upgrade. My seat: , rank: ",
          "Private or deemed MBBS within a budget | We list the private and deemed colleges your rank and budget can reach, and confirm each fee with the college. | Deemed universities | /mbbs-india/deemed-universities | Hello AdmissionHands, I am looking for a private or deemed MBBS seat. Budget a year: , rank: , state: {state}",
          "NRI quota | We check the documents the NRI quota asks for, and which colleges took NRI seats last year. | NRI quota | /nri-quota | Hello AdmissionHands, I need help with MBBS admission on the NRI quota. Rank: , country: ",
          "Planning for NEET UG {next_year} | We show you what rank your target colleges took this year, so your target score is a number, not a guess. | NEET UG cut off | /neet-ug-cutoff | Hello AdmissionHands, I am preparing for NEET UG {next_year} and want to plan my target colleges. State: {state}",
        ].join("\n"),
        long: true,
      },
      note: {
        label: "Line under the cards",
        value: "A counsellor's work is making sure your rank reaches the best seat it can, round by round.",
        was: ["No one can promise a seat: counselling allots it. A counsellor's work is making sure your rank reaches the best seat it can, round by round."],
        long: true,
      },
      ug_line: { label: "Line under the NEET PG cards on /counselling, linking the MBBS states", value: "Preparing for MBBS? Pick your state for MBBS counselling →" },
    },
  },
  "page.counsel_expert": {
    group: "Counselling: why an expert counsellor (/counselling, and the state counselling pages)",
    fields: {
      eyebrow: { label: "Small line over the heading — {years}", value: "Independent admission counsellors · {years} years" },
      title: { label: "Heading", value: "Not agents. Not tied to a few colleges." },
      accent: { label: "Heading, coloured part", value: "Your own counsellor, across all of India." },
      intro: {
        label: "The paragraph under the heading — {years}, {students}",
        value:
          "{years} years and {students} students guided. We are independent admission counsellors: we do not sell seats, and we are not tied to a handful of colleges. We work every counselling in India — MCC's and every state's — for every kind of college and seat, and we build your plan around you, not around a college's list.",
        long: true,
      },
      cta_primary: { label: "WhatsApp button", value: "Talk to an expert counsellor" },
      cta_call: { label: "Call button", value: "Call us" },
      wa_text: { label: "WhatsApp message, prefilled", value: "Hello AdmissionHands, I need NEET counselling. My rank: , category: , state: ", was: ["Hello AdmissionHands, I need NEET PG counselling. My rank: , category: , state: "] },
      pillars: {
        label: "Four cards beside the heading, one per line: title | text — {years}",
        value: [
          "{years} years of admission seasons | Every rule change, every new quota and every round since NEET began, worked with real families — not learnt from a brochure.",
          "No college's agent | We are not tied to any college or group of colleges, so the list we build is ordered by what is right for you, not by who we work with.",
          "All India, every counselling | MCC's All India Quota, deemed universities and central quotas, and every state's own counselling — registered, planned and followed round by round.",
          "Every kind of seat | Government, private and deemed colleges; MD/MS, DNB and diploma; state quota, All India Quota, management, NRI and in-service seats.",
        ].join("\n"),
        long: true,
      },
      cover_title: { label: "Heading over the list of what we cover", value: "One counsellor for every counselling and every seat type" },
      cover: {
        label: "What we cover, one item per line",
        value: [
          "MCC · All India Quota",
          "MCC · Deemed universities",
          "MCC · Central universities & ESIC",
          "MCC · DNB & NBEMS diploma seats",
          "Every state's own counselling",
          "Government medical colleges",
          "Private medical colleges",
          "Deemed universities",
          "Management & NRI seats",
          "In-service quotas",
          "Open states (other-state candidates)",
          "Stray & mop-up rounds",
        ].join("\n"),
        long: true,
      },
      method_eyebrow: { label: "Small line over the method", value: "Profiling to reporting" },
      method_title: { label: "Method heading", value: "How an expert counsellor works your case" },
      method_intro: {
        label: "Line under the method heading",
        value: "Published closing ranks tell you what happened last year. A counsellor turns them into the decisions that win or lose a seat this year — for your rank, your category and your budget.",
        long: true,
      },
      method: {
        label: "The steps, one per line: title | text",
        value: [
          "Your profile | Rank, category, domicile and MBBS state, budget a year and in total, the bond you can sign, the branches you would take — the facts every later decision depends on.",
          "Your strategy | Which counsellings to register for, All India Quota or state or both, branch first or college first, where your rank is strong and where it is a long shot.",
          "Your choice list | An ordered list for every round, built from last year's round-by-round allotments. One wrong order can cost a seat your rank could have taken.",
          "Round by round | Join, upgrade, freeze or float, free exit or resign — each decided with that round's rules and the deposit at stake, before the deadline.",
          "Reporting | Documents checked before you travel; the fee, hostel, deposit and bond confirmed in writing with the college.",
          "Until you join | One counsellor from registration to the day you report — on WhatsApp and on call, through every round.",
        ].join("\n"),
        long: true,
      },
      method_note: { label: "Line under the steps", value: "Want to see where your rank stands first? The rank check is free and needs no sign-up for the counts." },
      method_link: { label: "Link under the steps", value: "Check your rank →" },
      choose_eyebrow: { label: "Small line over 'how to choose'", value: "Before you trust anyone" },
      // 2026-12-11: "trusted / top / genuine NEET PG counsellor" are searched and no heading said them. A question a family
      // types, answered with the six checks below — never a claim about us.
      choose_title: {
        label: "'How to choose' heading (the state's name goes after 'NEET PG counsellor' on state pages)",
        value: "Looking for a trusted NEET PG counsellor? Six things to check",
        was: ["How to choose a NEET PG counsellor"],
      },
      choose_intro: {
        label: "Line under the 'how to choose' heading",
        value: "Every counsellor calls itself the best. Judge them by what you can check — and check us on every line.",
        long: true,
      },
      good_title: { label: "Good signs box heading", value: "A genuine counsellor" },
      choose_good: {
        label: "Good signs, one per line",
        value: [
          "Has an office you can walk into, and counsellors with names and faces.",
          "Tells you the fee before anything starts, and puts its refund terms in writing.",
          "Explains every rule with the authority's own notice — MCC's or your state's.",
          "Covers MCC and every state's counselling, not one city's colleges.",
          "Says plainly that no one can promise a seat — counselling allots it.",
          "Never asks for your NEET, MCC or state login, password or OTP.",
        ].join("\n"),
        was: [[
          "Has an office you can walk into, and counsellors with names and faces.",
          "Tells you the fee in writing before anything starts.",
          "Explains every rule with the authority's own notice — MCC's or your state's.",
          "Covers MCC and every state's counselling, not one city's colleges.",
          "Says plainly that no one can promise a seat — counselling allots it.",
          "Never asks for your NEET, MCC or state login, password or OTP.",
        ].join("\n")],
        long: true,
      },
      bad_title: { label: "Warning signs box heading", value: "Walk away if they…" },
      choose_bad: {
        label: "Warning signs, one per line",
        value: [
          "“Guarantee” a government seat, or a seat at a fixed rank.",
          "Ask for money to “book” or “block” a seat before counselling.",
          "Want fees paid into a person's own account or UPI.",
          "Work with only a few colleges and steer you towards them.",
          "Have no office, no invoice and no written terms.",
          "Cannot show the official notice behind what they say.",
        ].join("\n"),
        long: true,
      },
      fraud_eyebrow: { label: "Small line over the fraud section", value: "Seat booking · direct admission" },
      fraud_title: { label: "Fraud section heading", value: "Direct admission or seat booking: real or fraud?" },
      fraud_lead: {
        label: "The answer, in one or two sentences",
        value:
          "Every MD/MS, DNB and diploma seat in India — government, private or deemed; state quota, management or NRI — is allotted through counselling on the entrance exam's merit list — NEET PG, or INI-CET for AIIMS, JIPMER, PGIMER, NIMHANS and SCTIMST — by the central or state counselling authority. No college may admit anyone itself. A seat offered outside counselling is not a seat.",
        long: true,
      },
      fraud_source: {
        label: "The official rule behind it (blank hides the line)",
        value:
          "NMC's Post-Graduate Medical Education Regulations, 2023, regulation 4.3: “All rounds of counselling for all seats will be held on online mode by state or central counselling authority and no medical college/ institution will admit any candidate themselves.” Under regulation 4.5 a college that admits outside counselling is fined ₹1 crore per seat, and the student admitted is discharged.",
        long: true,
      },
      fraud_points: {
        label: "Cards, one per line: title | text",
        value: [
          "“Seat booking” | No college can book a PG seat for you. Seats move only through the counselling's allotment, round by round, on merit.",
          "Management and NRI seats | Allotted through counselling too — the state's for private colleges, MCC's for deemed universities. Paying an agent in advance does not put you on that list.",
          "“Direct admission” | A college can admit only the candidate the counselling allotted to that seat. An admission letter with no allotment behind it is worth nothing.",
          "If someone offers you a seat | Ask for the allotment letter and check it on mcc.nic.in or your state's counselling site. Never pay into a person's account. Send it to us — we check it free.",
        ].join("\n"),
        long: true,
      },
      fraud_cta: { label: "Fraud section button", value: "Been offered a seat? Ask us to check it — free" },
      fraud_wa: { label: "Fraud section WhatsApp message, prefilled", value: "Hello AdmissionHands, someone has offered me a medical seat. Can you check if it is genuine?", was: ["Hello AdmissionHands, someone has offered me a PG seat. Can you check if it is genuine?"] },
      faq_title: { label: "FAQ heading", value: "Questions families ask before choosing a counsellor" },
      faqs: {
        label: "FAQs, one per line: question | answer — {years}",
        value: [
          "Who is the best NEET PG counsellor? | The one who can show you an office, named counsellors, written terms and the official notice behind every rule — and who covers MCC and every state's counselling, not a few colleges. Judge any counsellor by those, including us.",
          "Which is the most trusted NEET PG counselling in India? | Trust what you can check, not a claim: an office you can visit, counsellors with names and direct numbers, the fee told before anything starts, refund terms in writing, and the official MCC or state notice behind every rule. Hold every counsellor to those, us included.",
          "Who are the top NEET PG counsellors? | No official ranking of counsellors exists — a 'top 10' list is someone's advertisement. Compare them on the same checks: who covers MCC and every state's counselling, who names the counsellor handling your case, and who puts the fee and refund terms in writing.",
          "Is AdmissionHands genuine? | Check us on each point: an office in Noida open daily, our counsellors' names and direct numbers on our team page, the fee told before anything starts, and a published refund policy — our counselling charges back in full if no seat is allotted in the counsellings we handle. We are independent, not agents of any college, with {years} years in medical counselling.",
          "Who is the best counsellor for NEET PG at a low rank, or for deemed and management seats? | One who works the whole map at your rank: every state's own counselling, deemed universities' paid and NRI seats, open-state and in-service quotas, and each round's upgrade rules. Before you pay anyone, ask them to show you where last year's seats went, round by round, at a rank like yours.",
          "Is there a trustable NEET PG counsellor near me in Delhi or Noida? | Our office is in Sector 32, Noida, open daily, and you can meet the counsellor who will handle your case. Families from Delhi, Ghaziabad and Greater Noida usually visit once and do the rest on WhatsApp and calls.",
          "NEET PG ke liye best counsellor kaun hai? | Jo dikha sake: office jahan aap ja sakein, counsellor ka naam aur number, fees pehle se batayi hui, refund likhit mein, aur har niyam ke peeche MCC ya state ka official notice. Har counsellor ko inhi baaton par parkhiye — humein bhi.",
          "Are you agents of any college? | No. We are independent admission counsellors with {years} years in medical counselling. We are not agents, and we are not tied to any college or group of colleges.",
          "Can you guarantee a NEET PG seat? | No one can. MCC and the state counselling authorities allot every seat on NEET PG merit. What we bring is the plan: where your rank stands, the order of your choices and each round's decision.",
          "Do you handle state counselling, deemed and private colleges? | Yes — MCC's All India Quota, deemed universities and central quotas, and every state's own counselling, for government, private, deemed and DNB seats, including management, NRI and in-service seats.",
          "Can you get me direct admission or a management seat without counselling? | No, and nobody can. Management and NRI seats are allotted through counselling too. If someone offers you one, send us the offer and we will check it free.",
          "What does Expert Counselling cost? | Your counsellor tells you the fee for your course and counselling before anything starts. The rank check and the first call are free.",
          "Is the counselling fee refundable? | Yes. If no seat is allotted to you in the counsellings we handle, our counselling service charges are refunded in full — 100%. Fees paid to MCC, a state authority or a college follow their own refund rules. The terms are in our payment and refund policy.",
          "NEET PG counselling ke liye counsellor kaise chunein? | Office dekhiye, counsellor ka naam aur chehra, likhit fees aur terms, aur har niyam ke peeche official notice. Jo seat ki guarantee de ya seat “book” karne ke paise maange, usse door rahiye.",
        ].join("\n"),
        was: [[
          "Who is the best NEET PG counsellor? | The one who can show you an office, named counsellors, written terms and the official notice behind every rule — and who covers MCC and every state's counselling, not a few colleges. Judge any counsellor by those, including us.",
          "Are you agents of any college? | No. We are independent admission counsellors with {years} years in medical counselling. We are not agents, and we are not tied to any college or group of colleges.",
          "Can you guarantee a NEET PG seat? | No one can. MCC and the state counselling authorities allot every seat on NEET PG merit. What we bring is the plan: where your rank stands, the order of your choices and each round's decision.",
          "Do you handle state counselling, deemed and private colleges? | Yes — MCC's All India Quota, deemed universities and central quotas, and every state's own counselling, for government, private, deemed and DNB seats, including management, NRI and in-service seats.",
          "Can you get me direct admission or a management seat without counselling? | No, and nobody can. Management and NRI seats are allotted through counselling too. If someone offers you one, send us the offer and we will check it free.",
          "What does Expert Counselling cost? | Your counsellor tells you the fee for your course and counselling before anything starts. The rank check and the first call are free.",
          "Is the counselling fee refundable? | Yes. If no seat is allotted to you in the counsellings we handle, our counselling service charges are refunded in full — 100%. Fees paid to MCC, a state authority or a college follow their own refund rules. The terms are in our payment and refund policy.",
          "NEET PG counselling ke liye counsellor kaise chunein? | Office dekhiye, counsellor ka naam aur chehra, likhit fees aur terms, aur har niyam ke peeche official notice. Jo seat ki guarantee de ya seat “book” karne ke paise maange, usse door rahiye.",
        ].join("\n"),
          [
          "Who is the best NEET PG counsellor? | The one who can show you an office, named counsellors, written terms and the official notice behind every rule — and who covers MCC and every state's counselling, not a few colleges. Judge any counsellor by those, including us.",
          "Are you agents of any college? | No. We are independent admission counsellors with {years} years in medical counselling. We are not agents, and we are not tied to any college or group of colleges.",
          "Can you guarantee a NEET PG seat? | No one can. MCC and the state counselling authorities allot every seat on NEET PG merit. What we bring is the plan: where your rank stands, the order of your choices and each round's decision.",
          "Do you handle state counselling, deemed and private colleges? | Yes — MCC's All India Quota, deemed universities and central quotas, and every state's own counselling, for government, private, deemed and DNB seats, including management, NRI and in-service seats.",
          "Can you get me direct admission or a management seat without counselling? | No, and nobody can. Management and NRI seats are allotted through counselling too. If someone offers you one, send us the offer and we will check it free.",
          "What does Expert Counselling cost? | Your counsellor tells you the fee in writing before anything starts. The rank check and the first call are free.",
          "NEET PG counselling ke liye counsellor kaise chunein? | Office dekhiye, counsellor ka naam aur chehra, likhit fees aur terms, aur har niyam ke peeche official notice. Jo seat ki guarantee de ya seat “book” karne ke paise maange, usse door rahiye.",
        ].join("\n")],
        long: true,
      },
    },
  },
  "page.pg_open_states": {
    group: "Page: NEET PG open states",
    fields: {
      seo_title: {
        label: "Search title — {season}, {year}, {states}",
        value: "Open States for NEET PG Counselling {season}: {states} States",
        was: ["Open States for NEET PG Counselling {season}: {states} States ({year} Results)"],
      },
      seo_description: {
        label: "Search description — {year}, {states}, {colleges}",
        value: "Which states let candidates from other states take their PG seats: {states} state counsellings opened MD/MS seats to all-India candidates in {year} — {colleges} colleges, state by state, every college named.",
        long: true,
      },
      eyebrow: { label: "Hero eyebrow — {year}", value: "NEET PG {year} · who can sit which counselling" },
      title: { label: "Hero title", value: "Open states for NEET PG counselling" },
      accent: { label: "Hero title, coloured part — {states}, {colleges}", value: "{states} states, {colleges} colleges" },
      subtitle: { label: "Hero line when the results cannot be read", value: "Which states' own counselling takes candidates from any state, and which keeps its seats for its own.", long: true },
      answer: {
        label: "Hero answer — {year}, {states}, {colleges}, {top}",
        value: "In the {year} counselling, {states} states opened some MD/MS seats to candidates from any state — {colleges} colleges, most of them in {top}. A state's own quota goes to candidates who meet its eligibility, usually domicile or an MBBS from the state.",
        long: true,
      },
      cta: { label: "Hero button", value: "Check your colleges free" },
      source: {
        label: "Hero source line — {year}",
        value: "From each state's {year} counselling results. Eligibility is set every year by the state's own notice — confirm it in the 2026 brochure before you register.",
        long: true,
      },
      visual_title: { label: "Bars title", value: "Colleges with seats open to all states" },
      visual_caption: { label: "Bars caption — {year}", value: "{year} counselling, by state" },
      insight_states: { label: "Card: states", value: "States with open seats" },
      insight_colleges: { label: "Card: colleges", value: "Colleges" },
      insight_options: { label: "Card: options", value: "College × branch options" },
      empty: { label: "When the results cannot be read", value: "The counselling results could not be loaded just now. Please try again in a minute." },
      table_eyebrow: { label: "Table eyebrow", value: "State by state" },
      table_title: { label: "Table heading", value: "Seats a state opened to candidates from every state" },
      table_intro: { label: "Table line", value: "The quota as each state prints it, and how many colleges and college × branch options it covered.", long: true },
      col_state: { label: "Column: state", value: "State" },
      col_seats: { label: "Column: quota", value: "Open to all, as printed" },
      col_colleges: { label: "Column: colleges", value: "Colleges" },
      col_options: { label: "Column: options", value: "College × branch options" },
      table_note: {
        label: "Note under the table",
        value: "An option is one branch at one college under that quota; the results do not print how many seats it holds. Most seats open to all states are private colleges' management, institutional or open-quota seats, at private-college fees. A state not listed here may still open its management seats to everyone — its 2026 brochure says.",
        long: true,
      },
      colleges_eyebrow: { label: "College list eyebrow", value: "Every college" },
      colleges_title: { label: "College list heading", value: "Which colleges took candidates from other states" },
      colleges_intro: { label: "College list line", value: "Open a state for its colleges. Each name leads to the college's page with its fees, stipend and bond.", long: true },
      counsel_topic: { label: "Topic named on the counsellor card", value: "open states" },
      faq_title: { label: "FAQ heading", value: "Open states: questions candidates ask" },
      faqs: {
        label: "FAQs, one per line: question | answer — {year}, {states}, {state_list}",
        value: [
          "What are open states in NEET PG counselling? | States whose own counselling lets candidates from any state take some of its seats — in practice, private colleges' management, institutional or open-quota seats. In the {year} counselling {states} states did: {state_list}.",
          "Can I take part in another state's NEET PG counselling? | Only for the seats that state opens to everyone. Its state quota is for candidates who meet its own eligibility, usually domicile or an MBBS from the state. Read the state's 2026 brochure before you register and pay its fee.",
          "Can I get a government college seat in another state? | Through MCC's All India Quota, yes — it is open to candidates from every state. A state's own quota in its government colleges is for that state's candidates.",
          "Should I register in an open state's counselling? | If your rank and budget reach its private seats, it adds options — but each counselling has its own fee, deposit and dates, and holding seats in two counsellings has rules. A counsellor can tell you which open states are worth it for your rank.",
          "NEET PG open states kaun se hain? | Woh states jinki counselling doosre state ke candidates ko bhi kuch seats deti hai — {year} mein {states} states: {state_list}.",
        ].join("\n"),
        long: true,
      },
      faq_list_q: { label: "FAQ: which states are open — {year}", value: "Which states are open states for NEET PG counselling?" },
      faq_list_a: {
        label: "…answer — {year}, {states}, {state_list}",
        long: true,
        value:
          "In the {year} counselling results, {states} states opened private institute seats to candidates from every state: {state_list}. Each state's own counselling notice confirms it for the year you apply.",
      },
      faq_state_q: { label: "FAQ per open state: question — {state}", value: "Is {state} an open state for NEET PG?" },
      faq_state_a: {
        label: "…answer — {state}, {year}, {state_colleges}, {state_options}",
        long: true,
        value:
          "Yes. In the {year} counselling results, {state}'s private institute seats were open to candidates from every state: {state_colleges} colleges and {state_options} college × branch options. You take part through {state}'s own counselling, on its dates and rules.",
      },
    },
  },
  "page.pg_in_service": {
    group: "Page: NEET PG in-service quota",
    fields: {
      seo_title: { label: "Search title — {season}, {year}", value: "In-Service Quota in NEET PG {season}: State Wise Rules & Seats" },
      seo_description: {
        label: "Search description — {year}, {states}, {colleges}",
        value: "Which states keep NEET PG seats for in-service doctors: {states} states in the {year} counselling, {colleges} colleges, quota by quota as each state prints it — and MCC's DNB sponsored seats for government and PSU doctors.",
        long: true,
      },
      eyebrow: { label: "Hero eyebrow — {year}", value: "NEET PG {year} · doctors in government service" },
      title: { label: "Hero title", value: "In-service quota in NEET PG," },
      accent: { label: "Hero title, coloured part", value: "state by state" },
      subtitle: { label: "Hero line when the results cannot be read", value: "Which states keep MD/MS, diploma and DNB seats for doctors in government service.", long: true },
      answer: {
        label: "Hero answer — {year}, {states}, {colleges}, {top}",
        value: "In the {year} counselling, {states} states allotted PG seats to in-service doctors under their own quota — {colleges} colleges, most of them in {top}. DNB in-service (sponsored) seats are not part of MCC's counselling — MCC's bulletin says so — so a doctor sponsored by a government or PSU employer asks NBEMS or the sponsoring department.",
        long: true,
      },
      cta: { label: "Hero button", value: "Check your colleges free" },
      source: {
        label: "Hero source line — {year}",
        value: "From each state's {year} counselling results. Who counts as in-service — years and place of service — is each state's own rule: confirm it in the state's notice.",
        long: true,
      },
      visual_title: { label: "Bars title", value: "Colleges with in-service seats" },
      visual_caption: { label: "Bars caption — {year}", value: "{year} counselling, by state" },
      insight_states: { label: "Card: states", value: "States with an in-service quota" },
      insight_colleges: { label: "Card: colleges", value: "Colleges" },
      insight_options: { label: "Card: options", value: "College × branch options" },
      insight_sponsored: { label: "Card: DNB sponsored", value: "Hospitals with DNB sponsored seats" },
      empty: { label: "When the results cannot be read", value: "The counselling results could not be loaded just now. Please try again in a minute." },
      table_eyebrow: { label: "List eyebrow", value: "State by state" },
      table_title: { label: "List heading", value: "In-service seats, as each state prints them" },
      table_intro: {
        label: "List line",
        value: "Open a state for its quotas and colleges. Some states keep a separate in-service quota; others allot in-service seats inside the government quota under a category of their own.",
        long: true,
      },
      col_quota: { label: "Column: quota", value: "Quota, as printed" },
      col_colleges: { label: "Column: colleges", value: "Colleges" },
      col_options: { label: "Column: options", value: "Options" },
      colleges_toggle: { label: "Toggle over a state's colleges", value: "Colleges with in-service seats" },
      rules: {
        label: "Each state's own rule, one per line: State | the rule in a sentence | the notice it comes from (a line without all three is not shown)",
        value: [
          "Maharashtra | 20% of state-quota PG degree and diploma seats in government, corporation and government-aided colleges are for state-government doctors with at least 3 years in remote or difficult areas; their marks get up to 10% weightage a year of such service, capped at 30%. | State CET Cell, NEET-PG 2026 brochure, clauses 7.1.2 and 8.14",
          "Tamil Nadu | Half of the state's government-quota seats go to in-service candidates serving in its government health institutions; half the PG diploma seats to medical officers with 3 years in hilly, remote or rural areas; service candidates need five years of service left after the course. | TN Selection Committee, 2026-27 prospectus, clauses 17 and 31",
          "Kerala | 10% of state-quota seats in government medical colleges are for government service candidates who have completed probation; weightage of 1–5% a year of service, capped at 30%. | CEE Kerala, Medical PG prospectus 2026-27, clauses 6.11–6.12",
          "Gujarat | 10% of government-quota MD/MS seats in government colleges (and CPS/DNB seats in district hospitals and GMERS colleges) in ten subjects are reserved for Gujarat's in-service doctors. | Gujarat Government Gazette, 5 June 2023 (posted by ACPPGMEC for PG 2026)",
          "Rajasthan | No fixed MD/MS share: eligible in-service candidates get bonus marks on their NEET PG score; 50% of post-MBBS diploma and DNB seats are only for regular in-service doctors of the state. | Rajasthan NEET PG Counselling 2026 bulletin, section 4",
          "Uttar Pradesh | The MD/MS/diploma merit list gives weightage to in-service (PMHS) doctors under the Government Order of 23 July 2026; state-quota DNB seats are only for in-service (PMHS) candidates. | DGME UP, NEET PG-2026 brochure, chapters 2 and 5",
        ].join("\n"),
        long: true,
      },
      table_note: {
        label: "Note under the list",
        value: "An option is one branch at one college under that quota; the results do not print how many seats it holds. Where a state files in-service candidates as a category inside its government quota, the government quota is listed.",
        long: true,
      },
      dnb_eyebrow: { label: "DNB sponsored eyebrow", value: "Outside MCC's counselling", was: ["Through MCC"] },
      dnb_title: { label: "DNB sponsored heading", value: "DNB sponsored seats for government and PSU doctors" },
      dnb_intro: {
        label: "DNB sponsored line — {sponsored_colleges}, {sponsored_states}",
        value: "DNB seats sponsored for doctors in government or PSU service are allotted outside MCC's counselling (MCC's bulletin says it does not counsel them) — {sponsored_colleges} hospitals in {sponsored_states} states in the latest results we hold.",
        long: true,
      },
      dnb_link: { label: "Link to MD vs DNB", value: "MD vs DNB: what a DNB is worth →" },
      counsel_topic: { label: "Topic named on the counsellor card", value: "the in-service quota" },
      faq_title: { label: "FAQ heading", value: "In-service quota: questions doctors ask" },
      faqs: {
        label: "FAQs, one per line: question | answer — {year}, {states}, {top}",
        value: [
          "What is the in-service quota in NEET PG? | Seats a state keeps for doctors already in its government service — in some states, for PSU or central doctors too. In the {year} counselling {states} states allotted seats under one.",
          "Which states have an in-service quota for PG? | The states listed on this page, from the {year} results — {top} with the most colleges. Each state decides who qualifies and how many seats; read its notice before you apply.",
          "Do in-service doctors get extra marks in NEET PG counselling? | Some states add weightage for service in remote or difficult areas, and the rule changes year to year. Check your state's current notice, or ask a counsellor.",
          "Is there a bond on in-service PG seats? | Usually — states commonly ask in-service doctors to serve for a set period after the course. Confirm the bond in your state's notice before you take the seat.",
          "In-service quota kya hota hai NEET PG mein? | Woh seats jo state apni government service ke doctors ke liye rakhti hai. {year} mein {states} states ne in-service quota se seats di.",
        ].join("\n"),
        long: true,
      },
      open_note: { label: "Line at the foot", value: "Not in government service? Some states open part of their seats to candidates from any state." },
      open_link: { label: "Link to open states", value: "Open states →" },
    },
  },
  "page.pg_documents": {
    group: "Page: NEET PG documents",
    fields: {
      seo_title: { label: "Search title", value: "Documents Required for NEET PG Counselling 2026: MCC & State List" },
      seo_description: {
        label: "Search description",
        value: "Documents required for NEET PG counselling 2026: MCC's list from its information bulletin, marked essential, and the lists of Maharashtra, UP, Rajasthan, Tamil Nadu, Kerala, Gujarat and Karnataka — each from the authority's own 2026 document.",
        long: true,
      },
      eyebrow: { label: "Hero eyebrow", value: "NEET PG 2026 · reporting and document verification" },
      title: { label: "Hero title", value: "Documents required for" },
      accent: { label: "Hero title, coloured part", value: "NEET PG counselling 2026" },
      subtitle: {
        label: "Hero line",
        value: "MCC's list from its 2026 information bulletin, and each state's from its own brochure — read in the authority's document, linked beside every list. A missing original can cost the seat: check yours before you travel.",
        long: true,
      },
      cta: { label: "Hero button", value: "See MCC's list" },
      source: { label: "Hero source line", value: "From MCC's NEET-PG Counselling 2026 Information Bulletin and each state counselling authority's 2026 brochure or prospectus.", long: true },
      insight_lists: { label: "Card: lists", value: "Authorities' lists" },
      insight_essential: { label: "Card: essential", value: "Documents MCC marks essential" },
      insight_internship: { label: "Card: internship", value: "Internship complete by" },
      internship_date: { label: "Internship date shown on the card", value: "30 Sep 2026" },
      insight_upload: { label: "Card: upload", value: "Upload after allotment" },
      upload_days: { label: "Upload window shown on the card", value: "2–3 days" },
      mcc_eyebrow: { label: "MCC eyebrow", value: "All India Quota · deemed · central · DNB" },
      mcc_title: { label: "MCC heading", value: "MCC's documents list for NEET PG 2026" },
      mcc_intro: {
        label: "MCC line",
        value: "Originals, at the college you are allotted. The ones MCC marks essential are marked here too — without them you will not be admitted.",
        long: true,
      },
      source_link: { label: "Link to the source document", value: "Read the official document" },
      checked_label: { label: "Before the date a list was checked", value: "checked" },
      notes_title: { label: "MCC notes heading", value: "What MCC's bulletin also says" },
      check_title: { label: "Check box heading", value: "Get your documents checked before you travel" },
      check_body: {
        label: "Check box text",
        value: "Send us your list and a photo of each certificate. A counsellor checks formats, dates and names — the category certificate's format, the income year, the internship date — before you leave for reporting.",
        long: true,
      },
      check_cta: { label: "Check box button", value: "Check my documents" },
      wa_text: { label: "WhatsApp message, prefilled", value: "Hello AdmissionHands, please check my documents for NEET counselling reporting. My counselling: ", was: ["Hello AdmissionHands, please check my documents for NEET PG reporting. My counselling: "] },
      states_eyebrow: { label: "States eyebrow", value: "State counselling" },
      states_title: { label: "States heading", value: "Documents for each state's PG counselling" },
      states_intro: {
        label: "States line",
        value: "Each state checks its own list at its own verification. The lists below are from each authority's 2026 document; a state not here publishes its list in its own brochure.",
        long: true,
      },
      states_note: { label: "Note under the states", value: "States add notices during the counselling — a changed date or a new format comes there first." },
      updates_link: { label: "Link to notices", value: "Latest counselling notices →" },
      counsel_topic: { label: "Topic named on the counsellor card", value: "NEET PG documents" },
      faq_title: { label: "FAQ heading", value: "NEET PG documents: what candidates ask" },
      faqs: {
        label: "FAQs, one per line: question | answer",
        value: [
          "What documents are required for NEET PG counselling? | For MCC: the allotment letter, NEET PG admit card and rank letter, MBBS mark sheets and degree, internship completion certificate, State Medical Council registration, proof of date of birth and a photo ID — plus your category, EWS or PwD certificate if you claim one. Originals, at the allotted college.",
          "Is the internship certificate needed if my internship is not over? | MCC accepts a certificate from the head of your institution that the internship will be complete by 30 September 2026, with a provisional registration certificate.",
          "Which OBC certificate does MCC accept? | An OBC non-creamy layer certificate in the bulletin's format, with your sub-caste on the Central List of OBC, and income for the financial year ending 31 March 2026.",
          "What documents do I upload online? | At registration, an Indian candidate uploads only a cancelled cheque. After the final allotment, clear scans of the documents go on MCC's portal within 2–3 days — Freeze and Float candidates alike.",
          "Can I report without an original document? | No. MCC's bulletin says candidates without original certificates are not allowed to take admission, and the seat is cancelled if a category certificate is not in order.",
          "NEET PG counselling ke liye kaun se documents chahiye? | MCC ke liye: allotment letter, NEET PG admit card aur rank letter, MBBS marksheets aur degree, internship certificate, medical council registration, DOB proof aur photo ID — aur category / EWS / PwD certificate agar claim kiya hai. Sab original, allotted college mein.",
        ].join("\n"),
        long: true,
      },
    },
  },
  "page.pg_seat_increase": {
    group: "Page: NEET PG seat increase",
    fields: {
      seo_title: { label: "Search title — {year}, {added}", value: "NEET PG Seat Increase {year}: {added} New Seats Added by MCC" },
      seo_description: {
        label: "Search description — {year}, {added}, {total}, {top_branch}, {top_state}",
        value: "NEET PG {year} seats increased: MCC added {added} seats to its matrix, now {total}. Every branch, state and college that got new seats — most in {top_branch} and {top_state} — and NMC's approved PG seats.",
        long: true,
      },
      eyebrow: { label: "Hero eyebrow — {year}", value: "NEET PG {year} · seats added by MCC" },
      title: { label: "Hero title", value: "NEET PG seat increase:" },
      accent: { label: "Hero title, coloured part — {added}", value: "+{added} new seats" },
      subtitle: { label: "Hero line when nothing has been added yet", value: "The seats MCC adds to its matrix after first publishing it, branch by branch, state by state.", long: true },
      answer: {
        label: "Hero answer — {year}, {base}, {added}, {total}, {top_branch}, {top_branch_added}, {top_state}",
        value: "MCC first published {base} seats for NEET PG {year} and has since added {added} more — {total} in all. {top_branch} gained the most ({top_branch_added}), and {top_state} the most of any state. New seats are open in the round they are added for: put them in your choice list.",
        long: true,
      },
      cta: { label: "Hero button", value: "Check your colleges free" },
      source: { label: "Hero source line", value: "MCC's seat matrix and its “newly added seats” notices — only the latest revision of each — and NMC's register of approved seats.", long: true },
      visual_title: { label: "Bars title", value: "Most seats added, by branch" },
      visual_caption: { label: "Bars caption — {year}", value: "MCC's {year} additions" },
      insight_added: { label: "Card: added", value: "Seats added after the first matrix" },
      insight_total: { label: "Card: total", value: "MCC's matrix now" },
      insight_state: { label: "Card: state", value: "Most seats added" },
      insight_branch: { label: "Card: branch", value: "Branch with most added" },
      empty: { label: "When the matrix cannot be read", value: "The seat matrix could not be loaded just now. Please try again in a minute." },
      matrix_eyebrow: { label: "Matrix eyebrow", value: "Matrix by matrix" },
      matrix_title: { label: "Matrix heading — {year}", value: "Where MCC's {year} seats grew" },
      matrix_intro: {
        label: "Matrix line",
        value: "The seats in MCC's matrix when it was first published, the seats added since, and the total now — All India Quota, deemed universities, central universities' quotas, and DNB with NBE diplomas.",
        long: true,
      },
      col_matrix: { label: "Column: matrix", value: "Matrix" },
      col_base: { label: "Column: first published", value: "First published" },
      col_added: { label: "Column: added", value: "Added" },
      col_total: { label: "Column: now", value: "Now" },
      row_total: { label: "Total row", value: "All of MCC's counselling" },
      notices_note: { label: "Line before MCC's notices", value: "From MCC's notices:" },
      branch_eyebrow: { label: "Branch table eyebrow", value: "By branch" },
      branch_title: { label: "Branch table heading", value: "New seats in each branch" },
      col_branch: { label: "Column: branch", value: "Branch" },
      col_colleges: { label: "Column: colleges", value: "Colleges" },
      state_eyebrow: { label: "State table eyebrow", value: "By state" },
      state_title: { label: "State table heading", value: "New seats in each state" },
      col_state: { label: "Column: state", value: "State" },
      college_eyebrow: { label: "College list eyebrow", value: "By college" },
      college_title: { label: "College list heading", value: "Colleges that got the most new seats" },
      college_intro: { label: "College list line", value: "Each name leads to the college's own page — its fees, stipend, bond and every quota it has.", long: true },
      nmc_eyebrow: { label: "NMC eyebrow", value: "NMC's register" },
      nmc_title: { label: "NMC heading", value: "PG seats NMC has approved" },
      nmc_intro: {
        label: "NMC line — {nmc_date}",
        value: "Every seat a college may admit to, as NMC's college and course register lists it (updated {nmc_date}). Counselling fills these seats through MCC and the states.",
        long: true,
      },
      stats_link: { label: "Link to statistics", value: "NEET PG statistics →" },
      matrix_link: { label: "Link to the seat matrix", value: "The full seat matrix →" },
      counsel_topic: { label: "Topic named on the counsellor card", value: "the new seats" },
      faq_title: { label: "FAQ heading", value: "New NEET PG seats: what candidates ask" },
      faqs: {
        label: "FAQs, one per line: question | answer — {year}, {added}, {base}, {total}, {top_branch}, {top_state}, {nmc_mdms}",
        value: [
          "Have NEET PG seats increased in {year}? | Yes. MCC first published {base} seats and has added {added} since — {total} in its counselling now, before the state counsellings' own seats.",
          "How many seats were added in NEET PG {year}? | {added} seats, through MCC's “newly added seats” notices. {top_branch} gained the most of any branch, and {top_state} the most of any state.",
          "Can I get one of the newly added seats? | They are open in the round MCC adds them for. Put them in your choice list for that round — a seat you did not choose cannot be allotted to you.",
          "How many PG seats has NMC approved? | NMC's register lists {nmc_mdms} MD and MS seats, beside diploma, DM and M.Ch. seats. Counselling fills them through MCC and the states.",
          "NEET PG {year} mein kitni seats badhi? | MCC ne pehle {base} seats di thi, uske baad {added} aur jodi — ab {total}. Sabse zyada {top_branch} mein.",
        ].join("\n"),
        long: true,
      },
    },
  },
  "site.consent": {
    group: "Site: cookie choice (Meta pixel)",
    fields: {
      text: {
        label: "The line shown once, before the Meta pixel may load",
        value: "We use Meta's pixel to measure our ads and show you relevant ones. No name, phone or rank is ever shared.",
        long: true,
      },
      accept: { label: "Accept button", value: "OK" },
      decline: { label: "Decline button", value: "No thanks" },
      privacy: { label: "Privacy link", value: "Privacy" },
    },
  },
  "site.search_faqs": {
    group: "Site: questions people ask (answers from search research)",
    fields: {
      heading: { label: "Heading over the searches answered on a page (blank hides the block)", value: "Questions people ask" },
      more: { label: "Link to the page with the full table — {what}", value: "See the full {what} →" },
    },
  },
  "site.quick_form": {
    group: "Site: quick PG enquiry (college and data pages)",
    fields: {
      title: { label: "Heading on a college page — {college}", value: "Ask about PG admission at {college}" },
      title_topic: { label: "Heading on a data page — {topic}", value: "Get a counsellor's plan for {topic}" },
      body: {
        label: "One line under the heading",
        value: "Leave your number and NEET PG rank. A counsellor calls you back the same day with where this seat sits in your list, the fee and bond in writing, and the round to aim for.",
        long: true,
      },
      name: { label: "Name field", value: "Your name" },
      phone: { label: "Mobile field", value: "Mobile number" },
      rank: { label: "Rank field", value: "NEET PG rank (AIR)" },
      rank_hint: { label: "Under the rank field", value: "Not handy? Leave it blank — the counsellor will ask." },
      button: { label: "Submit button", value: "Call me back" },
      wa: { label: "WhatsApp button", value: "Ask on WhatsApp" },
      wa_text: {
        label: "The WhatsApp message, prefilled — {college} or {topic}",
        // One blank a line, so a student sees what to fill before pressing send (owner, 2026-11-20: a chat arrived with the
        // college's name and nothing else — "koi rank nhi koi student details ni ati").
        value: "Hi, I need admission guidance for {college}.\nMy NEET rank (AIR): \nCategory: \nHome state: \nMy name: ",
        was: ["Hi, I need PG admission guidance for {college}. My NEET PG rank: ", "Hi, I need admission guidance for {college}. My NEET rank: "],
        long: true,
      },
      done: { label: "After a successful send", value: "Thank you — a counsellor will call you shortly. Want to talk now? Message us on WhatsApp." },
      privacy: { label: "Under the form", value: "Your number goes only to your counsellor. No spam, no sharing." },
      home_heading: { label: "Homepage: the line above the call-back form (blank hides the form)", value: "Or leave your number for a call back" },
      level_ug: { label: "Homepage: the NEET UG choice (keep it short — two choices share a phone-width row)", value: "NEET UG", was: ["NEET UG (MBBS / BDS)"] },
      level_pg: { label: "Homepage: the NEET PG choice (keep it short)", value: "NEET PG", was: ["NEET PG (MD / MS)"] },
      rank_ug: { label: "Homepage: the rank field when NEET UG is chosen", value: "NEET UG rank (AIR)" },
    },
  },
  "site.index_boost": {
    group: "Site: more pages nearby",
    fields: {
      heading: {
        label: "Heading above the links from an indexed page to its not-yet-indexed neighbours — {topic} (blank hides it)",
        value: "More on {topic}",
      },
    },
  },
  "site.hunt_answer": {
    group: "Outreach: answers the daily hunt writes",
    fields: {
      check_title: { label: "Heading over the things to check", value: "Check these before you accept the seat:" },
      free_line: {
        label: "Link line — {what}, {url}",
        value: "The full {what} is free and needs no sign-up: {url}",
      },
      predictor_line: {
        label: "Predictor line (it needs a phone number, so it never says no sign-up) — {url}",
        value: "To see which colleges your own rank reached last year: {url}",
      },
      disclosure: {
        label: "Disclosure (always shown)",
        value: "(I'm an admission counsellor at Admission Hands. Happy to answer follow-up questions in the comments.)",
        long: true,
      },
      signature: {
        label: "Signature, one line each",
        value: ["Gulshan Tomar", "Expert Admission Counsellor, Admission Hands", "+91 92206 26002", "gulshantomar@admissionhands.com | www.admissionhands.com"].join("\n"),
        long: true,
      },
    },
  },
  "site.search_links": {
    group: "Site: related searches (above the footer)",
    fields: {
      heading: { label: "Heading (blank hides the block)", value: "Related searches" },
    },
  },
  // A branch's seats state by state, on the branch page (2026-11-12): answers "dnb <branch> seats in <state>" and
  // "<branch> seats in <state>" in one table instead of a page per pair (lib/branchSeatsByState.ts).
  "page.pg_branch.seats_state": {
    group: "Page: PG branch pages — seats in each state",
    fields: {
      title: { label: "Heading — {branch}", value: "{branch} seats in each state" },
      intro: {
        label: "Intro — {branch}, {year}",
        value: "NMC's approved {branch} seats in every state, and the seats MCC itself allots there in the {year} counselling — All India quota, deemed universities and DNB. A state's own quota seats are inside NMC's figure, not MCC's.",
      },
      col_state: { label: "Column: state", value: "State" },
      col_nmc: { label: "Column: NMC seats", value: "NMC seats" },
      col_govt: { label: "Column: in government colleges", value: "In govt colleges" },
      col_mcc: { label: "Column: MCC MD/MS — {year}", value: "MCC {year}: MD/MS" },
      col_dnb: { label: "Column: MCC DNB — {year}", value: "MCC {year}: DNB" },
      colleges: { label: "Under the NMC figure — {n}", value: "{n} colleges" },
      source: {
        label: "Source line — {year}",
        value: "Seat counts, never ranks: NMC's college and course register, and MCC's {year} seat matrix with the seats it has added since.",
      },
      faq_q: { label: "FAQ question — {branch}", value: "How many {branch} seats are there in each state?" },
      faq_a: {
        label: "FAQ answer — {branch}, {total}, {states}, {top}",
        value: "NMC lists {total} approved {branch} seats across {states} states. The most are in {top}. The table above gives every state, with the seats MCC allots there in All India and DNB counselling.",
      },
    },
  },
  // Google "Preferred Sources" (2026-11-12, owner: "isko kardo"). A reader who picks the site as a preferred source sees it
  // more often in Top Stories, AI Overviews and AI Mode (developers.google.com/search/docs/appearance/preferred-sources).
  // A plain deeplink — no Google script, nothing on the page's speed; our own badge, which Google allows. Checked: Google's
  // source tool lists "Admission Hands — admissionhands.com".
  "site.preferred_source": {
    group: "Site: Google preferred source button",
    fields: {
      domain: { label: "The site's domain, as Google's source tool knows it", value: "admissionhands.com" },
      footer: { label: "Footer button (blank hides it)", value: "Add us on Google" },
      footer_hint: { label: "Footer button, hover text", value: "Pick AdmissionHands as a preferred source and Google shows our updates to you more often in Top Stories and AI answers." },
      reviewer: { label: "Link beside 'Reviewed by' on data pages (blank hides it)", value: "Add us as a preferred source on Google" },
    },
  },
  "site.reviewer": {
    group: "Site: reviewer on data pages",
    fields: {
      label: { label: "Words before the name", value: "Reviewed by" },
      name: { label: "Reviewer's name", value: "Gulshan Tomar" },
      role: { label: "Reviewer's role", value: "Admission Strategist & Data Lead", was: ["Admission Counselor"] },
      link: { label: "Link on the name (a page of this site)", value: "/team" },
      method: { label: "Link to how we check data (blank hides it)", value: "How we check data" },
      updated: { label: "Words before the date (the date is not shown on pages since 2026-11-10)", value: "Updated" },
    },
  },
  // Hinglish questions (2026-11-11; owner: "Hinglish FAQ blocks… bnao jo nhi bana hai"). Latin-script Hinglish, the way
  // students type and speak it, added to the page's own FAQ list (and its FAQPage markup). One "Question | Answer" per
  // line; {tokens} are the page's live figures, and a line whose figure is missing on a page is left out there.
  "site.faq_hinglish": {
    group: "Site: Hinglish questions on data pages",
    fields: {
      bond: {
        label:
          "Bond page (official rules) — {session}, {official_states}, {years_range}, {top_list}, {aiq_list}, {read_colleges}, {own_colleges}",
        long: true,
        value: [
          "PG me bond kya hota hai? | Government college ki PG seat ke saath aksar service bond hota hai: course ke baad tay saal tak state ki service, warna tay rakam bharni padti hai. {official_states} states ke {session} ke official niyam is page par hain, har state ka apna page bhi.",
          "Bond todne par kitna dena padta hai? | Har state ka alag hai. Sabse zyada: {top_list}. Har state ke page par rakam course ya branch ke hisaab se, notice ke link ke saath di gayi hai.",
          "Seat leaving penalty kya hai, aur bond se kaise alag hai? | Service bond course ke baad ki service ki shart hai. Seat leaving penalty admission ke baad seat chhodne par lagti hai, aur round ke saath badhti hai. MCC aur har state ke round-wise niyam unke pages par hain.",
          "Kya bond All India Quota seat par bhi lagta hai? | MCC ka apna bond nahi hai, par in states ke government colleges me AIQ seat par bhi state ka bond lagta hai: {aiq_list}.",
          "PG bond kitne saal ka hota hai? | Official niyamon me {years_range}. Har state ke saal aur rakam upar ki table me hain.",
          "Private college me bhi bond hota hai kya? | Zyadatar ka apna bond nahi hota: jin {read_colleges} private aur deemed colleges ke documents padhe gaye, unme se {own_colleges} apna service bond chhaapte hain. Seat chhodne par fee ya penalty wahan bhi lag sakti hai.",
        ].join("\n"),
        was: [[
          "PG me bond kya hota hai? | Government college ki PG seat ke saath aksar ek service bond hota hai: course poora hone ke baad tay saal tak state ke hospital me kaam karna, warna penalty bharna. {year} counselling ki listing me {govt_colleges} me se {govt_bonded} government PG colleges bond list karte hain.",
          "Bond todne par kitni penalty lagti hai? | Government colleges me bond penalty ka middle figure {penalty_median} hai, zyadatar {penalty_low} se {penalty_high} ke beech. Har state ka alag hai, isliye upar ki state-wise table dekhein aur seat lene se pehle state ka notice confirm karein.",
          "Seat leaving penalty kya hai, aur bond se kaise alag hai? | Service bond course ke baad ki service ki shart hai. Seat leaving penalty admission ke baad seat chhodne par lagti hai. {all_colleges} me se {exit_colleges} colleges ye penalty list karte hain; middle figure {exit_median}.",
          "Kaun se state me PG bond nahi hai? | {year} ki listing ke hisaab se {no_bond_states} me kisi government PG college ne service bond list nahi kiya. Ye har saal badal sakta hai, state ka notice dekh kar hi faisla karein.",
          "PG bond kitne saal ka hota hai? | Aam taur par 1 se 3 saal: listing me {one_year} government colleges 1 saal, {two_year} colleges 2 saal aur {three_year} colleges 3 saal ka bond rakhte hain.",
          "Private college me bhi bond hota hai kya? | Kam colleges me: {private_colleges} private aur deemed colleges me se {private_bonded} bond list karte hain. Seat chhodne par fee ya penalty wahan bhi lag sakti hai, isliye college ki shartein pehle padhein.",
        ].join("\n")],
      },
      stipend: {
        label: "Stipend page — {colleges}, {median}, {top_state}, {top_median}, {low_state}, {low_median}, {govt_top_state}, {govt_top_median}",
        long: true,
        value: [
          "NEET PG me stipend kitna milta hai? | Jo {colleges} MD/MS colleges stipend publish karte hain, unka first-year median {median} mahina hai. State aur college type (government ya private) ke hisaab se bahut farak hai.",
          "Sabse zyada PG stipend kis state me milta hai? | Median ke hisaab se {top_state} sabse upar hai ({top_median} mahina) aur {low_state} sabse neeche ({low_median} mahina).",
          "Government college me sabse zyada stipend kahan hai? | Counselling ki listing mein sirf government colleges ka median dekhein to {govt_top_state} sabse aage hai: {govt_top_median} mahina. Har state ka official government rate neeche ki table mein hai.",
          "Private college me stipend milta hai kya? | Kai private colleges dete hain, par government jitna regular nahi, aur kuch publish hi nahi karte. College ke page par stipend aur fee saath rakh kar dekhein.",
        ].join("\n"),
      },
      stipend_state: {
        label: "Stipend in a state — {state}, {colleges}, {median}, {govt_median}, {private_median}, {top_college_short}, {top_stipend}, {y2_median}, {y3_median}, {bond_years}, {bond_penalty}",
        long: true,
        value: [
          "{state} me PG stipend kitna hai? | {state} ke {colleges} colleges ka first-year median stipend {median} mahina hai.",
          "{state} me government aur private college ka stipend kitna hai? | Government colleges ka median {govt_median} aur private colleges ka {private_median} mahina hai.",
          "{state} me sabse zyada stipend kis college me hai? | Is listing me {top_college_short} sabse upar hai: first year me {top_stipend} mahina.",
          "{state} me 2nd aur 3rd year ka stipend kitna hota hai? | Median: 2nd year {y2_median} aur 3rd year {y3_median} mahina.",
          "{state} me PG ke baad bond hai kya? | Government colleges me aam bond {bond_years} ka hai, aur todne ki penalty ka middle figure {bond_penalty} hai. Ye counselling ki listing hai; state ka notice confirm karein.",
        ].join("\n"),
      },
      marks: {
        label: "Marks vs rank — {year}, {out_of}, {s450}, {s400}, {s350}, {s300}, {radio_rank}, {radio_score}, {round}, {qual_year}, {qual_gen}, {qual_pwd}, {qual_res}, {qual_out}",
        long: true,
        value: [
          "NEET PG me kitne marks par kitni rank aati hai? | NBEMS ke NEET PG {year} result me 450 marks (out of {out_of}) par AIR {s450} thi, 400 par {s400} aur 300 par {s300}. Har score ki poori list upar table me hai.",
          "NEET PG {year} me 350 marks par rank kya hogi? | NBEMS ke result me 350 marks par AIR {s350} thi. Same score wale sab isi range me aate hain; aapki exact rank scorecard par hai.",
          "NEET PG {year} kitne marks ka tha, 720 ya 800? | NEET PG {year} {out_of} marks ka tha. 2025 tak paper 800 marks (200 sawal) ka hota tha; 2026 se 180 sawal aur 720 marks.",
          "NEET PG qualifying marks kitne hain? | NEET PG {qual_year} me qualifying score General/EWS ke liye {qual_gen}, General PwBD ke liye {qual_pwd} aur SC/ST/OBC ke liye {qual_res} tha (out of {qual_out}). Qualify karne se counselling ki eligibility milti hai; seat rank se milti hai.",
          "MD Radiology ke liye kitne marks chahiye? | MCC ke NEET PG {year} {round} me Open All India Quota ki aakhri MD Radio Diagnosis seat AIR {radio_rank} par gayi, yaani lagbhag {radio_score} marks. Category, state quota aur deemed seats alag rank par band hoti hain.",
          "Same marks par rank alag kyun hoti hai? | Ek hi score wale sab ek rank range share karte hain; NBEMS apne tie-break rules se exact rank deta hai. Range se check karein, counselling me exact rank hi lagti hai.",
        ].join("\n"),
      },
      cutoff: {
        label: "NEET PG cut off — {year}, {round}, {radio_rank}, {med_rank}, {qual_year}, {qual_gen}, {qual_res}, {qual_out}",
        long: true,
        value: [
          "NEET PG {year} me MD Radiology kitni rank par milti hai? | MCC ke NEET PG {year} {round} me Open All India Quota ki aakhri MD Radio Diagnosis seat AIR {radio_rank} par gayi, sab colleges mila kar.",
          "MD Medicine government college me kitni rank par milta hai? | MCC ke NEET PG {year} {round} me Open AIQ ki aakhri MD General Medicine seat AIR {med_rank} par gayi. State quota aur reserved categories alag rank par band hoti hain.",
          "NEET PG ka cut off kya hota hai, qualifying ya rank? | Do alag cheezein hain. Qualifying score (NEET PG {qual_year} me General/EWS {qual_gen}, SC/ST/OBC {qual_res}, out of {qual_out}) sirf counselling ki eligibility deta hai. Seat ka cut off wo rank hai jahan us branch ki seats khatam hui.",
        ].join("\n"),
      },
      branch: {
        label: "PG branch pages — {branch}, {live_year}, {round}, {quota}, {open_rank}, {open_score}, {out_of}, {seats}, {colleges}",
        long: true,
        value: [
          "{branch} ke liye kitni rank chahiye? | MCC ke NEET PG {live_year} {round} result me {branch} ki aakhri Open {quota} seat AIR {open_rank} par gayi, sab colleges mila kar. Category, state quota aur paid seats alag rank par band hoti hain.",
          "{branch} ke liye kitne marks chahiye? | Us aakhri Open seat ki rank AIR {open_rank} thi, jo NBEMS ke NEET PG {live_year} result me lagbhag {open_score} marks (out of {out_of}) ke barabar hai.",
          "India me {branch} ki kitni seats hain? | NMC ke register me {branch} ki {seats} seats {colleges} colleges me approved hain. Inme se kuch MCC ki All India aur deemed counselling bharti hai, baaki har state apni counselling me.",
          "Kam rank par {branch} milegi kya? | Government seat ke liye upar wali rank chahiye. Deemed aur management seats aage tak jaati hain, par unki fees kai guna zyada hoti hai. Apni rank, category aur budget ke saath counsellor se plan banwayein.",
        ].join("\n"),
      },
      fees: {
        label: "PG fees (India) — {year}, {govt_median}, {private_state_median}, {private_mgmt_median}, {deemed_median}, {nri_median}",
        long: true,
        value: [
          "Government college me MD ki fees kitni hai? | {year} ke figures me government colleges ki state quota seat ka median {govt_median} saal hai.",
          "Private college me MD fees kitni hoti hai? | Private colleges me state quota seat ka median {private_state_median} aur management seat ka {private_mgmt_median} saal hai.",
          "Deemed university me MD fees kitni hai? | Deemed universities ki paid seat ka median {deemed_median} saal hai.",
          "NRI quota me PG fees kitni hai? | NRI seats ka median {nri_median} saal hai. Kai deemed universities NRI fee dollar me leti hain.",
          "PG fees per year hai ya poore course ki? | Is page par sirf saal ki fees hai. Jo college poore course ka ek figure ya bina period ka figure deta hai, use yahan saal ki fees nahi maana gaya. Fee bharne se pehle college ka 2026-27 notice padhein.",
          "Hostel fees alag hoti hai kya? | Aksar haan, aur mess alag. College ke fee notice me hostel aur mess ki line alag padhein.",
        ].join("\n"),
      },
      fees_state: {
        label: "PG fees in a state — {state}, {govt_median}, {private_state_median}, {private_mgmt_median}, {deemed_median}, {cheapest_mgmt}, {dearest_mgmt}",
        long: true,
        value: [
          "{state} me government college ki MD fees kitni hai? | {state} ke government colleges me state quota seat ka median {govt_median} saal hai.",
          "{state} me private college ki MD fees kitni hai? | State quota seat ka median {private_state_median} aur management seat ka {private_mgmt_median} saal hai.",
          "{state} me sabse kam fees wali management seat kaun si hai? | Is list me: {cheapest_mgmt}.",
          "{state} me sabse mehngi management seat kaun si hai? | Is list me: {dearest_mgmt}.",
          "{state} me deemed university ki MD fees kitni hai? | Deemed universities ki paid seat ka median {deemed_median} saal hai.",
        ].join("\n"),
      },
      low_clinical: {
        label: "Low score clinical branches — {year}, {med_rank}, {surg_rank}, {deemed_fee}, {deep_branch}, {deep_rank}, {deep_score}, {stray}",
        long: true,
        value: [
          "NEET PG me kam rank par clinical branch milti hai kya? | Haan, aksar deemed universities ki paid seats par. {year} me MD General Medicine ki aakhri deemed paid seat AIR {med_rank} par gayi aur MS General Surgery ki AIR {surg_rank} par. Ye paid seats hain: fees lagbhag {deemed_fee} saal.",
          "Kam marks par sabse aage tak kaun si clinical branch gayi? | {year} me {deep_branch} sabse aage tak gayi: aakhri seat AIR {deep_rank} par (score {deep_score}).",
          "Just qualified hoon, seat milegi kya? | Kai students ko later rounds aur stray round me seat milti hai: {year} ke stray round me MCC ne {stray} seats allot ki. Kaun si seat, kis fees par, ye aapki category, budget aur bond par depend karta hai.",
          "Kam rank par best branch kaun si hai? | Ye aapki rank, budget aur bond par depend karta hai. Pehle dekhein kaun si clinical seat pichle saal aapki rank tak gayi, phir uski fees aur bond. Counsellor ye list aapke liye banata hai.",
        ].join("\n"),
      },
      md_vs_dnb: {
        label: "MD vs DNB — {year}, {round}, {compared}, {deeper}, {mdms_seats}, {dnb_seats}, {dnb_y1}",
        long: true,
        value: [
          "DNB aur MD me kya farak hai? | Dono same speciality ki PG qualification hain aur dono NEET PG counselling se milti hain. MD/MS university degree hai jo NMC-permitted medical college me milti hai; DNB NBEMS deta hai, accredited hospital me training aur NBEMS ke exit exam ke baad.",
          "DNB ki value MD ke barabar hai kya? | Dono specialist qualification hain. Medical college me padhane (teaching post) ke liye NMC DNB walon par kuch shartein rakhta hai; teaching ka plan ho to NMC ke current rules dekhein.",
          "DNB seat MD se aasani se milti hai kya? | {round} me {compared} branches me se {deeper} me DNB ki aakhri Open seat MD/MS All India Quota se aage tak gayi. Agle round me dono taraf aur aage jaata hai.",
          "NEET PG {year} me kitni DNB seats hain? | MCC ke seat matrix me {dnb_seats} DNB aur NBE diploma seats hain, aur {mdms_seats} MD/MS seats.",
          "DNB me stipend kitna milta hai? | Counselling ki listing ke hisaab se middle DNB hospital first year me {dnb_y1} mahina deta hai. Join karne se pehle hospital se confirm karein.",
        ].join("\n"),
      },
      qualifying: {
        label: "Qualifying marks page — {year}, {gen}, {pwd}, {res}, {out_of}, {prev_year}",
        long: true,
        value: [
          "NEET PG {year} me qualify karne ke liye kitne marks chahiye? | General/EWS ke liye {gen}, General PwBD ke liye {pwd} aur SC/ST/OBC ke liye {res}, {out_of} me se.",
          "NEET PG me qualify nahi hua to kya kare? | Reduction ke liye pehle se taiyar rahein: apne rank band ke hisaab se college list, fees, stipend aur bond check karke, documents taiyar. {prev_year} tak har saal cut off kam hua tha, counselling shuru hone ke baad.",
          "Bina qualify kiye management quota se seat mil sakti hai kya? | Nahi. Management aur NRI seat bhi counselling se hi milti hai, sirf qualify kiye candidates ko. Jo bina counselling seat dene ki baat kare, usse bachein.",
        ].join("\n"),
      },
      cut_reduction: {
        label: "Cut off reduction page — {year}, {prev_year}, {prev_date}, {after_seats}, {after_clinical}",
        long: true,
        value: [
          "NEET PG {year} cut off kab kam hoga? | Abhi koi date ya notice nahi aaya hai. Pichhle saalon me notice counselling shuru hone ke baad aaya: {prev_year} ka {prev_date} ko, round 3 ke liye. NBEMS ka notice aate hi is page par dikhega.",
          "Kya NEET PG {year} ka cut off kam hoga? | Yeh NBEMS ke notice se hi pata chalega. 2021 se {prev_year} tak har saal cut off kam kiya gaya tha, har baar counselling shuru hone ke baad.",
          "Cut off kam hone ke baad seat milti hai kya? | {prev_year} me reduction ke baad eligible hue candidates ko MCC ke round 3 aur stray round me {after_seats} seats mili, jinme {after_clinical} clinical branch ki thi.",
          "Cut off kam hone par kya karna chahiye? | Notice aate hi MCC aur apne state me registration karein, aur choice list pehle se taiyar rakhein: branch, college, fees aur bond apne rank ke hisaab se. Yeh plan hum aapke saath banate hain.",
        ].join("\n"),
      },
      // Used in place of `qualifying` / `cut_reduction` once NBEMS has lowered the year's marks (2026-12-31).
      qualifying_low: {
        label: "Qualifying marks page, once the marks are lowered — {year}, {gen}, {pwd}, {res}, {out_of}, {date}, {o_gen}, {o_pwd}, {o_res}",
        long: true,
        value: [
          "NEET PG {year} me qualify karne ke liye kitne marks chahiye? | Ab General/EWS ke liye {gen}, General PwBD ke liye {pwd} aur SC/ST/OBC ke liye {res}, {out_of} me se. NBEMS ne {date} ke notice se ye kam kiye; pehle {o_gen}, {o_pwd} aur {o_res} the.",
          "Revised cut off se qualify hua hoon, ab kya kare? | MCC aur apne state ki website par registration ki date dekhte rahein, aur uske khulne se pehle college list, fees, stipend, bond aur documents taiyar rakhein.",
          "Bina qualify kiye management quota se seat mil sakti hai kya? | Nahi. Management aur NRI seat bhi counselling se hi milti hai, sirf qualify kiye candidates ko. Jo bina counselling seat dene ki baat kare, usse bachein.",
        ].join("\n"),
      },
      cut_reduction_low: {
        label: "Cut off reduction page, once the marks are lowered — {year}, {l_gen}, {l_pwd}, {l_res}, {l_date}, {gen}, {pwd}, {res}, {out_of}, {prev_year}, {after_seats}, {after_clinical}",
        long: true,
        value: [
          "NEET PG {year} ka cut off kitna kam hua? | General/EWS {gen} se {l_gen}, General PwBD {pwd} se {l_pwd} aur SC/ST/OBC {res} se {l_res} marks, {out_of} me se. NBEMS ka notice {l_date} ka hai. Rank me koi badlav nahi hai.",
          "Kya ab main NEET PG {year} counselling ke liye eligible hoon? | Agar aapka score apni category ke naye cut off ke barabar ya upar hai, to haan: General/EWS {l_gen}, General PwBD {l_pwd}, SC/ST/OBC {l_res}. Upar apna score daal kar check karein.",
          "Cut off kam hone ke baad Round 3 kab hoga? | NBEMS ke notice me koi date nahi hai. Registration, choice filling aur result ki date MCC apni website mcc.nic.in par deta hai, aur har state apni.",
          "Cut off kam hone ke baad seat milti hai kya? | {prev_year} me reduction ke baad eligible hue candidates ko MCC ke round 3 aur stray round me {after_seats} seats mili, jinme {after_clinical} clinical branch ki thi.",
        ].join("\n"),
      },
      choice_filling: {
        label: "Choice filling (and the Hinglish counselling guide) — MCC's 2026 rules, no tokens",
        long: true,
        value: [
          "Free exit kya hota hai? | Round 1 me mili seat ko security deposit gawaye bina chhod sakte hain, aur round 2 me bina dobara registration ke bhaag le sakte hain. Round 2 se free exit nahi hai.",
          "Freeze aur Float me kya farak hai? | Freeze: round 1 ki seat par join karte hain aur upgrade nahi lete. Float: documents online verify hote hain aur round 2 me upgrade ke liye haan kehte hain; college jaane ki zaroorat nahi.",
          "Upgrade hone par purani seat ka kya hota hai? | Upgrade hote hi purani seat turant cancel ho jaati hai aur agle candidate ko chali jaati hai. Purani seat par koi claim nahi rehta.",
          "Round 2 me choices dobara bharni padti hain kya? | Haan. Round 1 ki choices round 2 me nahi chalti; har round me fresh choice filling aur locking hoti hai.",
          "Kitni choices bharni chahiye? | MCC koi limit nahi rakhta aur 30 se 40 choices bharne ka suggestion deta hai. Sirf wahi bharein jahan aap sach me join karenge, apni pasand ke order me.",
          "Choice lock nahi kiya to kya hoga? | Jo choices save hain wo MCC ke notified time par apne aap lock ho jaati hain. Lock hone ke baad badal nahi sakte, aur MCC request par unlock nahi karta.",
          "Round 2 ki seat chhodne par kya hoga? | Round 2 ki seat join na karne ya surrender karne par security deposit forfeit hota hai. Round 3 me phir se fee bhar kar bhaag le sakte hain.",
          "Round 3 ke baad seat chhod sakte hain kya? | Round 3 ki seat join karne ke baad na resign kar sakte hain na upgrade. Join na karne par deposit jaata hai aur aage ke saare MCC rounds se bahar.",
          "Security deposit kitna hai aur wapas kab milta hai? | All India Quota me UR/EWS ke liye ₹25,000 aur SC/ST/OBC/PwD ke liye ₹10,000; deemed universities ke liye ₹2,00,000. Refund saare rounds khatam hone ke baad usi account me milta hai, bina interest.",
        ].join("\n"),
      },
    },
  },
  // The Google Ads landing page for NEET PG candidates after Round 2 (owner, 2026-11-16: "ek dum marketing page… without
  // number claims… aggressive claims + language + words"; then, same evening: "english mai karo… marketing aggressive
  // language… Top clinical branches, Top medical colleges… compact"). Strong English, no figures, and only claims that are
  // true: the rules are MCC's (lib/choiceFillingRules.ts), the way of working is the team's own, no seat is ever promised.
  "page.pg_round3": {
    group: "Page: NEET PG after Round 2 (ads landing page)",
    fields: {
      eyebrow: { label: "Eyebrow — {year}", value: "NEET PG {year} · Round 3, stray and state rounds" },
      title: { label: "Title", value: "Missed out in Round 2?" },
      accent: { label: "Title, coloured part", value: "Your best seat is still in play." },
      subtitle: {
        label: "Line under the title",
        long: true,
        value:
          "Round 3, the state rounds and the stray vacancy round still release seats, freed by upgrades and by candidates who never join. The candidates who win them are not luckier. They are better prepared.",
      },
      points: {
        label: "Three ticks under the title, one per line",
        long: true,
        value: [
          "A personal round-by-round strategy built on your rank, category, domicile and budget",
          "A choice list engineered to land the best seat you can realistically win",
          "An expert call at every result: join or upgrade, knowing exactly what leaving would cost",
        ].join("\n"),
      },
      cta: { label: "Main button", value: "Get my Round 3 strategy" },
      wa: { label: "WhatsApp button", value: "Chat on WhatsApp" },
      wa_text: {
        label: "WhatsApp message, prefilled",
        long: true,
        value: "Hi, I did not get the NEET PG seat I wanted after Round 2. I need expert counselling for Round 3 and the stray round. My rank: ",
      },
      call: { label: "Call button", value: "Call an expert" },
      form_title: { label: "Form card heading", value: "Talk to an expert counsellor today" },
      form_body: { label: "Form card line", long: true, value: "Share your name, number and rank. A counsellor calls you back the same day." },
      form_button: { label: "Form button", value: "Get my free call back" },
      form_done: { label: "After the form is sent", long: true, value: "Thank you. Your counsellor will call you shortly. Want to talk now? Message us on WhatsApp." },
      urgency_title: { label: "Urgency line — heading", value: "The Round 3 window is short, and it is final." },
      urgency_body: {
        label: "Urgency line — text",
        long: true,
        value: "Choice filling stays open for only a few days, and a joined Round 3 seat can be neither resigned nor upgraded.",
      },
      dates_note: { label: "Under the dates", value: "Dates from MCC's schedule. MCC's latest notice is final." },
      wins_title: { label: "What we go after — heading", value: "Aim higher than you think you can" },
      wins_intro: { label: "What we go after — line", long: true, value: "Later rounds reward the prepared. This is what an expert strategy goes after for you." },
      wins: {
        label: "What we go after, one per line: title | text",
        long: true,
        value: [
          "Top clinical branches | Medicine, Radiology, Dermatology, Paediatrics, Orthopaedics, OBG: seats in high-demand branches reopen when upgrades free them.",
          "Top medical colleges | Strong government colleges and leading private and deemed institutions can come back within reach in the later rounds.",
          "Government-fee seats | State rounds and mop-ups can open low-fee government seats your All India list never reached.",
          "Seats that fit your budget | Deemed and private options matched to your fee, bond and stipend limits, every term checked in writing.",
        ].join("\n"),
      },
      situations_title: { label: "Situations — heading", value: "Where do you stand?" },
      situations_intro: { label: "Situations — line", long: true, value: "Every situation has its own route. Pick yours and your counsellor starts right there." },
      situations: {
        label: "Situations, one per line: title | text | WhatsApp message",
        long: true,
        value: [
          "No seat after Round 2 | Round 3, your state's next round and the stray vacancy round are still ahead. The seat is out there; the right list and the right timing win it. | Hi, I did not get a seat in Round 2. I need a plan for Round 3 and the stray round. My rank: ",
          "Holding a seat, want better | Round 3 is your last upgrade. Join a Round 3 seat and you can neither resign nor upgrade, so every choice must be right the first time. | Hi, I hold a Round 2 seat but want an upgrade. I need a Round 3 strategy. My rank: ",
          "Newly eligible after the revised cut-off | Round 3 and the states' later rounds are where newly eligible candidates get their seats. Registration and choice filling move fast once the dates are posted, so have your list ready before then. | Hi, I became eligible with the revised NEET PG cut-off and want a plan for Round 3. My score / rank: ",
          "Torn between budget, bond and state | Deemed paid seats, state mop-ups, management quota: we weigh fee, bond and stipend so you lock a seat you will not regret. | Hi, I need help choosing a NEET PG college by budget and bond. My rank: ",
        ].join("\n"),
        was: [
          [
            "No seat after Round 2 | Round 3, your state's next round and the stray vacancy round are still ahead. The seat is out there; the right list and the right timing win it. | Hi, I did not get a seat in Round 2. I need a plan for Round 3 and the stray round. My rank: ",
            "Holding a seat, want better | Round 3 is your last upgrade. Join a Round 3 seat and you can neither resign nor upgrade, so every choice must be right the first time. | Hi, I hold a Round 2 seat but want an upgrade. I need a Round 3 strategy. My rank: ",
            "Waiting on eligibility or a cut-off | If the qualifying cut-off changes or your documents clear, choice filling opens fast. Have your list ready before it does. | Hi, I am waiting on NEET PG eligibility or a cut-off change and want a plan ready. My score / rank: ",
            "Torn between budget, bond and state | Deemed paid seats, state mop-ups, management quota: we weigh fee, bond and stipend so you lock a seat you will not regret. | Hi, I need help choosing a NEET PG college by budget and bond. My rank: ",
          ].join("\n"),
        ],
      },
      situation_button: { label: "Situation card button", value: "Discuss my case" },
      traps_title: { label: "Mistakes — heading", value: "Six mistakes that cost candidates their seat" },
      traps_intro: { label: "Mistakes — line", long: true, value: "The final rounds are unforgiving. One wrong move can cost you the year." },
      traps: {
        label: "Mistakes, one per line: title | text",
        long: true,
        value: [
          "Joining a state seat too early | Candidates who join a state seat by the state's Round 3 are removed before MCC's stray round. The order in which you take seats decides everything.",
          "Not joining an allotted seat | Skip a Round 2 or later MCC seat and the security deposit is forfeited. Leave a Round 3 seat and you are out of further MCC rounds too.",
          "Locking Round 3 to decide later | A joined Round 3 seat cannot be resigned or upgraded. Every choice must be final before you lock.",
          "Treating the stray round as a lottery | It is open only to candidates holding no seat anywhere, AIQ, state or deemed, and it offers no upgrade.",
          "Locking without reading the terms | Many seats carry a service bond and a heavy seat-leaving penalty. Get every term in writing first.",
          "Paying 'seat booking' agents | A PG seat comes only through counselling. Anyone selling a confirmed or 'direct admission' seat is the biggest risk in the room.",
        ].join("\n"),
      },
      steps_title: { label: "How it works — heading", value: "How Expert Counselling works" },
      steps: {
        label: "How it works, one step per line: title | text",
        long: true,
        value: [
          "Deep case review | Rank, category, domicile, budget and bond tolerance, mapped in one call.",
          "Every route mapped | MCC Round 3 and stray, your state's rounds, deemed seats: where you qualify and in what order.",
          "Precision choice list | The right colleges and branches in the right order, so no winnable seat slips past you.",
          "An expert call at every result | Join or upgrade, knowing what each choice costs: from Round 2, a seat you do not join forfeits the security deposit.",
          "With you until you join | Documents, fees, hostel and bond confirmed with the college, through reporting.",
        ].join("\n"),
      },
      why_title: { label: "Why us — heading", value: "Why families choose AdmissionHands" },
      why: {
        label: "Why us, one per line: title | text",
        long: true,
        value: [
          "All-India coverage | MCC, every state counselling and the deemed universities, tracked as one plan.",
          "A direct line to college offices | Fees, hostel, deposits and bond confirmed in writing before you join.",
          "Straight talk | Our fee is shared upfront. No false promises, just a complete strategy and relentless follow-through.",
          "Your own counsellor | One expert who knows your case, round after round.",
        ].join("\n"),
      },
      promise_note: {
        label: "The no-promise line",
        long: true,
        value:
          "What we commit to: no round, no route and no winnable choice gets missed, from the first call to the day you join.",
        was: ["No one can guarantee a seat: counselling allots it, and anyone who promises otherwise should be avoided. What we commit to is this: no round, no route and no winnable choice gets missed."],
      },
      end_title: { label: "Closing — heading", value: "Your Round 3 strategy starts with one call" },
      end_body: { label: "Closing — line", long: true, value: "Get your plan in place before choice filling opens. The first conversation is free." },
      faq_title: { label: "FAQ heading", value: "Frequently asked questions" },
      faq: {
        label: "FAQ, one per line: question | answer",
        long: true,
        value: [
          "I did not get a seat in Round 2. What now? | Round 3, your state's next rounds and the stray vacancy round are still ahead (MCC adds a special stray round only if MoHFW or a court directs). First confirm which rounds you are eligible for, then build the choice list; your counsellor does both for your case.",
          "Can I leave a Round 3 seat after joining? | No. A joined Round 3 seat cannot be resigned or upgraded. Not joining forfeits the security deposit and takes you out of further MCC rounds.",
          "Who can take part in the stray vacancy round? | Only candidates holding no seat in AIQ, state or deemed counselling. A stray-round seat must be joined, or the deposit is forfeited.",
          "Do you guarantee a seat? | Seats are allotted by counselling, on merit. What we commit to is the work: a strategy and choice list that leave no opportunity on the table, round by round. And if no seat is allotted to you in the counsellings we handle, our counselling charges are refunded in full.",
          "Has the NEET PG {year} cut-off been lowered? | Yes. By NBEMS's notice of {cut_date} it is {cut_gen} marks for General/EWS, {cut_pwd} for General PwBD and {cut_res} for SC/ST/OBC, out of {cut_of}. Newly eligible candidates register on MCC's and each state's dates, so we prepare your list with you in advance.",
          "What does Expert Counselling cost? | The first conversation is free. Your counsellor tells you the fee before any work begins, and it is refunded in full if no seat is allotted to you in the counsellings we handle.",
        ].join("\n"),
        was: [
          [
            "I did not get a seat in Round 2. What now? | Round 3, your state's next rounds and the stray vacancy round are still ahead (MCC adds a special stray round only if MoHFW or a court directs). First confirm which rounds you are eligible for, then build the choice list; your counsellor does both for your case.",
            "Can I leave a Round 3 seat after joining? | No. A joined Round 3 seat cannot be resigned or upgraded. Not joining forfeits the security deposit and takes you out of further MCC rounds.",
            "Who can take part in the stray vacancy round? | Only candidates holding no seat in AIQ, state or deemed counselling. A stray-round seat must be joined, or the deposit is forfeited.",
            "Do you guarantee a seat? | Seats are allotted by counselling, on merit. What we commit to is the work: a strategy and choice list that leave no opportunity on the table, round by round. And if no seat is allotted to you in the counsellings we handle, our counselling charges are refunded in full.",
            "Will the NEET PG cut-off be lowered? | Only NBEMS's notice can say. If it is lowered, choice filling moves fast, so we prepare your list with you in advance.",
            "What does Expert Counselling cost? | The first conversation is free. Your counsellor tells you the fee before any work begins, and it is refunded in full if no seat is allotted to you in the counsellings we handle.",
          ].join("\n"),
          [
            "I did not get a seat in Round 2. What now? | Round 3, your state's next rounds and the stray vacancy round are still ahead (MCC adds a special stray round only if MoHFW or a court directs). First confirm which rounds you are eligible for, then build the choice list; your counsellor does both for your case.",
            "Can I leave a Round 3 seat after joining? | No. A joined Round 3 seat cannot be resigned or upgraded. Not joining forfeits the security deposit and takes you out of further MCC rounds.",
            "Who can take part in the stray vacancy round? | Only candidates holding no seat in AIQ, state or deemed counselling. A stray-round seat must be joined, or the deposit is forfeited.",
            "Do you guarantee a seat? | No. Counselling allots seats and no one can guarantee one. We make sure your strategy and choice list leave no opportunity on the table — and if no seat is allotted to you in the counsellings we handle, our counselling charges are refunded in full.",
            "Will the NEET PG cut-off be lowered? | That is NBEMS's decision and no one can predict it. If it happens, choice filling moves fast, so keep your list ready.",
            "What does Expert Counselling cost? | The first conversation is free. Your counsellor tells you the fee before any work begins, and it is refunded in full if no seat is allotted to you in the counsellings we handle.",
          ].join("\n"),
          [
            "I did not get a seat in Round 2. What now? | Round 3, your state's next rounds and the stray vacancy round are still ahead (MCC adds a special stray round only if MoHFW or a court directs). First confirm which rounds you are eligible for, then build the choice list; your counsellor does both for your case.",
            "Can I leave a Round 3 seat after joining? | No. A joined Round 3 seat cannot be resigned or upgraded. Not joining forfeits the security deposit and takes you out of further MCC rounds.",
            "Who can take part in the stray vacancy round? | Only candidates holding no seat in AIQ, state or deemed counselling. A stray-round seat must be joined, or the deposit is forfeited.",
            "Do you guarantee a seat? | No. Counselling allots seats and no one can guarantee one. We make sure your strategy and choice list leave no opportunity on the table.",
            "Will the NEET PG cut-off be lowered? | That is NBEMS's decision and no one can predict it. If it happens, choice filling moves fast, so keep your list ready.",
            "What does Expert Counselling cost? | The first conversation is free. Your counsellor shares the fee clearly before any work begins.",
          ].join("\n"),
        ],
      },
    },
  },
  // "NEET PG counselling kaise hoti hai" (2026-11-11): the beginner's overview in Hinglish, for families and doctors who
  // ask it that way. Rules only from lib/choiceFillingRules.ts (MCC's documents); dates from the admin's pg_schedule.
  "page.pg_kaise": {
    group: "Page: NEET PG counselling kaise hoti hai (Hinglish)",
    fields: {
      eyebrow: { label: "Eyebrow — {year}", value: "NEET PG {year} · Hinglish guide" },
      title: { label: "Title", value: "NEET PG counselling kaise hoti hai" },
      accent: { label: "Accent words after the title", value: "MCC, state quota, choice filling aur upgrade" },
      subtitle: {
        label: "Line under the title",
        long: true,
        value:
          "MCC ki All India counselling aur state ki counselling, choice filling se reporting tak, free exit, Freeze aur Float, aur seat chhodne ke rules: aasan bhasha me, MCC ke apne documents se.",
      },
      answer_live: {
        label: "Line under the title while a round is running — {round}, {filling}, {locking}",
        long: true,
        value:
          "Abhi {round} chal raha hai: choice filling {filling}, locking {locking}. MCC ki All India counselling aur state ki counselling dono me ek hi NEET PG rank chalti hai, par rules aur dates alag hain.",
      },
      cta: { label: "Hero button", value: "Apni rank par chance dekhein" },
      source: {
        label: "Source line",
        long: true,
        value: "Rules MCC ke NEET PG 2026 Information Bulletin aur notices se; dates admin ke MCC schedule se. MCC ka latest notice hi final hai.",
      },
      steps_title: { label: "Steps — heading", value: "6 steps me poori counselling" },
      steps: {
        label: "Steps — one per line, \"title | text\"",
        long: true,
        value: [
          "Registration | MCC ki website par register karein aur registration fee + security deposit bharein. All India Quota aur deemed universities ka registration ek saath ho jaata hai.",
          "Choice filling | Apni pasand ke college aur branch order me bharein. Sabse pasandida choice sabse upar, kyunki seat upar wali available choice par milti hai.",
          "Choice locking | Last date se pehle choices lock karein. Lock nahi kiya to save hui choices apne aap lock ho jaati hain, aur uske baad badal nahi sakte.",
          "Result | MCC rank, category aur choices ke hisaab se seat allot karta hai. Pehle provisional result aata hai, phir final.",
          "Freeze ya Float | Round 1 ki seat mili to tay karein: Freeze (join karke upgrade nahi) ya Float (documents online verify, round 2 me upgrade ka mauka).",
          "Reporting | Tay dates me allot hui seat par documents ke saath report karein. Report na karne ke rules round ke hisaab se alag hain.",
        ].join("\n"),
      },
      quotas_title: { label: "Who fills which seat — heading", value: "Kaun si counselling kaun si seat bharti hai" },
      quotas_intro: {
        label: "Who fills which seat — line",
        long: true,
        value:
          "MCC ki counselling All India Quota, deemed universities, central universities aur DNB seats bharti hai. Har state apni government aur private colleges ki state quota seats apni counselling me bharta hai. Dono me register kar sakte hain, par ek seat join karne ke baad doosri ke rules dekhne padte hain.",
      },
      state_line: {
        label: "The state counselling — one line",
        long: true,
        value:
          "State quota: har state ki apni counselling, apni dates aur domicile ki shartein. State ka page dekhein: authority, latest notices aur pichle rounds.",
      },
      rounds_title: { label: "Rounds — heading", value: "Round by round: kya kar sakte hain, kya nahi" },
      rounds: {
        label: "Rounds — one per line, \"round | choices | upgrade | leaving the seat\"",
        long: true,
        value: [
          "Round 1 | Choices bharein aur lock karein. | Result ke baad Freeze ya Float chunein. | Free exit: seat chhod sakte hain bina deposit gawaye, aur round 2 me bhaag le sakte hain.",
          "Round 2 | Fresh choices; round 1 ki choices nahi chalti. Round 1 ki allot seats bhi choose kar sakte hain. | Upgrade mila to purani seat turant cancel. | Free exit nahi: seat join na karne ya chhodne par deposit forfeit. Round 3 me phir fee bhar kar aa sakte hain.",
          "Round 3 | Fresh choices; pehle se seat hai to sirf upgrade ke liye haan kehne par consider honge. | Round 3 tak upgrade allowed. | Round 3 ki seat join karne ke baad na resign, na upgrade. Join na karne par deposit gaya aur aage ke MCC rounds se bahar.",
          "Stray round | Sirf unke liye jinke paas AIQ, state ya deemed me koi seat nahi. Fresh choices. | Koi upgrade nahi. | Allot seat join karni hi hai, warna deposit forfeit.",
        ].join("\n"),
      },
      freeze: {
        label: "Freeze — text",
        long: true,
        value: "Seat pasand hai aur upgrade nahi chahiye. Allot college me jaakar join karte hain, aur chhodna ho to wahin resign karte hain.",
      },
      float: {
        label: "Float — text",
        long: true,
        value:
          "Behtar seat chahiye. College documents online verify karta hai aur aap online upgrade ke liye haan kehte hain, college jaane ki zaroorat nahi. Ye willingness sirf ek baar di ja sakti hai.",
      },
      upgrade_line: {
        label: "Upgrades last year — {upgraded}, {allotted}, {last_year}",
        long: true,
        value: "{last_year} me round 2 ke {allotted} allotments me se {upgraded} upgrades the: kai students ko round 1 se behtar seat mili.",
      },
      dates_title: { label: "Dates — heading — {year}", value: "MCC ki dates, {year}" },
      faq_title: { label: "FAQ heading", value: "NEET PG counselling: sawal aur jawab" },
      faq: {
        label: "Extra FAQ for this page — one \"Question | Answer\" per line (the choice-filling questions from \"Site: Hinglish questions\" follow)",
        long: true,
        value: [
          "NEET PG counselling kaise hoti hai? | Do counsellings saath chalti hain: MCC ki All India counselling (AIQ, deemed, central universities, DNB) aur har state ki apni counselling. Dono me register karke choices bharte hain, lock karte hain, result aata hai aur seat par report karte hain.",
          "AIQ aur state quota me kya farak hai? | All India Quota me poore desh ke candidates ek merit list me hote hain. State quota me us state ki domicile ya wahan se MBBS jaisi shartein lagti hain, aur state ka apna reservation hota hai.",
          "Kya main AIQ aur state dono counselling de sakta hoon? | Haan, dono me register kar sakte hain. Lekin ek seat join karne ke baad doosri seat lene ke liye pehli chhodni padti hai, aur round ke hisaab se uski keemat alag hai.",
          "Round 1 me seat nahi mili to kya karein? | Round 2 me fresh choices bharein. Round 2 me nayi aur khaali hui seats bhi judti hain, aur round 1 me allot hui seats bhi choice me aati hain.",
          "Seat accept karein ya upgrade ka wait karein? | Agar seat pasand hai to Freeze. Behtar chahiye to Float, par yaad rakhein: upgrade hote hi purani seat chali jaati hai. Ye faisla rank, budget aur bond dekh kar karein.",
        ].join("\n"),
      },
      lead_title: { label: "Enquiry form — heading", value: "Apni rank ke hisaab se counselling plan chahiye?" },
      lead_body: {
        label: "Enquiry form — line",
        long: true,
        value: "Rank aur category bhejein. Counsellor aapke saath choices ka order, Freeze ya Float, aur AIQ ya state ka plan banata hai. Seat ka vaada koi nahi kar sakta: seat counselling allot karti hai.",
      },
    },
  },
  // Find, filter and sort on the data pages (components/ui/DataTools, 2026-11-11).
  "site.data_tools": {
    group: "Site: data tools (find, filter, sort)",
    fields: {
      search: { label: "Search box — default hint", value: "Search this list" },
      all: { label: "The 'all' choice", value: "All" },
      sort: { label: "Sort label", value: "Sort" },
      pageOrder: { label: "Sort — the page's own order", value: "As listed" },
      reset: { label: "Reset button", value: "Reset" },
      showing: { label: "Count — {n}, {total}", value: "Showing {n} of {total}" },
      none: { label: "When nothing matches", value: "Nothing matches these filters." },
      share: { label: "Copy-link button", value: "Copy link" },
      copied: { label: "After copying", value: "Link copied" },
      days: { label: "Date filter label", value: "Posted" },
      fees_search: { label: "Fee page — search hint", value: "Find a college or city" },
      stipend_search: { label: "Stipend page — search hint", value: "Find a college" },
      notices_search: { label: "Notices page — search hint", value: "Search notices or a state" },
      bond_search: { label: "Bond page — search hint", value: "Find your college" },
      state_search: { label: "State tables — search hint", value: "Find a state" },
      branch_search: { label: "Branch tables — search hint", value: "Find a branch" },
    },
  },
  // The state PG fee & stipend PDF on WhatsApp (2026-11-11): the button on the pages and the messages the official
  // number replies with. The student messages first, so every reply is inside WhatsApp's 24-hour window.
  "site.fee_pdf": {
    group: "Site: PG fee PDF on WhatsApp",
    fields: {
      number: {
        label: "WhatsApp number the button opens (digits with 91; must be the official number whose replies the site sends)",
        value: "917023081792",
      },
      title: { label: "Button card — heading — {state}", value: "Get the {state} PG fee & stipend PDF" },
      body: {
        label: "Button card — line — {state}",
        long: true,
        value: "{state} PG fees by kind of seat, stipend and bond, what to ask before you pay — and how our counsellors help. Free, on WhatsApp in a minute.",
        was: ["Every MD/MS college in {state} — fees by quota, stipend and bond — in one file to keep and share. Free, on WhatsApp in a minute."],
      },
      button: { label: "Button — {state}", value: "Send me the PDF on WhatsApp" },
      // The PDFs' own page was linked from nowhere (2026-11-16 crawl); blank hides the link.
      all_states: { label: "Link to every state's PDF (blank hides it)", value: "Other states' PDFs" },
      prefill: { label: "The message the button types — {state}, {ref}", value: "Send me the {state} fee & stipend PDF (ref {ref}-PDF)", was: ["Send me the {state} PG fee & stipend PDF (ref {ref}-PDF)"] },
      caption: {
        label: "Caption on the PDF — {state}, {date}",
        long: true,
        value: "{state} NEET PG 2026-27: fees, stipend & bond guide from Admission Hands (updated {date}). Figures as listed for the counselling or from college notices — confirm before you pay. Your college-wise list for your rank: reply *1*.",
        was: ["{state} NEET PG: PG fees, stipend and bond, college by college (updated {date}). As listed for the counselling — not an official notice; confirm with the state authority or the college before you pay or sign."],
      },
      menu: {
        label: "Message after the PDF — {state}",
        long: true,
        value: "Reply *1* for a free counsellor call, *2* for another state's PDF, or *YES* to get an update when {state}'s fees change.",
      },
      on_1: {
        label: "Reply to 1 — {first}",
        long: true,
        value: "Thank you{first}! A counsellor will call you on this number during working hours (10 AM – 10 PM). Your rank, category and budget help us prepare — type them here if you like.",
      },
      on_2: {
        label: "Reply to 2 — {states}",
        long: true,
        value: "Type the state's name and we'll send its PDF. Ready now: {states}.",
      },
      on_yes: {
        label: "Reply to YES — {state}",
        long: true,
        value: "Done — we'll message you when {state}'s PG fees change. Reply *STOP* any time to stop.",
      },
      on_stop: { label: "Reply to STOP", value: "Stopped — you won't get fee updates from us. Your PDFs stay in this chat." },
      none: {
        label: "No PDF for the state yet — {state}",
        long: true,
        value: "We don't have a {state} PDF yet. The college-by-college fees are here: {link} — or reply *1* and a counsellor will call you.",
      },
      cap: {
        label: "Daily limit reached",
        long: true,
        value: "You've had three PDFs from us today — the next ones are ready tomorrow. Reply *1* for a counsellor call.",
      },
      hub_title: { label: "PDF page — title", value: "NEET PG fees & stipend PDF, state wise" },
      hub_intro: {
        label: "PDF page — line — {count}",
        long: true,
        value: "{count} states ready: every MD/MS college's 2026-27 fees by quota, the stipend and the service bond, in one PDF per state. Tap a state — WhatsApp opens with the message typed; send it and the PDF arrives in a minute.",
      },
    },
  },
  // "Best / top medical colleges" (2026-12-31): /top-medical-colleges and the pages under it. The order is NIRF's rank,
  // then NMC's seats (lib/topColleges.ts) — never our opinion and never a closing rank.
  "page.top": {
    group: "Pages: top colleges — shared words",
    fields: {
      source: {
        label: "Source line — {nirf_year}",
        long: true,
        value:
          "Rank: NIRF {nirf_year}, Medical category, Ministry of Education. Seats and the year teaching began: NMC's college and course register. Fees: the state's or the college's own 2026-27 figures; a figure marked * is as listed for the counselling.",
      },
      cta: { label: "Hero button", value: "Check your chance by rank" },
      card_title: { label: "Hero card — heading — {nirf_year}", value: "Highest on NIRF {nirf_year}" },
      card_title_seats: { label: "Hero card — heading where no college is on NIRF's list", value: "Largest by MD/MS seats" },
      leaders_title: { label: "Best by one measure — heading", value: "Best by what matters to you" },
      leaders_intro: {
        label: "Best by one measure — line",
        long: true,
        value: "The lowest fee, the highest stipend, the most seats and the longest teaching record are often at four different colleges. The figures are the ones a college or its state has published, except those marked *, which are as listed for the counselling.",
      },
      lead_merit: { label: "Card — lowest state-quota fee", value: "Lowest fee, state quota in a private college" },
      lead_paid: { label: "Card — lowest management fee", value: "Lowest fee, management or deemed seat" },
      lead_mgmt: { label: "Card — lowest management fee, private colleges only", value: "Lowest fee, management seat" },
      lead_deemed: { label: "Card — lowest fee, deemed universities only", value: "Lowest fee, paid seat" },
      lead_stipend: { label: "Card — highest stipend", value: "Highest PG stipend, a month in year 1" },
      lead_seats: { label: "Card — most seats", value: "Most seats" },
      lead_ss: { label: "Card — most DM/MCh seats", value: "Most DM and MCh seats, for the step after MD/MS" },
      lead_oldest: { label: "Card — oldest", value: "Teaching the longest" },
      band_title: { label: "Counsellor band — heading — {name}", value: "Which of these can your rank reach?" },
      band_body: {
        label: "Counsellor band — line",
        long: true,
        value: "Send your rank and category. A counsellor marks the colleges on this list that are in your range, by quota and round, with the fee, bond and stipend of each.",
      },
      fee_note: { label: "Under a fee card — {count}", value: "Tuition a year, 2026-27. Read from the {count} colleges with an official figure." },
      how_title: { label: "How the list is ordered — heading", value: "How these lists are ordered" },
      how: {
        label: "How the list is ordered — one 'Heading | text' per line — {nirf_year}, {nirf_count}",
        long: true,
        value:
          "NIRF's rank comes first | NIRF is the Ministry of Education's own ranking. Its {nirf_year} Medical list names {nirf_count} institutions, judged on teaching, research, results, outreach and perception. It ranks the whole institution, not one branch.\n" +
          "Then NMC's approved seats | Most good colleges are not among NIRF's {nirf_count}. They follow in the order of the seats NMC has approved. NMC approves seats against faculty, beds and patient load, so more seats means a larger department. It is not a mark for teaching.\n" +
          "Nothing else moves a college | No fee, no advertisement and no opinion of ours changes the order. The rank a college closes at is a measure of demand, so it is not used.",
      },
      choose_title: { label: "How to choose — heading", value: "What to check before you call one the best" },
      choose: {
        label: "How to choose — one 'Heading | text' per line",
        long: true,
        value:
          "What your rank can reach | A list of top colleges helps only inside your range. Check it by rank, category and quota first.\n" +
          "The full cost | Tuition for every year, hostel, deposit and exam fees, on the exact seat you are offered.\n" +
          "Stipend and bond | What residents are paid today, and the service years and penalty in the papers you will sign.\n" +
          "The work | Ask two current residents about case load, night duties and how much they do with their own hands.\n" +
          "NMC's approval | The branch, the seats and the year should appear on NMC's list for the session you are joining.",
      },
      fee_words: {
        label: "Under the tables — what the fee and the marks mean",
        long: true,
        value:
          "Fees are tuition for one year. “State” is a seat the state's counselling allots, “Mgmt” a management seat and “Paid” a deemed university's. * As listed for the 2026 counselling: confirm it with the college before you pay.",
      },
      ini_line: {
        label: "Under a list — institutes outside NMC's register",
        long: true,
        value: "AIIMS, PGIMER, JIPMER and NIMHANS fill their MD/MS seats through INI-CET, a separate exam, so they are not in the tables.",
      },
      faq_title: { label: "FAQ — heading", value: "Questions people ask" },
      cue_hub: { label: "Link from other pages — India", value: "Top medical colleges in India: government, private and deemed" },
      cue_branch: { label: "Link from other pages — a branch — {branch}", value: "Best {branch} colleges in India: government, private and deemed" },
      cue_state: { label: "Link from other pages — a state — {state}", value: "Top medical colleges in {state}: government, private and deemed" },
      cue_government: { label: "Link from other pages — government", value: "Top government medical colleges in India, by NIRF rank and seats" },
      cue_private: { label: "Link from other pages — private", value: "Top private medical colleges in India, with the lowest fees" },
      cue_deemed: { label: "Link from other pages — deemed", value: "Top deemed medical universities in India, with the lowest fees" },
      cue_dnb: { label: "Link from other pages — DNB", value: "Top DNB hospitals in India, by seats and state" },
    },
  },
  "page.top_hub": {
    group: "Page: top medical colleges in India",
    fields: {
      eyebrow: { label: "Eyebrow — {colleges}", value: "{colleges} colleges on NMC's register" },
      title: { label: "Title", value: "Top medical colleges in India:" },
      accent: { label: "Accent words after the title", value: "government, private and deemed" },
      answer: {
        label: "Line under the title — {nirf_top}, {nirf_year}, {colleges}, {govt}, {private}, {deemed}",
        long: true,
        value:
          "{nirf_top} lead NIRF's {nirf_year} Medical list, the Ministry of Education's ranking. India has {colleges} colleges with MBBS or MD/MS seats on NMC's register: {govt} government, {private} private and {deemed} deemed. Below, the leading colleges of each kind, then by branch and by state.",
      },
      nirf_title: { label: "NIRF table — heading — {nirf_year}, {nirf_count}", value: "Top {nirf_count} medical colleges in India: NIRF's {nirf_year} list" },
      nirf_intro: {
        label: "NIRF table — line",
        long: true,
        value: "NIRF's own order and score, with the MBBS and MD/MS seats on NMC's register. A dash means the institute is outside that register: AIIMS, PGIMER, JIPMER and NIMHANS set their own seats.",
      },
      govt_title: { label: "Government — heading", value: "Top government medical colleges in India" },
      private_title: { label: "Private — heading", value: "Top private medical colleges in India" },
      deemed_title: { label: "Deemed — heading", value: "Top deemed medical universities in India" },
      types_intro: { label: "Type tables — line", long: true, value: "NIRF's rank first, then MD/MS seats. The fee is MBBS tuition for one year." },
      branches_title: { label: "Branches — heading", value: "Best colleges for each MD/MS branch" },
      branches_intro: {
        label: "Branches — line",
        long: true,
        value: "Open a branch for its best government, private and deemed colleges, with fees and stipends. Here, the college of each kind with the most seats in it on NMC's register.",
        was: ["The first two of each kind for the branch, with their seats in it. Open a branch for the full lists, fees and stipends."],
      },
      states_title: { label: "States — heading", value: "Top medical colleges, state by state" },
      states_intro: { label: "States — line", long: true, value: "The first two of each kind in the state, with their MD/MS seats." },
      faq: {
        label: "FAQ — one 'Question | Answer' per line — {nirf_top}, {nirf_year}, {govt_top}, {private_top}, {deemed_top}, {colleges}, {govt}, {private}, {deemed}, {mbbs_seats}, {low_merit}, {low_merit_at}, {low_paid}, {low_paid_at}",
        long: true,
        value:
          "Which is the No. 1 medical college in India? | {nirf_first} is ranked first in NIRF's {nirf_year} Medical list, the Ministry of Education's ranking. The first five are {nirf_five}.\n" +
          "Which are the top government medical colleges in India? | After AIIMS, PGIMER and JIPMER, the highest-ranked government colleges that fill MD/MS through NEET PG are {govt_top}.\n" +
          "Which is the best private medical college in India? | {private_top} are the highest-ranked private colleges on NIRF's {nirf_year} list. Among deemed universities they are {deemed_top}.\n" +
          "How many medical colleges are there in India? | NMC's register has {colleges} colleges with MBBS or MD/MS seats: {govt} government, {private} private and {deemed} deemed, with {mbbs_seats} MBBS seats between them. AIIMS and JIPMER are counted separately.\n" +
          "Which private medical college has the lowest MBBS fee? | Of the figures states have published for 2026-27, the lowest state-quota tuition in a private college is {low_merit} a year at {low_merit_at}. On management and deemed seats the lowest is {low_paid} a year at {low_paid_at}.\n" +
          "India ka sabse accha medical college kaunsa hai? | NIRF {nirf_year} ki Medical list mein {nirf_first} pehle number par hai. NEET PG wale government colleges mein {govt_top} sabse upar hain, aur private mein {private_top}. Aapki rank par kaunsa mil sakta hai, ye predictor mein rank daal kar dekhiye.",
      },
    },
  },
  "page.top_branch": {
    group: "Page: best colleges for a branch",
    fields: {
      eyebrow: { label: "Eyebrow — {branch}, {colleges}", value: "{colleges} colleges teach it" },
      title: { label: "Title — {branch}", value: "Best {branch} colleges in India:" },
      accent: { label: "Accent words after the title", value: "government, private and deemed" },
      answer: {
        label: "Line under the title — {branch}, {nirf_top}, {nirf_year}, {colleges}, {seats}, {govt}, {private}, {deemed}",
        long: true,
        value:
          "Of the {colleges} colleges with {branch} seats, {nirf_top} stand highest on NIRF's {nirf_year} Medical list. {govt} are government, {private} private and {deemed} deemed, with {seats} seats between them.",
      },
      govt_title: { label: "Government — heading — {branch}", value: "Best government colleges for {branch}" },
      govt_intro: { label: "Government — line — {branch}, {govt_large}", long: true, value: "NIRF-ranked colleges first, then the largest {branch} departments. The most seats in a government college: {govt_large}." },
      private_title: { label: "Private — heading — {branch}", value: "Best private colleges for {branch}" },
      private_intro: {
        label: "Private — line — {branch}",
        long: true,
        value: "“State” is the fee on a seat the state's counselling allots; “Mgmt” is the management seat. Both are tuition for one year.",
      },
      deemed_title: { label: "Deemed — heading — {branch}", value: "Best deemed universities for {branch}" },
      deemed_intro: { label: "Deemed — line — {branch}", long: true, value: "MCC fills their seats on an All India Rank; a few also give seats to their state's counselling. “Paid” is the seat MCC allots. Tuition for one year." },
      places_title: { label: "State by state — heading — {branch}", value: "Best {branch} colleges, state by state" },
      places_intro: { label: "State by state — line — {branch}", long: true, value: "The leading colleges of each kind in the state, with their {branch} seats in brackets." },
      place_heading: { label: "One state's heading — {branch}, {state}", value: "{branch} in {state}" },
      place_more: { label: "One state's link — {branch}, {state}", value: "Cut off, seats and fees in {state}" },
      more: { label: "Under a table — {branch}, {shown}, {total}", value: "{shown} of {total} shown." },
      more_link: { label: "Under a table — the link — {branch}", value: "{branch} cut off, fees and every college" },
      faq: {
        label: "FAQ — one 'Question | Answer' per line — {branch}, {nirf_top}, {nirf_year}, {govt_top}, {private_top}, {deemed_top}, {colleges}, {seats}, {govt}, {private}, {deemed}, {largest}, {largest_at}, {low_merit}, {low_merit_at}, {low_paid}, {low_paid_at}, {stipend}, {stipend_at}",
        long: true,
        value:
          "Which is the best college for {branch} in India? | Of the colleges that fill {branch} through NEET PG, {nirf_top} are the highest on NIRF's {nirf_year} Medical list. AIIMS, PGIMER and JIPMER are on that list too, and admit through INI-CET, a separate exam. NIRF ranks whole institutions, so compare the department too: its seats, case load and stipend.\n" +
          "Which is the best government college for {branch}? | {govt_top} come first, by NIRF's rank and then by NMC's seats. {govt} government colleges teach {branch}.\n" +
          "Which is the best private college for {branch}? | {private_top} come first among private colleges, by NIRF's rank and then by NMC's seats. Among deemed universities they are {deemed_top}.\n" +
          "Which private college has the lowest {branch} fee? | Of the official 2026-27 figures, the lowest state-quota tuition in a private college is {low_merit} a year at {low_merit_at}. On management and deemed paid seats the lowest is {low_paid} a year at {low_paid_at}.\n" +
          "Which college has the most {branch} seats? | {largest_at}, with {largest} seats on NMC's register. India has {seats} {branch} seats in {colleges} colleges.\n" +
          "{branch} ke liye India ka best college kaunsa hai? | NEET PG se milne wale colleges mein {nirf_top} NIRF {nirf_year} ki list mein sabse upar hain. Private mein {private_top} aate hain. College chunne se pehle seats, stipend, fees aur bond zaroor dekhiye.",
      },
      faq_state: {
        label: "FAQ for the largest states — one 'Question | Answer' — {branch}, {state}, {state_colleges}, {state_seats}, {state_top}",
        long: true,
        value:
          "Which is the best {branch} college in {state}? | {state_top} come first in {state}, by NIRF's rank and then by {branch} seats. The state has {state_colleges} colleges teaching {branch}, with {state_seats} seats.",
      },
      others_title: { label: "Other branches — heading", value: "Best colleges for other branches" },
    },
  },
  "page.top_state": {
    group: "Page: top medical colleges in a state",
    fields: {
      eyebrow: { label: "Eyebrow — {state}, {colleges}", value: "{state} · {colleges} medical colleges" },
      title: { label: "Title — {state}", value: "Top medical colleges in {state}:" },
      accent: { label: "Accent words after the title", value: "government, private and deemed" },
      answer: {
        label: "Line under the title — {state}, {nirf_top}, {nirf_year}, {colleges}, {split}, {mbbs_seats}, {mdms_seats}",
        long: true,
        value: "{nirf_top} stand highest in {state} on NIRF's {nirf_year} Medical list. The state has {colleges} medical colleges on NMC's register ({split}), with {mbbs_seats} MBBS and {mdms_seats} MD/MS seats.",
      },
      answer_unranked: {
        label: "The same line where no college is on NIRF's list — {state}, {largest_at}, {largest}, {colleges}, {split}, {mbbs_seats}, {mdms_seats}, {nirf_count}",
        long: true,
        value: "{state} has {colleges} medical colleges on NMC's register ({split}), with {mbbs_seats} MBBS and {mdms_seats} MD/MS seats. None is among the {nirf_count} on NIRF's {nirf_year} Medical list. The largest for MD/MS is {largest_at}, with {largest} seats.",
      },
      govt_title: { label: "Government — heading — {state}", value: "Best government medical colleges in {state}" },
      govt_intro: { label: "Government — line — {state}", long: true, value: "NIRF-ranked colleges first, then by MD/MS seats. The fee is MBBS tuition for one year on a state-quota seat." },
      private_title: { label: "Private — heading — {state}", value: "Best private medical colleges in {state}" },
      private_intro: { label: "Private — line — {state}", long: true, value: "MBBS tuition for one year: “State” on a seat the state's counselling allots at its fixed fee, “Mgmt” on a management seat." },
      deemed_title: { label: "Deemed — heading — {state}", value: "Deemed medical universities in {state}" },
      deemed_intro: { label: "Deemed — line — {state}", long: true, value: "MCC fills their seats on an All India Rank; a few also give seats to the state's counselling. The fee is MBBS tuition for one year." },
      ini: { label: "Under the government table — {ini}", long: true, value: "{ini} also teach here, outside NMC's register. Their MBBS seats are filled by MCC and their MD/MS seats through INI-CET." },
      branches_title: { label: "Branches — heading — {state}", value: "Best colleges in {state} for each MD/MS branch" },
      branches_intro: { label: "Branches — line — {state}", long: true, value: "The leading colleges of each kind in {state}, with their seats in the branch in brackets." },
      place_heading: { label: "One branch's heading — {branch}, {state}", value: "{branch} in {state}" },
      place_more: { label: "One branch's link — {branch}, {state}", value: "{branch} cut off and fees in {state}" },
      more: { label: "Under a table — {shown}, {total}", value: "{shown} of {total} shown." },
      more_link: { label: "Under a table — the link — {state}", value: "Every MBBS college in {state}, with fees" },
      more_link_pg: { label: "Under a table — the second link — {state}", value: "MD/MS cut off and seats in {state}" },
      faq: {
        label: "FAQ — one 'Question | Answer' per line — {state}, {nirf_first}, {nirf_top}, {nirf_year}, {govt_top}, {private_top}, {deemed_top}, {colleges}, {govt}, {private}, {deemed}, {split}, {mbbs_seats}, {mdms_seats}, {largest}, {largest_at}, {low_merit}, {low_merit_at}, {low_paid}, {low_paid_at}, {oldest}, {oldest_at}",
        long: true,
        value:
          "Which is the No. 1 medical college in {state}? | {nirf_first} is the highest-ranked in {state} on NIRF's {nirf_year} Medical list.\n" +
          "Which are the best government medical colleges in {state}? | {govt_top}, by NIRF's rank and then by MD/MS seats on NMC's register. {state} has {govt} government colleges in all.\n" +
          "Which is the best private medical college in {state}? | {private_top} come first among private colleges, by NIRF's rank and then by MD/MS seats. {state} has {private} of them.\n" +
          "Which deemed medical universities are in {state}? | {deemed_top}. MCC fills their seats on an All India Rank, so students of any state can apply.\n" +
          "Which private medical college in {state} has the lowest MBBS fee? | On a state-quota seat the lowest tuition is {low_merit} a year at {low_merit_at}, from the official 2026-27 figures. Hostel and other charges are extra.\n" +
          "What is the lowest management-quota MBBS fee in {state}? | {low_paid} a year at {low_paid_at}, among the official 2026-27 figures we hold. Hostel and other charges are extra.\n" +
          "How many medical colleges are there in {state}? | {colleges} on NMC's register: {split}. They have {mbbs_seats} MBBS and {mdms_seats} MD/MS seats.\n" +
          "{state} ka sabse accha medical college kaunsa hai? | Government mein {govt_top} aur private mein {private_top} sabse upar aate hain: pehle NIRF ki rank, phir NMC ki MD/MS seats ke hisab se. Apni rank par kaunsa mil sakta hai, ye predictor mein dekhiye.",
      },
      others_title: { label: "Other states — heading", value: "Top medical colleges in other states" },
    },
  },
  "page.top_type": {
    group: "Page: top government / private / deemed colleges in India",
    fields: {
      eyebrow: { label: "Eyebrow — {type_name}, {colleges}", value: "{colleges} colleges, all of India" },
      title_government: { label: "Title — government", value: "Top government medical colleges in India:" },
      title_private: { label: "Title — private", value: "Top private medical colleges in India:" },
      title_deemed: { label: "Title — deemed", value: "Top deemed medical universities in India:" },
      accent_government: { label: "Accent — government", value: "by NIRF rank and seats" },
      accent_private: { label: "Accent — private", value: "rank, seats and lowest fees" },
      accent_deemed: { label: "Accent — deemed", value: "rank, seats and lowest fees" },
      answer_government: {
        label: "Line under the title — government — {ini_top}, {nirf_top}, {nirf_year}, {colleges}, {mbbs_seats}, {mdms_seats}",
        long: true,
        value: "{ini_top} are the highest government institutes on NIRF's {nirf_year} Medical list. Among colleges that fill MD/MS through NEET PG, {nirf_top} stand highest. India has {colleges} government colleges on NMC's register, with {mbbs_seats} MBBS and {mdms_seats} MD/MS seats.",
      },
      answer_private: {
        label: "Line under the title — private",
        long: true,
        value: "{nirf_top} are the highest-ranked private colleges on NIRF's {nirf_year} Medical list. India has {colleges} private colleges on NMC's register, with {mbbs_seats} MBBS and {mdms_seats} MD/MS seats. Deemed universities have a page of their own.",
      },
      answer_deemed: {
        label: "Line under the title — deemed",
        long: true,
        value: "{nirf_top} are the highest-ranked deemed universities on NIRF's {nirf_year} Medical list. India has {colleges} deemed medical colleges, with {mbbs_seats} MBBS and {mdms_seats} MD/MS seats. MCC fills them on an All India Rank, so a student of any state can apply.",
      },
      table_title_government: { label: "Table heading — government — {shown}", value: "The {shown} leading government medical colleges" },
      table_title_private: { label: "Table heading — private — {shown}", value: "The {shown} leading private medical colleges" },
      table_title_deemed: { label: "Table heading — deemed — {shown}", value: "The {shown} leading deemed medical universities" },
      table_intro: { label: "Table — line", long: true, value: "NIRF's rank first, then MD/MS seats. The fee is MBBS tuition for one year, from official 2026-27 figures where the state or the college has published one." },
      low_title_private: { label: "Low fees — heading — private", value: "Private medical colleges with the lowest fees" },
      low_title_deemed: { label: "Low fees — heading — deemed", value: "Deemed universities with the lowest fees" },
      places_title: { label: "State by state — heading", value: "State by state" },
      places_intro: { label: "State by state — line", long: true, value: "The first five in each state, with their MD/MS seats in brackets." },
      place_more: { label: "One state's link — {state}", value: "Top medical colleges in {state}" },
      faq_government: {
        label: "FAQ — government — one 'Question | Answer' per line — {nirf_top}, {nirf_year}, {colleges}, {mbbs_seats}, {mdms_seats}, {largest}, {largest_at}",
        long: true,
        value:
          "Which is the best government medical college in India? | On NIRF's {nirf_year} Medical list, {ini_top} are the highest government institutes. Among government colleges that fill MD/MS through NEET PG, {nirf_top} stand highest.\n" +
          "How many government medical colleges are there in India? | {colleges} on NMC's register, with {mbbs_seats} MBBS and {mdms_seats} MD/MS seats. AIIMS and JIPMER are counted separately.\n" +
          "Which government college has the most MD/MS seats? | {largest_at}, with {largest} MD/MS seats.\n" +
          "Can a student from another state get a government medical college? | Yes, through the All India Quota: 15% of MBBS and 50% of MD/MS seats in state government colleges are filled by MCC on an All India Rank. The rest follow the state's own domicile rules.\n" +
          "Sabse accha government medical college kaunsa hai? | NIRF {nirf_year} ki list mein {ini_top} sabse upar hain. NEET PG wale government colleges mein {nirf_top} aage hain.",
      },
      faq_private: {
        label: "FAQ — private — one 'Question | Answer' per line — also {low_merit}, {low_merit_at}, {low_paid}, {low_paid_at}",
        long: true,
        value:
          "Which is the best private medical college in India? | {nirf_top} are the highest-ranked private colleges on NIRF's {nirf_year} Medical list. Deemed universities such as Amrita and Kasturba Medical College, Manipal are ranked too and are listed separately.\n" +
          "Which private medical college has the lowest MBBS fee? | On a state-quota seat, the lowest official 2026-27 tuition is {low_merit} a year at {low_merit_at}. On a management seat it is {low_paid} a year at {low_paid_at}.\n" +
          "How many private medical colleges are there in India? | {colleges} on NMC's register, with {mbbs_seats} MBBS and {mdms_seats} MD/MS seats. Deemed universities are not in this count.\n" +
          "Does a private medical college need a NEET rank? | Yes. Every MBBS and MD/MS seat, management and NRI quota included, is filled through counselling and needs a NEET qualification.\n" +
          "Kam fees wale private medical colleges kaunse hain? | State quota seat par sabse kam official fees {low_merit} saal ki hai, {low_merit_at} mein. Management seat par {low_paid}, {low_paid_at} mein. Hostel aur baaki charges alag hote hain.",
      },
      faq_deemed: {
        label: "FAQ — deemed — one 'Question | Answer' per line — also {low_paid}, {low_paid_at}",
        long: true,
        value:
          "Which is the best deemed medical university in India? | {nirf_top} are the highest-ranked on NIRF's {nirf_year} Medical list.\n" +
          "Which deemed university has the lowest MBBS fee? | {low_paid} a year at {low_paid_at}, among the official 2026-27 figures we hold. Hostel, deposit and other charges are extra.\n" +
          "How many deemed medical colleges are there in India? | {colleges}, with {mbbs_seats} MBBS and {mdms_seats} MD/MS seats.\n" +
          "Do deemed universities have a state quota? | Most have none: MCC fills their seats on an All India Rank, so a student from any state can apply. A few also give seats to their own state's counselling. Up to 15% are NRI seats.\n" +
          "Sabse sasti deemed medical university kaunsi hai? | Official 2026-27 figures mein sabse kam MBBS fees {low_paid} saal ki hai, {low_paid_at} mein. Hostel aur baaki charges alag hote hain.",
      },
      others_title: { label: "More lists — heading", value: "More lists" },
    },
  },
  "page.top_dnb": {
    group: "Page: top DNB hospitals in India",
    fields: {
      eyebrow: { label: "Eyebrow — {year}", value: "MCC's DNB seats · {year}" },
      title: { label: "Title", value: "Top DNB hospitals in India:" },
      accent: { label: "Accent words after the title", value: "by seats, branches and state" },
      answer: {
        label: "Line under the title — {hospitals}, {seats}, {year}, {top}",
        long: true,
        value: "{hospitals} hospitals offer {seats} DNB seats in MCC's NEET PG {year} counselling. The largest DNB programmes are at {top}. Listed by seats, since NBEMS does not rank its hospitals.",
      },
      source: { label: "Source line — {year}", long: true, value: "MCC's NEET PG {year} seat matrix for DNB. A hospital's seats are its broad-speciality DNB seats in all branches together." },
      card_title: { label: "Hero card — heading", value: "Most DNB seats" },
      table_title: { label: "Table — heading — {shown}", value: "The {shown} hospitals with the most DNB seats" },
      table_intro: { label: "Table — line", long: true, value: "More seats in more branches usually means a larger teaching hospital. It is not a mark for training: ask current residents about theatre time, thesis support and the pass rate." },
      states_title: { label: "State by state — heading", value: "DNB hospitals, state by state" },
      states_intro: { label: "State by state — line", long: true, value: "The leading hospitals of each state by DNB seats, with the seats in brackets." },
      choose_title: { label: "How to choose — heading", value: "What to check in a DNB hospital" },
      choose: {
        label: "How to choose — one 'Heading | text' per line",
        long: true,
        value:
          "Pass rate | Ask for the department's final theory and practical results of the last three batches, in writing.\n" +
          "Case load and hands-on work | A busy ward helps only if residents examine, operate and take decisions.\n" +
          "Stipend | It differs from hospital to hospital. Ask what this year's batch is paid each month, and on what date.\n" +
          "Other branches in the building | Radiology, pathology, ICU and anaesthesia on site make a stronger programme.\n" +
          "Accreditation | Check that the hospital's NBEMS accreditation in your branch covers the session you are joining.",
      },
      faq: {
        label: "FAQ — one 'Question | Answer' per line — {hospitals}, {seats}, {year}, {top}, {first}, {first_seats}, {first_branches}",
        long: true,
        value:
          "Which is the best hospital for DNB in India? | NBEMS does not rank DNB hospitals. By size, {top} have the most DNB seats in MCC's {year} matrix. Compare pass rate, case load and stipend in your own branch before you choose.\n" +
          "How many DNB hospitals are there in India? | {hospitals} hospitals with {seats} DNB seats are in MCC's NEET PG {year} seat matrix.\n" +
          "Which hospital has the most DNB seats? | {first}, with {first_seats} seats in {first_branches} branches.\n" +
          "Is DNB equal to MD or MS? | It is a recognised postgraduate qualification awarded by NBEMS, and DNB doctors practise as specialists. For medical college faculty posts, NMC sets conditions; check its current teacher-eligibility rules if you aim to teach.\n" +
          "DNB ke liye best hospital kaise chunein? | Pehle apni branch ki pass rate, case load aur stipend poochhiye. Seats ke hisab se sabse bade hospitals {top} hain, par badi list ka matlab behtar training nahi hota.",
      },
    },
  },
  // Medical colleges by city (2026-11-11): one page per city, every figure from the city's own colleges.
  "page.city": {
    group: "Page: medical colleges in a city",
    fields: {
      eyebrow: { label: "Eyebrow — {state}, {city}", value: "{state} · {city}" },
      title: { label: "Title — {city}", value: "Medical colleges in {city}" },
      accent: { label: "Accent words after the title", value: "PG fees, MD/MS seats and stipend" },
      answer: {
        label: "Line under the title — {city}, {mdms}, {seats}, {govt}, {others}",
        long: true,
        value: "{city} has {mdms} MD/MS colleges with {seats} MD/MS seats on NMC's register: {govt} government and {others} private or deemed. Their 2026-27 PG fees, stipend, bond and branches, college by college.",
      },
      subtitle: {
        label: "Line under the title when NMC's seats are missing — {city}",
        long: true,
        value: "Every MD/MS college in {city}: the 2026-27 PG fee on each kind of seat, stipend, bond and the branches taught, with the city's MBBS colleges and DNB hospitals.",
      },
      cta: { label: "Hero button", value: "Check your chance by rank" },
      source: {
        label: "Source line",
        long: true,
        value:
          "Seats: NMC's college and course register. Fees: each college's 2026-27 notice where it has published one, else the fee listed for the 2026 counselling. Stipend: the college's published figure. Bond: the state's own 2026-27 rules where we hold them; otherwise no figure is quoted — ask for it in writing.",
        was: [
          "Seats: NMC's college and course register. Fees: each college's 2026-27 notice where it has published one, else the fee listed for the 2026 counselling. Stipend: the college's published figure. Bond: as listed for the counselling, not an official notice — confirm with the state's notice.",
        ],
      },
      colleges_title: { label: "Colleges table — heading — {city}", value: "MD/MS colleges in {city}" },
      colleges_intro: {
        label: "Colleges table — line",
        long: true,
        value: "One row a college. The fee is the college's yearly PG fee on that kind of seat, from its cheapest to its dearest branch; a figure marked * is as listed for the counselling, the rest from the college's 2026-27 notice.",
      },
      fees_title: { label: "Fees — heading — {city}", value: "PG fees in {city}, 2026-27" },
      fees_intro: {
        label: "Fees — line",
        long: true,
        value: "One figure per college — the middle of its branches on that kind of seat — then the city's middle and its middle 80%. Only a kind of seat with three or more colleges is shown.",
      },
      seats_title: { label: "Seats & counselling — heading — {city}", value: "Seats and counselling" },
      stipend_title: { label: "Stipend & bond — heading", value: "Stipend and bond" },
      branches_title: { label: "Branches — heading — {city}", value: "Branches taught in {city}" },
      mbbs_title: { label: "MBBS colleges — heading — {city}", value: "MBBS colleges in {city}" },
      dnb_title: { label: "DNB hospitals — heading — {city}", value: "DNB hospitals in {city}" },
      dnb_intro: {
        label: "DNB hospitals — line",
        long: true,
        value: "Hospitals that train DNB residents under NBEMS. They are listed apart and never counted as medical colleges.",
      },
      faq_title: { label: "FAQ heading — {city}", value: "PG in {city}: common questions" },
      faq: {
        label:
          "FAQ — one \"Question | Answer\" per line — {city}, {state}, {mdms}, {seats}, {govt}, {others}, {govt_fee}, {private_fee}, {mgmt_fee}, {deemed_fee}, {stipend}, {stipend_colleges}, {govt_stipend}, {bonded}, {govt_terms}, {bond_years}, {authority}, {mbbs}, {mbbs_seats}, {aiq_seats}",
        long: true,
        value: [
          "How many MD/MS colleges are there in {city}? | {city} has {mdms} MD/MS colleges with {seats} MD/MS seats on NMC's register: {govt} government and {others} private or deemed.",
          "What is the PG fee in government colleges in {city}? | {govt_fee} a year in the middle on state-quota seats, one figure per college, 2026-27.",
          "What is the PG fee in private medical colleges in {city}? | On state-quota seats {private_fee} a year in the middle; on management seats {mgmt_fee}, one figure per college, 2026-27.",
          "What is the PG fee in deemed universities in {city}? | {deemed_fee} a year in the middle on paid seats, one figure per college, 2026-27.",
          "What is the PG stipend in {city}? | {stipend} a month in the first year in the middle, across {stipend_colleges} colleges that publish one.",
          "What is the PG stipend in government colleges in {city}? | {govt_stipend} a month in the first year in the middle.",
          "Is there a service bond in {city}'s government colleges? | {bonded} of {govt_terms} government colleges list a service bond, usually {bond_years}, as listed for the counselling. The state's own notice is the final word.",
          "Which counselling fills PG seats in {city}? | MCC's counselling fills the All India Quota ({aiq_seats} seats here in 2026), deemed universities and central universities; {authority} fills {state}'s own quota seats.",
          "How many MBBS colleges are there in {city}? | {mbbs} MBBS colleges with {mbbs_seats} seats on NMC's register.",
        ].join("\n"),
      },
      lead_title: { label: "Enquiry form — heading — {city}", value: "Choosing a PG seat in {city}?" },
      lead_body: {
        label: "Enquiry form — line",
        long: true,
        value: "Tell us your rank and budget. A counsellor sets the colleges of {city} and its state against your rank, quota and fee, round by round.",
        was: ["Tell us your rank and budget. A counsellor sets the colleges of {city} and its state against your rank, quota and fee, round by round. No one can promise a seat: counselling allots it."],
      },
    },
  },
  "page.city_hub": {
    group: "Page: medical colleges by city (the index)",
    fields: {
      eyebrow: { label: "Eyebrow", value: "Medical colleges by city" },
      title: { label: "Title", value: "Medical colleges by city" },
      accent: { label: "Accent words", value: "PG fees, MD/MS seats and stipend" },
      subtitle: {
        label: "Line under the title — {cities}, {colleges}",
        long: true,
        value: "{cities} cities with five or more MD/MS colleges — {colleges} colleges in all. Each city's page gives every college's PG fee, NMC seats, stipend, bond and branches.",
      },
    },
  },
  "page.pg_choice_filling.strategy": {
    group: "Page: NEET PG choice filling — strategy",
    fields: {
      eyebrow: { label: "Eyebrow — {round}", value: "Before you lock {round}" },
      title: { label: "Heading", value: "Your rank decides what you can get. Your strategy decides what you actually get." },
      intro: {
        label: "Opening line",
        value:
          "Every round, candidates with almost the same rank end up in very different seats — one in a government college they wanted, another paying lakhs more for a seat they did not. The difference is rarely luck. It is the order of the list, the Freeze-or-Float call, and the deadlines nobody missed.",
        long: true,
      },
      facts_title: { label: "Heading over the list", value: "Where candidates lose the seat their rank could have got" },
      points: {
        label: "Where seats are lost — one per line; the first sentence shows in bold ({upgraded}, {last_year}: a line is left out when there is no figure)",
        value: [
          "Wrong order, wrong seat. MCC gives you the first seat on your list that your rank still reaches. Put a better college below a weaker one and the better seat goes to someone else — even when your rank was enough for it.",
          "No plan for the upgrade. Each round takes a fresh list, and an upgrade can only go to a seat on it. {upgraded} candidates moved to a better seat in round 2 of {last_year} — the ones whose list was ready for it.",
          "One wrong click. Float, and the moment you are upgraded your old seat is cancelled for good. From round 2 on, a seat you do not join costs your security deposit.",
          "Surprises after allotment. Two seats that close at similar ranks can differ by lakhs in fees, by years of service bond and by thousands a month in stipend — most families find out after they have locked.",
          "Last-minute problems. A document your state stops you on, a reporting window of a few days, an All India seat and a state seat to juggle — miss one step and the seat is gone.",
          "Last year's numbers read wrong. Closing ranks move between rounds, wider or tighter, so a list built only on round 1 cut-offs leaves real options out.",
        ].join("\n"),
        long: true,
      },
      expert_title: { label: "Counsellor card — heading", value: "How our counsellors take you to the best seat your rank can reach" },
      expert_points: {
        label: "Counsellor card — one point per line",
        value: [
          "Informed decisions: every college checked for its round-by-round closing ranks in your category, fees, bond and stipend before it goes on your list",
          "A disciplined order: dream, target and safe seats placed so an upgrade can only take you up",
          "A plan for every round: when to Freeze, when to Float, and what to do in your state counselling at the same time",
          "No surprises: the full cost, the bond and the documents known before you lock, not after you report",
          "No last-minute rush: deadlines, documents and reporting tracked for you, round by round",
          "Your final list gone through with you before you lock it",
        ].join("\n"),
        long: true,
      },
      cta: { label: "Button — WhatsApp", value: "Get Expert Counselling" },
      wa_text: { label: "The WhatsApp message — {round}", value: "Hi Admission Hands, I need help with my NEET counselling {round} choice filling.", was: ["Hi Admission Hands, I need help with my NEET PG {round} choice filling."] },
      call: { label: "Button — call", value: "Call a counsellor" },
      note: {
        label: "Small print under the buttons",
        value:
          "Counselling allots the seat, and no one can honestly promise one. What a counsellor gives you is a list and a plan built so that your rank gets the best seat it can. The fee is told before anything starts.",
        long: true,
      },
    },
  },
  "page.pg_choice_filling.hero": {
    group: "Page: NEET PG choice filling, upgrade & free exit",
    fields: hero({
      eyebrow: { label: "Hero eyebrow — {year}", value: "NEET PG {year} · MCC counselling" },
      title: { label: "Hero title", value: "Choice filling, upgradation" },
      title_live: {
        label: "Hero title while a round's choices are being filled — {round} (e.g. Round 2)",
        value: "NEET PG {round} choice filling, upgradation",
      },
      accent: { label: "Hero title, coloured part", value: "and free exit" },
      subtitle: {
        label: "Hero line",
        value:
          "What you can change before locking, what Freeze and Float mean, when leaving a seat is free and when it costs your deposit — round by round, from MCC's own bulletin and notices.",
        long: true,
      },
      cta: { label: "Hero button", value: "See your round 2 chances" },
      source: {
        label: "Source line",
        value:
          "From MCC's NEET PG 2026 Information Bulletin & Counselling Scheme and its notices, each named below. MCC revises its rules and dates; its latest notice always wins.",
        long: true,
      },
    }),
  },
  "page.pg_choice_filling.body": {
    group: "Page: NEET PG choice filling — FAQ",
    fields: {
      faq1_q: { label: "Question 1", value: "Can I change my NEET PG choices after locking?" },
      faq1_a: {
        label: "Answer 1",
        value:
          "No. You can add, delete and reorder choices until you lock them; once locked they cannot be changed, and MCC will not unlock them on request. If you do not lock, what you saved is locked automatically at the time MCC notifies.",
        long: true,
      },
      faq2_q: { label: "Question 2", value: "How many choices should I fill in NEET PG counselling?" },
      faq2_a: {
        label: "Answer 2",
        value: "There is no limit. MCC's bulletin suggests filling 30 to 40 choices — every seat you would actually join, in the order you would prefer it.",
        long: true,
      },
      faq3_q: { label: "Question 3", value: "What is free exit in NEET PG counselling?" },
      faq3_a: {
        label: "Answer 3",
        value:
          "Free exit is leaving a round 1 seat without losing your security deposit — by not reporting, or by resigning within MCC's window. You stay eligible for round 2 without registering again. It is available only in round 1.",
        long: true,
      },
      faq4_q: { label: "Question 4", value: "Is there free exit in NEET PG round 2?" },
      faq4_a: {
        label: "Answer 4",
        value:
          "No. If you are allotted a seat in round 2 and do not join it, or surrender it, your security deposit is forfeited. You can still take part in round 3, paying the fee again.",
        long: true,
      },
      faq5_q: { label: "Question 5", value: "What happens to my round 1 seat if I am upgraded in round 2?" },
      faq5_a: {
        label: "Answer 5",
        value:
          "It is cancelled at once and allotted to the next candidate on merit. You take relieving online and join the round 2 seat; you have no claim on the round 1 seat any more.",
        long: true,
      },
      faq6_q: { label: "Question 6", value: "What is the difference between Freeze and Float?" },
      faq6_a: {
        label: "Answer 6",
        value:
          "Freeze means you keep the seat and want no upgrade: you join it in person at the college. Float means you want an upgrade: your documents are verified online by the allotted college and you give your willingness online, without visiting. The willingness can be submitted only once.",
        long: true,
      },
      faq7_q: { label: "Question 7", value: "Can I resign a NEET PG round 3 seat?" },
      faq7_a: {
        label: "Answer 7",
        value:
          "No. Once you join a round 3 seat you cannot resign it or upgrade from it. If you do not join it, the deposit is forfeited and you cannot take part in any further MCC round.",
        long: true,
      },
      faq8_q: { label: "Question 8", value: "How much is the NEET PG counselling security deposit?" },
      faq8_a: {
        label: "Answer 8",
        value:
          "₹25,000 for unreserved and EWS candidates on the All India Quota (registration ₹1,000), ₹10,000 for SC, ST, OBC and PwD (registration ₹500), and ₹2,00,000 for deemed universities in every category (registration ₹5,000). It is refunded after the counselling ends unless it is forfeited.",
        long: true,
      },
      faq9_q: { label: "Question 9", value: "Will leaving a seat bar me from next year's NEET PG?" },
      faq9_a: {
        label: "Answer 9",
        value:
          "MCC's 2026 bulletin names no bar from next year's NEET PG. What it names is forfeiture of the deposit, removal from further MCC rounds after an unjoined round 3 seat, and — for AFMS institutions only — a three-year bar for Priority III–V candidates who failed to report for, or vacated, a seat that then lapsed. In the 2024 counselling MCC did announce a year's bar for not joining a stray-round seat, so read each year's notices; the Delhi High Court held in March 2026 that only forfeiture applied in the 2025 cycle.",
        long: true,
      },
      lead_title: { label: "Enquiry form heading", value: "Float or freeze? Talk it through first" },
      lead_body: {
        label: "Enquiry form line",
        value:
          "A seat given up cannot be taken back. Tell us your rank and the seat you hold; a counsellor will look at what moved last year and help you decide before the window closes.",
        long: true,
      },
    },
  },
  "page.pg_fees.hero": {
    group: "Page: NEET PG fees (fee matrix)",
    fields: hero({
      eyebrow: { label: "Hero eyebrow", value: "NEET PG fees · {year}" },
      title: { label: "Hero title", value: "MD/MS fees in India," },
      accent: { label: "Hero title, coloured part", value: "state by state" },
      subtitle: {
        label: "Hero line — {colleges}, {states}, {official}",
        value:
          "The yearly MD/MS fee at {colleges} colleges in {states} states — government, private and deemed — quota by quota, with each college's own 2026-27 notice wherever one is out ({official} colleges so far).",
        long: true,
      },
      cta: { label: "Hero button", value: "Check your PG chances" },
      source: {
        label: "Source line",
        value:
          "Fees marked 2026-27 are as printed in the college's or the counselling authority's 2026-27 notice; the rest are as listed for the counselling (*). Tuition only where the notice prints it; hostel, deposit and bond are extra. DNB seats are left out: NBEMS has not published a 2026 fee.",
        long: true,
      },
    }),
  },
  "page.pg_fees.body": {
    group: "Page: NEET PG fees (fee matrix) — body",
    fields: {
      table_title: { label: "Table heading", value: "PG fees in every state" },
      table_intro: {
        label: "Table line",
        value:
          "The middle fee a year for each kind of seat, one figure per college. Open a state for every college, quota and branch.",
        long: true,
      },
      faq_title: { label: "FAQ heading", value: "NEET PG fees: common questions" },
      faq1_q: { label: "Question 1", value: "What is the MD/MS fee in government medical colleges in India?" },
      faq1_a: {
        label: "Answer 1 — {govt_median}, {govt_colleges}",
        value:
          "On the state government quota the middle fee is {govt_median} a year across {govt_colleges} government colleges. It differs a great deal by state, from a few thousand rupees to over a lakh; the state table shows each.",
        long: true,
      },
      faq2_q: { label: "Question 2", value: "What is the MD/MS fee in private medical colleges?" },
      faq2_a: {
        label: "Answer 2 — {private_state_median}, {private_mgmt_median}, {private_colleges}",
        value:
          "At {private_colleges} private colleges, a seat filled by the state's merit list costs a middle {private_state_median} a year, and a management seat {private_mgmt_median}. The fee is per seat type, so the same college charges both.",
        long: true,
      },
      faq3_q: { label: "Question 3", value: "What is the PG fee at deemed universities?" },
      faq3_a: {
        label: "Answer 3 — {deemed_median}, {deemed_colleges}",
        value:
          "A deemed university's paid (management) seat, allotted by MCC, costs a middle {deemed_median} a year across {deemed_colleges} deemed universities. Several charge NRI seats in US dollars.",
        long: true,
      },
      faq4_q: { label: "Question 4", value: "What is the NRI quota fee for MD/MS?" },
      faq4_a: {
        label: "Answer 4 — {nri_median}",
        value: "The middle NRI-quota fee is {nri_median} a year, one figure per college across private colleges and deemed universities.",
        long: true,
      },
      faq5_q: { label: "Question 5", value: "Are these the 2026-27 fees?" },
      faq5_a: {
        label: "Answer 5 — {official}, {colleges}",
        value:
          "{official} of the {colleges} colleges have their fee from their own or the counselling authority's 2026-27 notice, printed exactly. The rest are as listed for the counselling and shown as an approximate bracket marked *. Confirm your seat's fee with the college before you pay.",
        long: true,
      },
      lead_title: { label: "Enquiry form heading", value: "Want the fee for your exact seat?" },
      lead_body: {
        label: "Enquiry form line",
        value: "Tell us your rank and budget. A counsellor will tell you which seats fit, what each costs a year, and the bond that comes with it.",
        long: true,
      },
    },
  },
  "page.pg_fees_state.hero": {
    group: "Page: NEET PG fees, one state",
    fields: hero({
      eyebrow: { label: "Hero eyebrow — {state}", value: "NEET PG fees · {state} · {year}" },
      title: { label: "Hero title — {state}", value: "{state} MD/MS fees," },
      accent: { label: "Hero title, coloured part", value: "college by college" },
      subtitle: {
        label: "Hero line — {state}, {colleges}, {official}",
        value:
          "Every government, private and deemed PG college in {state} with a published fee — {colleges} of them — quota by quota, the cheapest and dearest branch on each. {official} carry their 2026-27 notice.",
        long: true,
      },
      cta: { label: "Hero button — {state}", value: "Check your PG chances in {state}" },
      source: {
        label: "Source line",
        value:
          "Fees marked 2026-27 are as printed in the college's or the counselling authority's 2026-27 notice; the rest are as listed for the counselling (*). Tuition only where the notice prints it; hostel, deposit and bond are extra. Confirm the fee for your seat before you pay.",
        long: true,
      },
    }),
  },
  "page.pg_fees_state.body": {
    group: "Page: NEET PG fees, one state — body",
    fields: {
      govt_title: { label: "Government table heading — {state}", value: "Government medical colleges in {state}" },
      private_title: { label: "Private table heading — {state}", value: "Private medical colleges in {state}" },
      deemed_title: { label: "Deemed table heading — {state}", value: "Deemed universities in {state}" },
      table_intro: {
        label: "Table line",
        value:
          "A row per college and quota: the fee a year on its cheapest branch and on its dearest, with both branches named. Quotas whose fee is the same on every branch share a row.",
        long: true,
      },
      city_title: { label: "Cities heading — {state}", value: "PG colleges in {state} by city" },
      faq_title: { label: "FAQ heading — {state}", value: "PG fees in {state}: common questions" },
      faq1_q: { label: "Question 1 — {state}", value: "What is the MD/MS fee in government medical colleges in {state}?" },
      faq1_a: {
        label: "Answer 1 — {state}, {govt_median}, {govt_colleges}",
        value:
          "On the state quota, the middle fee at {state}'s {govt_colleges} government colleges is {govt_median} a year. The table lists every college's own figure, branch by branch where it differs.",
        long: true,
      },
      faq2_q: { label: "Question 2 — {state}", value: "What is the MD/MS fee in private medical colleges in {state}?" },
      faq2_a: {
        label: "Answer 2 — {state}, {private_colleges}, {private_state_median}, {private_mgmt_median}",
        value:
          "Across {private_colleges} private colleges in {state}: a state-quota seat costs a middle {private_state_median} a year and a management seat {private_mgmt_median}. Each college's quotas are listed separately.",
        long: true,
      },
      faq3_q: { label: "Question 3 — {state}", value: "What are the deemed university PG fees in {state}?" },
      faq3_a: {
        label: "Answer 3 — {state}, {deemed_colleges}, {deemed_median}",
        value: "The middle paid-seat fee at {state}'s {deemed_colleges} deemed universities is {deemed_median} a year; MCC allots these seats.",
        long: true,
      },
      faq4_q: { label: "Question 4 — {state}", value: "Which private college in {state} has the lowest MD/MS management fee?" },
      faq4_a: {
        label: "Answer 4 — {cheapest_mgmt}, {dearest_mgmt}",
        value: "The lowest management fee listed is {cheapest_mgmt}; the highest, {dearest_mgmt}.",
        long: true,
      },
      faq5_q: { label: "Question 5 — {state}", value: "What is the NRI quota PG fee in {state}?" },
      faq5_a: {
        label: "Answer 5 — {state}, {nri_median}",
        value: "The middle NRI-quota fee in {state} is {nri_median} a year, one figure per college. The tables show each college's own.",
        long: true,
      },
      faq6_q: { label: "Question 6 — {state}", value: "Are these {state}'s 2026-27 PG fees?" },
      faq6_a: {
        label: "Answer 6 — {state}, {official}, {colleges}",
        value:
          "{official} of the {colleges} colleges here have their fee from their own or the counselling authority's 2026-27 notice, printed exactly and marked 2026-27. The rest are as listed for the counselling, shown as a bracket marked *. Confirm the fee for your seat before you pay.",
        long: true,
      },
      lead_title: { label: "Enquiry form heading — {state}", value: "Which {state} seat fits your budget?" },
      lead_body: {
        label: "Enquiry form line",
        value: "Tell us your rank and what you can pay a year. A counsellor will shortlist the seats that fit, with the bond and stipend that come with each.",
        long: true,
      },
    },
  },
  "page.ug_fees": {
    group: "Page: MBBS fees in India (hub)",
    fields: {
      eyebrow: { label: "Eyebrow — {session}", value: "MBBS fees · {session}" },
      title: { label: "Title", value: "MBBS fees in India," },
      accent: { label: "Accent words after the title", value: "state by state" },
      answer: {
        label: "Lines under the title, one sentence a line; a line whose figure is missing is left out — {govt_fee}, {merit_fee}, {mgmt_fee}, {nri_fee}, {deemed_fee}, {official}, {colleges}",
        long: true,
        value:
          "The middle MBBS fee at a government college is {govt_fee}.\n" +
          "At a private college it is {merit_fee} on a merit seat and {mgmt_fee} on a management seat.\n" +
          "At a deemed university it is {deemed_fee}.\n" +
          "These are official {session} figures from {official} of India's {colleges} MBBS colleges.",
      },
      cta: { label: "Hero button", value: "See the colleges your rank reaches" },
      source: {
        label: "Source line",
        long: true,
        value: "Fees are the {session} figures in each state's fee order, prospectus or board notice, or in the college's own notice. Hostel, mess, deposit and other charges are extra unless a note says otherwise. College list and seats: National Medical Commission.",
      },
      states_title: { label: "States — heading", value: "MBBS fees in each state" },
      states_intro: { label: "States — line", long: true, value: "The middle fee a year for each kind of seat, one figure a college. The small number is how many of the state's colleges it covers. Open a state for every college." },
      kinds_title: { label: "Kinds of seat — heading", value: "MBBS fees by kind of seat" },
      kinds: {
        label: "Kinds of seat — one 'page | heading | line' per line. Pages: government-colleges, low-fee-private-colleges, management-quota, nri-quota, deemed",
        long: true,
        value:
          "government-colleges | Government medical colleges | From a few thousand rupees to over a lakh a year. Each state sets its own.\n" +
          "low-fee-private-colleges | Private colleges with the lowest fees | The least costly private seats in India, college by college.\n" +
          "management-quota | Management quota | The middle fee is {mgmt_fee} at private colleges. See the lowest and highest in each state.\n" +
          "nri-quota | NRI quota | The middle fee is {nri_fee}. Several states print it in US dollars, for the year or the whole course.\n" +
          "deemed | Deemed universities | The middle fee is {deemed_fee} for a paid seat, which MCC fills on an All India Rank.",
      },
      low_title: { label: "Lowest fees — heading", value: "Ten private MBBS colleges with the lowest fees" },
      low_intro: { label: "Lowest fees — line", long: true, value: "By the fee of a management seat, or the college's one fee where every seat costs the same. A state-quota seat can cost less, and goes to that state's own students in most states." },
      low_link: { label: "Lowest fees — the link", value: "All low-fee private colleges" },
      cue_hub: { label: "Links from other pages — to this page — {session}", value: "MBBS fees in India {session}, state by state" },
      cue_state: { label: "Links from other pages — to a state — {state}, {session}", value: "MBBS fees in {state} {session}: private and government colleges" },
      cue_management: { label: "Links from other pages — management quota — {session}", value: "Management quota MBBS fees {session}, college by college" },
      cue_nri: { label: "Links from other pages — NRI quota — {session}", value: "NRI quota MBBS fees {session}, college by college" },
      extra_title: { label: "Course cost — heading", value: "What the whole MBBS course costs" },
      extra: {
        label: "Course cost — one paragraph a line; a line whose figure is missing is left out — {total_govt}, {total_merit}, {total_mgmt}, {total_deemed}",
        long: true,
        value:
          "MBBS is 4½ years of study and then a one-year internship. At this year's middle fee, 4½ years of tuition come to about {total_govt} at a government college, {total_merit} on a private college's merit seat, {total_mgmt} on a management seat and {total_deemed} at a deemed university.\n" +
          "That is arithmetic on one year's fee. Many colleges raise the fee every year, and some bill five yearly instalments. Ask for the full schedule before you pay, along with hostel, mess, university fees and the deposit.",
      },
      faq_title: { label: "FAQ — heading", value: "MBBS fees: common questions" },
      faq: {
        label: "FAQ — one 'Question | Answer' per line; a line whose figure is missing is left out — {session}, {official}, {colleges}, {govt_fee}, {merit_fee}, {mgmt_fee}, {nri_fee}, {deemed_fee}, {total_*}, {low_open}, {cheap_states}, {cheap_govt}, {dear_mgmt}",
        long: true,
        value:
          "What is the fee for MBBS in India? | It depends on the seat. The middle {session} fee is {govt_fee} at a government college, {merit_fee} on a private college's merit seat, {mgmt_fee} on a management seat and {deemed_fee} at a deemed university. Hostel and other charges are extra.\n" +
          "What is the MBBS fee in a government medical college? | The middle fee is {govt_fee}. Each state fixes its own, and among the lowest is {cheap_govt}. The page on government colleges lists every state.\n" +
          "What is the MBBS fee in a private medical college? | The middle fee is {merit_fee} on a seat filled on the state's merit list, {mgmt_fee} on a management seat and {nri_fee} on an NRI seat.\n" +
          "Which private medical college has the lowest MBBS fee in India? | Among the official figures we hold, {low_open} for a seat outside the state quota. A state-quota seat can cost less, down to {low_quota}. The page on low-fee private colleges lists the next ones.\n" +
          "Which state has the lowest private MBBS fees? | By the middle fee of a seat outside the state quota, {cheap_states}. A state-quota seat in a private college can be cheaper still, but most states keep it for their own students.\n" +
          "What is the total MBBS fee for the whole course? | At this year's middle fee, 4½ years of tuition come to about {total_govt} at a government college, {total_mgmt} on a private management seat and {total_deemed} at a deemed university, before hostel and any yearly rise.\n" +
          "Do MBBS colleges charge a fee in the internship year? | The internship is a year of hospital work after the final exam. Fee sheets differ on how many yearly instalments they bill, so ask the college for its full fee schedule in writing before you join.\n" +
          "MBBS ki fees kitni hai? | Government college mein beech ki fees {govt_fee_hi} hai. Private college ki management seat {mgmt_fee_hi} aur deemed university {deemed_fee_hi}. Hostel aur baaki kharche alag hain. Apne state ka page kholiye, har college ki fees wahan hai.\n" +
          "Sarkari medical college ki MBBS fees kitni hoti hai? | Har state ki alag hai, aur beech ki fees {govt_fee_hi} hai. Kuch states mein ye kuch hazaar rupaye hi hai.",
      },
    },
  },
  "page.ug_fees_state": {
    group: "Page: MBBS fees in one state",
    fields: {
      eyebrow: { label: "Eyebrow — {state}, {session}", value: "MBBS fees · {session}" },
      title: { label: "Title — {state}", value: "MBBS fees in {state}," },
      accent: { label: "Accent words after the title", value: "college by college" },
      answer: {
        label: "Lines under the title, one sentence a line; a line whose figure is missing is left out — {state}, {govt_fee}, {one_lo}, {one_hi}, {merit_fee}, {private_fee}, {mgmt_fee}, {merit_only}, {deemed_fee}, {official_of}, {waiting}, {colleges}, {session}",
        long: true,
        value:
          "A government MBBS seat in {state} costs {govt_fee}.\n" +
          "Private colleges charge one fee on every seat, from {one_lo} to {one_hi} a year.\n" +
          "Private colleges charge {merit_fee} on a state-quota seat and {mgmt_fee} on a management seat (middle figures).\n" +
          "The middle fee of a state-quota seat at a private college is {merit_only}.\n" +
          "Below are the official {session} fees of {official_of} MBBS colleges.\n" +
          "For the other {waiting}, the page gives last year's listed bracket.",
      },
      cta: { label: "Hero button — {state}", value: "See the colleges your rank reaches" },
      source: {
        label: "Source line — {state}",
        long: true,
        value: "Fees are printed as the state's {session} order or the college's own notice gives them. Hostel, mess, deposit and other charges are extra unless a note says otherwise. College list and seats: National Medical Commission. Confirm the fee for your seat before you pay.",
      },
      govt_title: { label: "Government — heading — {state}", value: "Government medical college fees in {state}" },
      private_title: { label: "Private — heading — {state}", value: "Private medical college fees in {state}" },
      deemed_title: { label: "Deemed — heading — {state}", value: "Deemed university MBBS fees in {state}" },
      govt_intro: { label: "Government — line", long: true, value: "Lowest fee first." },
      private_intro: { label: "Private — line", long: true, value: "Lowest fee first. Each column is a different kind of seat in the same college." },
      private_intro_one: { label: "Private — line where a college charges one fee", long: true, value: "Lowest fee first. The state fixes one fee a college, the same on every seat below." },
      deemed_intro: { label: "Deemed — line", long: true, value: "Lowest fee first. MCC fills the paid seats on an All India Rank, so a student of any state can apply." },
      waiting_title: { label: "No official fee yet — heading — {state}", value: "Colleges in {state} without a published {session} fee" },
      waiting_intro: {
        label: "No official fee yet — line — {session}",
        long: true,
        value: "We have not found an official {session} fee for these. The bracket is last year's, as listed for the counselling, with every kind of seat together (*). Ask the college for this year's fee.",
      },
      waiting_govt: { label: "No official fee yet — a note where the state's government fee is known — {state}, {govt_fee}, {govt_n}", long: true, value: "The {govt_n} government colleges in the table above charge {govt_fee}." },
      cities_title: { label: "Cities — heading — {state}", value: "MBBS fees in {state} by city" },
      extra_title: { label: "Course cost — heading — {state}", value: "What the whole course costs in {state}" },
      extra: {
        label: "Course cost — one paragraph a line; a line whose figure is missing is left out — {total_govt}, {total_one}, {total_merit}, {total_mgmt}, {total_deemed}",
        long: true,
        value:
          "Government college: about {total_govt} for 4½ years of study at this year's fee.\n" +
          "Private college: about {total_one} for 4½ years at the middle fee.\n" +
          "Private college, state-quota seat: about {total_merit} for 4½ years at the middle fee.\n" +
          "Private college, management seat: about {total_mgmt} for 4½ years at the middle fee.\n" +
          "Deemed university, paid seat: about {total_deemed} for 4½ years at the middle fee.",
      },
      extra_note: {
        label: "Course cost — the line under it",
        long: true,
        value: "This is arithmetic on one year's fee. Many colleges raise the fee each year and some bill five yearly instalments, so ask for the full schedule. Hostel, mess, university fees and the deposit come on top.",
      },
      sources_title: { label: "Sources — heading", value: "Where these fees come from" },
      faq_title: { label: "FAQ — heading — {state}", value: "MBBS fees in {state}: common questions" },
      faq: {
        label: "FAQ — one 'Question | Answer' per line; a line whose figure is missing is left out — {state}, {session}, {govt_fee}, {govt_of}, {one_fee}, {one_lo}, {one_hi}, {private}, {merit_fee}, {merit_low}, {private_fee}, {mgmt_fee}, {mgmt_low}, {mgmt_high}, {nri_fee}, {nri_low}, {deemed_fee}, {deemed_low}, {total_*}, {colleges}, {official}, and each *_hi",
        long: true,
        value:
          "What is the MBBS fee in a government medical college in {state}? | {govt_fee} for {session}, from the official figures of {govt_of} government colleges. Hostel, mess and deposit are extra.\n" +
          "How much does MBBS cost in a private college in {state}? | Between {one_lo} and {one_hi} a year for {session}, with a middle fee of {one_fee}. Hostel and other charges are extra.\n" +
          "How much does MBBS cost in a private college in {state}? | On a state-quota seat the middle {session} fee is {merit_fee}, and on a management seat {mgmt_fee}. The two seats can be in the same college.\n" +
          "How much does MBBS cost in a private college in {state}? | On a state-quota seat the middle {session} fee is {merit_only}. Hostel and other charges are extra.\n" +
          "What is the private quota MBBS fee in {state}? | The middle fee is {private_fee}. These are merit seats in private colleges that the state's counselling also fills, dearer than a government-quota seat and cheaper than a management one.\n" +
          "Which private medical college in {state} has the lowest MBBS fee? | {one_low}, among the official {session} figures.\n" +
          "Which private medical college in {state} has the lowest MBBS fee? | On a state-quota seat, {merit_low}. On a management seat, {mgmt_low}.\n" +
          "Which private medical college in {state} has the lowest MBBS fee? | On a state-quota seat, {merit_low}. A management seat costs the same everywhere, {mgmt_flat}.\n" +
          "Which private medical college in {state} has the lowest MBBS fee? | {only_low}, on a state-quota seat.\n" +
          "What is the management quota MBBS fee in {state}? | From {mgmt_low} to {mgmt_high}. The middle is {mgmt_fee}.\n" +
          "What is the management quota MBBS fee in {state}? | {mgmt_flat}, the same at every private college with an official {session} figure.\n" +
          "What is the NRI quota MBBS fee in {state}? | The middle figure is {nri_fee}, and the lowest is {nri_low}. NRI seats need an NRI sponsor's documents.\n" +
          "What is the MBBS fee at deemed universities in {state}? | The middle fee of a paid seat is {deemed_fee}, and the lowest is {deemed_low}. MCC fills these seats.\n" +
          "{state_hi} mein MBBS ki fees kitni hai? | Government college mein {govt_fee_hi}. Private college mein {one_lo} se {one_hi} saal ki, college ke hisab se. Hostel ka kharcha alag hai.\n" +
          "{state_hi} mein MBBS ki fees kitni hai? | Government college mein {govt_fee_hi}. Private college ki state quota seat {merit_fee_hi} aur management seat {mgmt_fee_hi} (beech ki fees). Hostel ka kharcha alag hai.\n" +
          "{state_hi} mein MBBS ki fees kitni hai? | Government college mein {govt_fee_hi}. Private college ki state quota seat {merit_only_hi} (beech ki fees). Hostel ka kharcha alag hai.\n" +
          "{state_hi} ka sabse sasta private medical college kaunsa hai? | Official {session} fees ke hisab se: {one_low_hi}.\n" +
          "{state_hi} ka sabse sasta private medical college kaunsa hai? | State quota seat par: {merit_low_hi}. Management seat par: {mgmt_low_hi}.\n" +
          "{state_hi} ka sabse sasta private medical college kaunsa hai? | State quota seat par: {only_low_hi}.",
      },
      others_title: { label: "Other states — heading", value: "MBBS fees in other states" },
    },
  },
  "page.ug_fees_kind": {
    group: "Pages: MBBS fees by kind of seat",
    fields: {
      eyebrow: { label: "Eyebrow — {session}", value: "MBBS fees · {session}" },
      cta: { label: "Hero button", value: "See the colleges your rank reaches" },
      source: {
        label: "Source line",
        long: true,
        value: "Official {session} figures from the states' fee orders and the colleges' own notices. Hostel, mess, deposit and other charges are extra unless a note says otherwise. Confirm the fee for your seat before you pay.",
      },
      govt_title: { label: "Government — title", value: "Government medical college fees," },
      govt_accent: { label: "Government — accent", value: "MBBS, state by state" },
      govt_answer: {
        label: "Government — lines under the title — {govt_fee}, {cheap_govt}, {dear_govt}, {govt_n}, {govt_states}",
        long: true,
        value:
          "The middle MBBS fee at a government medical college is {govt_fee}, and each state sets its own.\n" +
          "A state's own fee runs from {cheap_govt} to {dear_govt}.\n" +
          "These are official {session} figures from {govt_n} colleges in {govt_states} states and territories.",
      },
      govt_table: { label: "Government — table heading", value: "MBBS fee at government colleges in each state" },
      govt_intro: { label: "Government — table line", long: true, value: "Every fee the state's government colleges print, with how many colleges charge it. ESIC colleges and municipal colleges have fees of their own." },
      govt_faq: {
        label: "Government — FAQ, one 'Question | Answer' per line — {govt_fee}, {cheap_govt}, {dear_govt}, {total_govt}, {govt_n}, {govt_fee_hi}",
        long: true,
        value:
          "What is the MBBS fee in government medical colleges in India? | The middle fee is {govt_fee} for {session}. Each state sets its own, from {cheap_govt} to {dear_govt}. A few municipal and society-run colleges charge more.\n" +
          "Which state has the lowest government MBBS fee? | {cheap_govt}, among the official {session} figures we hold.\n" +
          "What is the total fee for MBBS in a government college? | About {total_govt} for 4½ years of study at this year's middle fee. Hostel, mess, books and any yearly rise come on top.\n" +
          "Do All India Quota students pay the same fee? | Usually. Most notices print one fee for the college and no separate All India Quota figure. Where a college prints two, its state's page shows both.\n" +
          "Is there a bond after MBBS from a government college? | Many states ask for a period of service after MBBS, or a payment instead. It is written in the admission papers of that state, so read them before you join.\n" +
          "Sarkari college mein MBBS ki fees kitni hai? | Beech ki fees {govt_fee_hi} hai, aur har state ki alag hai. Upar ki table mein apna state dekhiye.",
      },
      low_title: { label: "Low fee — title", value: "Private MBBS colleges with low fees" },
      low_accent: { label: "Low fee — accent", value: "in India" },
      low_answer: {
        label: "Low fee — lines under the title — {low_open}, {low_quota}, {under15}, {mgmt_fee}",
        long: true,
        value:
          "Outside the state quotas, the lowest private MBBS fee in India is {low_open}.\n" +
          "A state-quota seat at a private college can cost less, down to {low_quota}.\n" +
          "{under15} private colleges charge under ₹15 lakh a year on a management seat, or on every seat where the college has one fee.\n" +
          "All figures are official and for {session}.",
      },
      low_table: { label: "Low fee — table heading — {shown}", value: "The {shown} lowest private and deemed MBBS fees" },
      low_intro: { label: "Low fee — table line", long: true, value: "In order of the management-seat fee, or the college's one fee where every seat costs the same. The state-quota column is the fee for seats the state's own counselling fills." },
      low_states: { label: "Low fee — by state heading", value: "The lowest private fee in each state" },
      low_states_intro: { label: "Low fee — by state line", long: true, value: "The first figure is a state-quota or merit seat, the second a management seat. Most states keep state-quota seats for their own students." },
      low_faq: {
        label: "Low fee — FAQ — {low_open}, {low_second}, {under15}, {mgmt_fee}, {cheap_states}, {low_open_hi}",
        long: true,
        value:
          "Which private medical college has the lowest fees for MBBS in India? | Outside the state quotas, {low_open}. After it come {low_second}. A state-quota seat can cost less still, down to {low_quota}.\n" +
          "Can I do MBBS in a private college under ₹15 lakh a year? | Yes. {under15} private colleges in the official {session} figures charge under ₹15 lakh a year on a management seat or on every seat. State-quota seats at private colleges often cost less.\n" +
          "Which state has low MBBS fees in private colleges? | By the middle fee of a seat outside the state quota, {cheap_states}.\n" +
          "Why is a state-quota seat cheaper than a management seat? | The state fixes the fee of the seats it fills on merit. The college charges more on its management seats, usually within a limit set by the state or its fee committee.\n" +
          "Does a low-fee college cost more in other ways? | It can. Compare hostel, mess, development fee, deposit and the yearly rise as well as tuition, and ask for all of them in writing.\n" +
          "Sabse kam fees wala private MBBS college kaunsa hai? | State quota ke bahar: {low_open_hi}. State quota ki seat {low_quota_hi} tak bhi hai. Poori list upar ki table mein hai.",
      },
      mgmt_title: { label: "Management — title", value: "Management quota MBBS fees," },
      mgmt_accent: { label: "Management — accent", value: "state and college wise" },
      mgmt_answer: {
        label: "Management — lines under the title — {mgmt_fee}, {mgmt_low}, {mgmt_high}, {mgmt_n}, {deemed_fee}",
        long: true,
        value:
          "The middle fee of a management-quota MBBS seat at a private college is {mgmt_fee}.\n" +
          "The lowest is {mgmt_low}, and the highest {mgmt_high}.\n" +
          "A deemed university's paid seat costs {deemed_fee}. All figures are official and for {session}.",
      },
      mgmt_states: { label: "Management — by state heading", value: "Management quota MBBS fees in each state" },
      mgmt_states_intro: { label: "Management — by state line", long: true, value: "Private colleges only, one figure a college. States that charge one fee on every seat, such as Uttar Pradesh and Bihar, have no separate management fee; their state pages list it." },
      mgmt_table: { label: "Management — table heading — {shown}", value: "The {shown} lowest management quota fees" },
      mgmt_intro: { label: "Management — table line", long: true, value: "Lowest first, with the state-quota and NRI fee of the same college beside it. The rest are on their state's page." },
      mgmt_faq: {
        label: "Management — FAQ — {mgmt_fee}, {mgmt_low}, {mgmt_high}, {cheap_mgmt}, {deemed_fee}, {total_mgmt}, {mgmt_fee_hi}",
        long: true,
        value:
          "What is the management quota fee for MBBS in India? | The middle fee at private colleges is {mgmt_fee} for {session}. It runs from {mgmt_low} to {mgmt_high}.\n" +
          "Which state has the lowest management quota MBBS fees? | By the middle fee, {cheap_mgmt}.\n" +
          "Do I need NEET for a management quota MBBS seat? | Yes. You must qualify in NEET UG and register for the counselling that fills the seat: the state's own for private colleges, MCC's for deemed universities.\n" +
          "Is management quota different from NRI quota? | Yes. A management seat is open to Indian candidates by the counselling's rules. An NRI seat needs an NRI candidate or sponsor with documents, and usually costs more.\n" +
          "What does MBBS cost in total on a management seat? | About {total_mgmt} for 4½ years of study at this year's middle fee, before hostel and any yearly rise.\n" +
          "Management quota se MBBS ki fees kitni hai? | Private college mein beech ki fees {mgmt_fee_hi} hai. Har state aur college ki alag hai, upar ki table dekhiye. NEET UG qualify karna aur counselling mein register karna zaroori hai.",
      },
      nri_title: { label: "NRI — title", value: "NRI quota MBBS fees," },
      nri_accent: { label: "NRI — accent", value: "state and college wise" },
      nri_answer: {
        label: "NRI — lines under the title — {nri_fee}, {nri_low}, {nri_deemed}, {nri_n}",
        long: true,
        value:
          "The middle fee of an NRI-quota MBBS seat is {nri_fee} at a private college and {nri_deemed} at a deemed university.\n" +
          "The lowest is {nri_low}.\n" +
          "Punjab, most Haryana colleges and some elsewhere print one US-dollar figure for the whole course. All figures are official and for {session}.",
      },
      nri_states: { label: "NRI — by state heading", value: "NRI quota MBBS fees in each state" },
      nri_states_intro: { label: "NRI — by state line", long: true, value: "Private colleges only, one figure a college, in the period the state prints. Dollar fees are shown in rupees at ₹95.98 a dollar." },
      nri_table: { label: "NRI — table heading — {shown}", value: "The {shown} lowest NRI quota fees" },
      nri_intro: { label: "NRI — table line", long: true, value: "Lowest yearly fee first, with the management fee of the same college beside it. The rest are on their state's page." },
      nri_faq: {
        label: "NRI — FAQ — {nri_fee}, {nri_deemed}, {nri_low}, {total_nri}, {nri_fee_hi}",
        long: true,
        value:
          "What is the NRI quota fee for MBBS in India? | The middle fee is {nri_fee} at private colleges and {nri_deemed} at deemed universities, for {session}.\n" +
          "Which medical college has the lowest NRI quota MBBS fee? | {nri_low}, among the official yearly figures.\n" +
          "Is the NRI fee charged in dollars? | Many colleges print it in US dollars and accept the rupee value on the day you pay. Punjab and most Haryana colleges print one dollar figure for the whole course.\n" +
          "Who can take an NRI quota MBBS seat? | An NRI, OCI or PIO candidate, or an Indian student with an eligible NRI sponsor. The counselling authority's rules decide which relatives count, and NEET UG must be qualified.\n" +
          "NRI quota se MBBS ki fees kitni hai? | Private college mein beech ki fees {nri_fee_hi} aur deemed university mein {nri_deemed_hi} hai. Kuch states poore course ki fees dollar mein likhte hain.",
      },
      more_title: { label: "Link list — heading", value: "MBBS fees by state" },
    },
  },
  "page.ug_deemed_fees": {
    group: "Page: deemed universities for MBBS",
    fields: {
      eyebrow: { label: "Eyebrow — {session}", value: "MBBS · deemed universities · {session}" },
      title: { label: "Title", value: "Deemed university MBBS fees," },
      accent: { label: "Accent words after the title", value: "college by college" },
      cta: { label: "Hero button", value: "See the colleges your rank reaches" },
      source: {
        label: "Source line — {session}",
        long: true,
        value: "Fees are the {session} figures in each university's own fee notice, or in the state's order where the state fixes them. Hostel, mess, deposit and other charges are extra unless a note says otherwise. College list and seats: National Medical Commission. Confirm the fee for your seat before you pay.",
      },
      table_title: { label: "Table — heading — {session}", value: "MBBS fees at deemed universities in {session}" },
      table_intro: { label: "Table — line", long: true, value: "Lowest paid-seat fee first. The paid seat is the general one MCC fills; the NRI seat has its own fee." },
      states_title: { label: "By state — heading", value: "Deemed university MBBS fees by state" },
      how_title: { label: "How admission works — heading", value: "How admission to a deemed university works" },
      how: {
        label: "How admission works — one step a line",
        long: true,
        value:
          "Qualify in NEET UG. Every MBBS seat at a deemed university needs it.\n" +
          "Register on MCC's website for the deemed universities, which is a separate choice from the All India Quota and has its own security deposit.\n" +
          "Fill your choices college by college. The paid seats go by All India Rank, whatever state you come from.\n" +
          "If you are allotted a seat, report to the college with your documents and the first year's fee, usually by demand draft or online.\n" +
          "NRI and minority seats need their own certificates before the choices close. Check MCC's notice for the dates.",
      },
      waiting_title: { label: "Without a fee — heading — {session}", value: "Deemed colleges without a {session} fee yet" },
      cards_title: { label: "College cards — heading", value: "Browse the deemed colleges with photos" },
      answer: {
        label: "Lines under the title — {deemed_fee}, {deemed_low}, {deemed_high}, {deemed_n}, {deemed}, {nri_deemed}",
        long: true,
        value:
          "The middle MBBS fee at a deemed university is {deemed_fee} for a paid seat.\n" +
          "It runs from {deemed_low} to {deemed_high}.\n" +
          "An NRI seat is {nri_deemed}.\n" +
          "These are the {session} figures of {deemed_n} of the {deemed} deemed medical colleges on NMC's register, from their own notices.",
      },
      waiting: { label: "Without a fee — line — {session}", long: true, value: "We have not found a readable {session} fee notice for these. The bracket is last year's, as listed for the counselling, with every kind of seat together (*)." },
      faq_title: { label: "FAQ — heading", value: "Deemed university MBBS fees: common questions" },
      faq: {
        label: "FAQ — one 'Question | Answer' per line — the same words, and {total_deemed}, {deemed_fee_hi}",
        long: true,
        value:
          "What is the MBBS fee at deemed universities? | The middle fee of a paid seat is {deemed_fee} for {session}. It runs from {deemed_low} to {deemed_high}. Hostel, mess and deposit are extra.\n" +
          "Which deemed university has the lowest MBBS fee? | {deemed_low}, among the {session} notices we have read.\n" +
          "What is the total MBBS cost at a deemed university? | About {total_deemed} for 4½ years of study at the middle fee, before hostel and any yearly rise.\n" +
          "What is the NRI fee at deemed universities? | The middle fee is {nri_deemed}. Most print it in US dollars.\n" +
          "Who fills MBBS seats at deemed universities? | MCC, on the All India Rank, with no home-state rule for the paid seats. A few deemed universities also give some seats to their state's counselling at a lower fee.\n" +
          "Deemed university mein MBBS ki fees kitni hai? | Paid seat ki beech ki fees {deemed_fee_hi} hai. Hostel alag hai. Seat MCC ki counselling se All India Rank par milti hai.",
      },
    },
  },
  "page.pg_stipend.hero": {
    group: "Page: PG stipend",
    fields: hero({
      eyebrow: { label: "Hero eyebrow", value: "MD/MS · first-year stipend" },
      title: { label: "Hero title", value: "NEET PG stipend," },
      accent: { label: "Hero title, coloured part", value: "state by state" },
      subtitle: {
        label: "Hero line",
        value: "The monthly MD/MS stipend in every state: the government-college rate from each state's own order, each private college's own figure, and each state's median beside them, government against private.",
        long: true,
        was: [
          "The monthly MD/MS stipend in every state: the government-college rate from each state's own order, each private college's own figure, and the listing's medians beside them, government against private.",
          "The monthly first-year stipend MD/MS residents are paid, as each college publishes it — government against private, in every state."],
      },
      // The line under the title answers the page's top query outright ("highest pg stipend in india"), for Google's
      // snippet and AI answers (2026-11-10). Used when every figure is there; the line above otherwise.
      answer: {
        label: "Quick answer under the title — {top_state}, {top_median}, {govt_top_state}, {govt_top_median}, {low_state}, {low_median}",
        value:
          "{top_state} pays the highest median first-year MD/MS stipend, {top_median} a month; in government colleges {govt_top_state} leads at {govt_top_median}. The lowest is {low_state}, {low_median}. Each state's official rate from its own order is in the table below.",
        long: true,
        was: [
          "{top_state} pays the highest median first-year MD/MS stipend, {top_median} a month, as listed for the counselling; in government colleges {govt_top_state} leads at {govt_top_median}. The lowest is {low_state}, {low_median}. Each state's official rate from its own order is in the table below.",
          "{top_state} pays the highest median first-year MD/MS stipend, {top_median} a month; in government colleges {govt_top_state} leads at {govt_top_median}. The lowest is {low_state}, {low_median}. Every state is below, government against private, from each college's own published figure.",
        ],
      },
      cta: { label: "Hero button", value: "Check your PG chances" },
      source: {
        label: "Source line",
        value: "First year, per month. Each college counts once: its own document, else its state's order for government colleges, else the figure listed for the counselling. States with fewer than three colleges are left out.",
        long: true,
        was: [
          "The medians are as listed for the counselling (first year, per month), not an official notice; the official figures are each state's own order, above. States with fewer than three colleges listed are left out.",
          "From each college's own published stipend, first year, per month. States with fewer than three such colleges are left out."],
      },
      visual_title: { label: "Chart title", value: "Highest-paying states" },
    }),
  },
  "page.pg_stipend_state.hero": {
    group: "Page: PG stipend, one state",
    fields: hero({
      eyebrow: { label: "Hero eyebrow — {state}", value: "MD/MS stipend · {state}" },
      title: { label: "Hero title — {state}", value: "{state} PG stipend," },
      accent: { label: "Hero title, coloured part", value: "college by college" },
      subtitle: {
        label: "Hero line — {state}, {colleges}, {median}",
        value:
          "The middle first-year MD/MS stipend in {state} is {median} a month, across {colleges} MD/MS colleges. Here is every college's figure for years one, two and three, government against private.",
        long: true,
        was: [
          "The middle first-year MD/MS stipend in {state} is {median} a month, across {colleges} colleges and DNB hospitals that publish one. Here is every college's own figure for years one, two and three, government against private.",
          "The middle first-year MD/MS stipend in {state} is {median} a month, across {colleges} PG colleges that publish one. Here is every college's own figure for years one, two and three, government against private.",
        ],
      },
      answer: {
        label: "Quick answer under the title — {state}, {govt_median}, {private_median}, {top_college_short}, {top_stipend}",
        value:
          "Government colleges in {state} pay a median {govt_median} a month in the first MD/MS year; private and deemed colleges {private_median}. The highest is {top_college_short}, {top_stipend}. Every college's figure for years one to three is below, with where it comes from.",
        long: true,
        was: [
          "Government colleges in {state} pay a median {govt_median} a month in the first MD/MS year; private and deemed colleges {private_median}. The highest is {top_college_short}, {top_stipend}. Every college's own figure for years one to three is below.",
        ],
      },
      cta: { label: "Hero button — {state}", value: "Check your PG chances in {state}" },
      source: {
        label: "Source line (a state not read yet)",
        value:
          "Per month. Each figure is marked: the college's own document, or as listed for the counselling where none is read. Confirm the stipend and the bond with the college before you sign.",
        long: true,
        was: [
          "As listed for the counselling, per month, the latest year listed: not an official notice. Confirm the stipend and the bond with the state's notice or the college before you sign.",
          "From each college's own published stipend, per month, the latest year it published one. The bond terms further down are as listed for the counselling; confirm them in the state's notice before you sign.",
          "From each college's own published stipend, per month, the latest year it published one. The bond terms further down are compiled by a third-party data service; confirm them in the state's notice before you sign.",
        ],
      },
      visual_title: { label: "Chart title — {state}", value: "Highest-paying colleges in {state}" },
      visual_caption: { label: "Chart caption", value: "First-year stipend a month" },
    }),
  },
  "page.pg_stipend_official": {
    group: "Page: PG stipend — official figures (2026-27)",
    fields: {
      section_eyebrow: { label: "Section eyebrow", value: "Official · 2026-27" },
      section_title: { label: "Section heading — {state}", value: "The official PG stipend in {state}" },
      section_intro: {
        label: "Section line — {state}",
        value:
          "The government-college rate as {state}'s own order gives it, then each private and deemed college's own figure from its own document. A college whose own document is not read shows its figure as listed for the counselling.",
        was: [
          "The government-college rate as {state}'s own order gives it, then each private and deemed college's own figure from its own document. A college whose current document has not been read says so.",
          "The government-college rate as {state}'s own order gives it, then each private and deemed college's own figure from its own document. Colleges whose figure is not confirmed yet are named under the table.",
        ],
        long: true,
      },
      govt_title: { label: "Government card heading — {state}", value: "Government colleges in {state}" },
      private_title: { label: "Private colleges heading", value: "Private and deemed colleges: their own figure" },
      ask: {
        label: "Under the college table, when a row shows a figure as listed for the counselling",
        value:
          "A row marked “as listed for the counselling” shows the college's stipend as listed for the 2026 counselling, not its own document. Our counsellors confirm what each college pays with the college before you lock a seat.",
        was: [
          "Not read yet: ask the college",
          "{n} more colleges: their 2026-27 stipend is not confirmed in an official document yet. NMC requires it at par with the state's government colleges, and our counsellors confirm what each one pays before you put it on your list.",
        ],
        long: true,
      },
      nmc_title: { label: "NMC rules heading", value: "NMC's rule: at par with the state's government colleges" },
      source: {
        label: "Source line on a state page — {state}, {as_of}",
        value:
          "From {state}'s own order (or a government college's own official document, where it says so) and each college's own document, read on {as_of}. The table further down is as listed for the counselling, not an official notice.",
        long: true,
      },
      visual_title: { label: "Chart heading — {state}", value: "Private colleges' own year-1 figure, {state}" },
      visual_caption: { label: "Chart caption", value: "From each college's own document" },
      listed_title: { label: "Heading over the listing's table — {state}", value: "Every MD/MS college in {state}, year by year", was: ["Every PG college in {state}, as listed for the counselling"] },
      listed_intro: {
        label: "Line over the listing's table",
        value: "Each college has one figure, and the line under its name says where it comes from: its own document, the state's order for government colleges, or the counselling listing where neither is read. A dash means no figure for that year.",
        long: true,
        was: ["As listed for the counselling, not an official notice: the official figures are above. A dash means no figure for that year."],
      },
      hub_title: { label: "Hub: official table heading", value: "Official PG stipend, state by state (2026-27)" },
      hub_intro: {
        label: "Hub: official table line",
        value:
          "The government-college rate from each state's own order — basic pay where the order gives only that, a formula where it sets one — and how many private and deemed colleges publish their own figure. Open a state for every college.",
        long: true,
      },
      hub_source: {
        label: "Hub: source line — {as_of}",
        value:
          "The official table is from each state's own order and each college's own document, read on {as_of}. The medians further down are as listed for the counselling, not an official notice.",
        long: true,
      },
      sourced_note: {
        label: "The one line at the end of the stipend pages — {as_of}",
        value:
          "Sourced from official updates: each state's own stipend orders, NMC's regulations and notices, and each college's own disclosure, read on {as_of}. Ask the college for its current figure in writing before you lock the seat.",
        long: true,
      },
    },
  },
  "page.pg_stipend_state.body": {
    group: "Page: PG stipend, one state — body",
    fields: {
      // "Jaipur neet pg colleges stipend" (Google, 2026-11-11): the same colleges, grouped by the city they are in.
      city_title: { label: "By-city section heading — {state}", value: "PG stipend by city in {state}" },
      city_intro: {
        label: "By-city section line — {state}",
        value: "First-year stipend a month at each college, grouped by city — for every city in {state} with two or more colleges that publish one.",
        long: true,
      },
      city_card: { label: "One city's heading — {city}", value: "PG stipend in {city} colleges" },
      table_title: { label: "Table heading — {state}", value: "Every PG college in {state} with a published stipend" },
      table_intro: {
        label: "Table line",
        value: "Monthly stipend in each year of the course, highest first. A dash means the college did not publish that year's figure.",
        long: true,
      },
      bond_title: { label: "Bond box heading — {state}", value: "The bond that comes with a government seat in {state}" },
      bond_intro: {
        label: "Bond box line — {state}, {year}",
        value:
          "{state}'s own 2026-27 bond documents are not ones we hold, so no bond figure is quoted here. A government seat's bond is set in the admission papers you sign: ask the college or the counselling authority for the years and the amount in writing.",
        long: true,
        was: ["{state}'s government colleges, on their All India and state-quota MD/MS seats, as listed for the {year} counselling."],
      },
      bond_link: { label: "Bond box link", value: "Every state's bond, side by side" },
      faq1_q: { label: "Question 1 — {state}", value: "What is the PG stipend in {state}?" },
      faq1_a: {
        label: "Answer 1 — {state}, {colleges}, {median}, {min}, {max}",
        value:
          "Across {colleges} MD/MS colleges in {state}, the middle first-year stipend is {median} a month. It runs from {min} to {max}, and the table on this page lists every college.",
        long: true,
        was: [
          "Across the {colleges} colleges and DNB hospitals in {state} that publish one, the middle first-year stipend is {median} a month. It runs from {min} to {max}, and the table on this page lists every college.",
          "Across the {colleges} PG colleges in {state} that publish one, the middle first-year stipend is {median} a month. It runs from {min} to {max}, and the table on this page lists every college.",
        ],
      },
      faq2_q: { label: "Question 2 — {state}", value: "Do government and private colleges in {state} pay the same PG stipend?" },
      faq2_a: {
        label: "Answer 2 — {state}, {govt_median}, {private_median}",
        value:
          "No. The middle first-year stipend at government colleges in {state} is {govt_median} a month, against {private_median} at private and deemed colleges. The table shows each college's own figure.",
        long: true,
      },
      faq3_q: { label: "Question 3 — {state}", value: "Which college in {state} pays the highest PG stipend?" },
      faq3_a: {
        label: "Answer 3 — {top_college}, {top_stipend}",
        value: "{top_college}, at {top_stipend} a month in the first year, among the colleges that publish a stipend.",
        long: true,
      },
      faq4_q: { label: "Question 4", value: "Does the stipend rise in the second and third year?" },
      faq4_a: {
        label: "Answer 4 — {state}, {median}, {y2_median}, {y3_median}",
        value:
          "Where colleges publish all three figures, the middle stipend in {state} is {median} in year one, {y2_median} in year two and {y3_median} in year three.",
        long: true,
      },
      faq5_q: { label: "Question 5 — {state}", value: "Is there a bond with a government PG seat in {state}?" },
      faq5_a: {
        label: "Answer 5 — {bond_bonded}, {bond_colleges}, {bond_years}, {bond_penalty}",
        value:
          "{bond_bonded} of the {bond_colleges} government colleges listed for {state} have a service bond, usually {bond_years}, with a penalty of {bond_penalty} for not serving it. Bond rules change from year to year, so confirm it in the state's notice before you sign.",
        long: true,
        was: [
          "{bond_bonded} of the {bond_colleges} government colleges listed for {state} have a service bond, usually {bond_years}, with a penalty of {bond_penalty} for not serving it. This is compiled by a third-party data service, so confirm it in the state's notice.",
        ],
      },
      faq_title: { label: "FAQ heading — {state}", value: "{state} PG stipend: common questions" },
      lead_title: { label: "Enquiry box heading — {state}", value: "Weighing stipend against fee in {state}?" },
      lead_body: {
        label: "Enquiry box line",
        value: "A counsellor sets each seat's fee, stipend and bond against your rank and budget, so the shortlist is one you can afford for three years.",
        long: true,
      },
    },
  },
  "page.pg_state.hero": {
    group: "Page: PG state pages",
    fields: hero({
      eyebrow: { label: "Hero eyebrow — {state}", value: "MD/MS · {state}" },
      title: { label: "Hero title — {state}", value: "MD/MS in {state}:" },
      accent: { label: "Hero title, coloured part", value: "seats, cutoff and fees" },
      subtitle: {
        label: "Hero line — {state}, {year}",
        value: "Every PG medical college in {state} with published NEET PG closing ranks, the counselling that fills its seats, and where each quota closed in {year}.",
        long: true,
      },
      cta: { label: "Hero button", value: "Check your PG chances" },
      source: {
        label: "Source line — {year}",
        value: "From the {year} published counselling results; fees from the colleges' notices where official, otherwise as listed; stipend from each college's own document or its state's order where read, otherwise as listed.",
        long: true,
        was: ["From the {year} published counselling results; fees from the colleges' notices where official, otherwise as listed; stipend as listed for the counselling, not an official notice.", "From the {year} published counselling results, and each college's own published fee and stipend."],
      },
    }),
  },
  "page.pg_state.mcc": {
    group: "Page: PG state pages — MCC seats and stipend",
    fields: {
      title: { label: "Heading — {state}, {year}", value: "MD/MS and DNB seats in {state}, {year}" },
      intro: {
        label: "Line — {state}, {total}, {year}",
        value:
          "{total} seats in {state} are filled through MCC in {year}, course by course. These are the All India Quota, deemed-university and DNB seats. The state quota's seats are filled by {state}'s own counselling and come on top.",
        long: true,
      },
      source: { label: "Source line — {year}", value: "From the NEET PG {year} seat matrix published by the Medical Counselling Committee (MCC).", long: true },
      more: { label: "Button: more courses — {count}", value: "{count} more courses" },
      stipend_link: { label: "Link to the state's stipend page — {state}, {median}", value: "PG stipend in {state}: {median} — every college's figure", was: ["PG stipend in {state}: {median} a month in the middle — every college's figure"] },
    },
  },
  "page.pg_state.round": {
    group: "Page: PG state pages — this year's state round",
    fields: {
      eyebrow: { label: "Eyebrow — {year}, {round}", value: "NEET PG {year} · {round}" },
      title: { label: "Heading — {state}, {year}, {round}", value: "{state} NEET PG {year} {round} cutoff, state quota" },
      intro: {
        label: "Line — {state}, {counselling}, {colleges}, {round}",
        value:
          "From the allotment list of {counselling}: {colleges} colleges, open merit, All India Rank. A figure is shown only where three or more colleges filled seats, and in-service seats are left out — those candidates are ranked with a bonus.",
        long: true,
      },
      quota_title: { label: "Table heading: by quota", value: "By quota, general category" },
      category_title: { label: "Table heading: by category — {quota}", value: "By category — {quota}" },
      branch_title: { label: "Table heading: by branch — {quota}", value: "By branch, general category — {quota}" },
      source: { label: "Source line — {round_printed}", value: "Source: the board's own allotment list ({round_printed}).", long: true },
      prev_note: {
        label: "Line under the table — {prev}",
        value: "{prev}'s complete counselling, every round, is in the table below.",
        long: true,
      },
    },
  },
  "page.quota_management.mcc": {
    group: "Page: Management quota — MCC 2026 seats",
    fields: {
      title: { label: "Heading — {year}", value: "Paid (management) seats at deemed universities, {year}" },
      intro: {
        label: "Line — {total}, {colleges}, {year}",
        value:
          "{total} paid seats at {colleges} deemed universities are filled through MCC's {year} counselling, which calls them Self-Financed Merit Seats. A private college's management seats go through its state's own counselling and are not in MCC's matrix.",
        long: true,
      },
      colleges_title: { label: "College table heading", value: "Deemed universities, by paid seats" },
      branches_title: { label: "Branch table heading", value: "Branches with the most paid seats" },
      source: { label: "Source line — {year}", value: "From the NEET PG {year} seat matrix published by the Medical Counselling Committee (MCC). Seat counts, not ranks.", long: true },
      link: { label: "Link to the full seat matrix", value: "The whole seat matrix" },
    },
  },
  "page.quota_nri.mcc": {
    group: "Page: NRI quota fees — MCC 2026 seats",
    fields: {
      title: { label: "Heading — {year}", value: "NRI seats at deemed universities, {year}" },
      intro: {
        label: "Line — {total}, {colleges}, {year}",
        value:
          "{total} NRI seats at {colleges} deemed universities are filled through MCC's {year} counselling. NRI seats at private colleges go through each state's own counselling and are not in MCC's matrix.",
        long: true,
      },
      colleges_title: { label: "College table heading", value: "Deemed universities, by NRI seats" },
      branches_title: { label: "Branch table heading", value: "Branches with the most NRI seats" },
      source: { label: "Source line — {year}", value: "From the NEET PG {year} seat matrix published by the Medical Counselling Committee (MCC). Seat counts, not ranks.", long: true },
      link: { label: "Link to the full seat matrix", value: "The whole seat matrix" },
    },
  },
  "page.pg_branch.hero": {
    group: "Page: PG branch pages",
    fields: hero({
      eyebrow: { label: "Hero eyebrow — {year}", value: "PG branch · {year} counselling" },
      subtitle: {
        label: "Hero line — {branch}, {year}",
        value: "Every college that offers {branch}, quota by quota and category by category, read from the counselling authorities' published results for {year}.",
        long: true,
      },
      answer_live: {
        label: "Quick answer, while a round of the running counselling is out — {branch}, {seats}, {colleges}, {live_year}, {round}, {quota}, {open_rank}",
        value:
          "{branch} has {seats} seats a year in India at {colleges} colleges (NMC register). In NEET PG {live_year} {round}, the last {quota} seat in the open category went to AIR {open_rank}. Every college that offers it is below, quota by quota.",
        long: true,
      },
      answer: {
        label: "Quick answer — {branch}, {seats}, {colleges}, {year}",
        value:
          "{branch} has {seats} seats a year in India at {colleges} colleges (NMC register). Every college that offers it is below, quota by quota and category by category, from the {year} counselling results.",
        long: true,
      },
      cta: { label: "Hero button — {branch}", value: "Check {branch} against your rank" },
      source: {
        label: "Source line — {year}",
        value: "From the {year} published counselling results. A seat option is one college, quota and category — not a count of seats.",
        long: true,
      },
      visual_title: { label: "Chart title", value: "Where the colleges are" },
    }),
  },
  "page.neet_pg_cutoff.hero": {
    group: "Page: NEET PG cutoff",
    fields: hero({
      eyebrow: { label: "Hero eyebrow", value: "NEET PG · All India Quota" },
      title: { label: "Hero title — {year}", value: "NEET PG cutoff {year}:" },
      accent: { label: "Hero title, coloured part", value: "branch wise, by category" },
      accent_category: { label: "Hero title, coloured part, on a category's own page — {category}", value: "{category} category, branch wise" },
      subtitle: {
        label: "Hero line",
        value: "Where All India Quota MD, MS and diploma seats actually ran out, from MCC's published round results. Ranks are AIR.",
        long: true,
      },
      cta: { label: "Hero button", value: "Enter your PG rank — see every seat it reaches" },
      source: { label: "Source line — {year}", value: "From MCC's published round results for {year}, All India Quota. AIR is the All India Rank.", long: true },
      visual_title: { label: "Chart title — {year}", value: "Last AIR admitted, {year}" },
    }),
  },
  "page.neet_pg_marks_rank.hero": {
    group: "Page: NEET PG marks vs rank",
    fields: hero({
      eyebrow: { label: "Hero eyebrow", value: "NEET PG · score and rank" },
      title: { label: "Hero title — {year}", value: "NEET PG marks vs rank {year}:" },
      accent: { label: "Hero title, coloured part", value: "every score, from NBEMS's result" },
      subtitle: {
        label: "Hero line — {year}, {ranked}, {prev}",
        value: "The All India Rank every NEET PG score held in NBEMS's published result — all {ranked} ranked candidates of {year}, with {prev} beside it — and the MD/MS branches those ranks reached.",
        long: true,
      },
      cta: { label: "Hero button", value: "Have your rank? See every college it reaches" },
      source: {
        label: "Source line — {year}, {prev}",
        value: "From NBEMS's published NEET-PG {year} and {prev} results (the score and rank of every candidate), and MCC's {year} round results for the branches.",
        long: true,
      },
      visual_title: { label: "Chart title — {year}", value: "Rank at each score, {year}" },
    }),
  },
  "page.pg_branch_state.hero": {
    group: "Page: PG branch in a state",
    fields: hero({
      eyebrow: { label: "Hero eyebrow — {branch}, {state}", value: "{branch} · {state}" },
      title: { label: "Hero title — {name}, {state}", value: "{name} cutoff in {state}:" },
      accent: { label: "Hero title, coloured part", value: "seats, fees and closing ranks" },
      subtitle: {
        label: "Hero line — {branch}, {state}, {count}, {year}",
        value:
          "All {count} colleges in {state} that offer {branch} — the closing ranks by quota from the published {year} results, MCC's latest round, the seats, and the fee each quota pays.",
        long: true,
      },
      cta: { label: "Hero button — {name}, {state}", value: "Check {name} in {state} against your rank" },
      source: {
        label: "Source line — {year}",
        value: "From the counselling authorities' published {year} results, MCC's allotment lists and seat matrix, and the colleges' published fees.",
        long: true,
      },
      visual_title: { label: "Card title — {state}", value: "{state} at a glance" },
    }),
  },
  "page.pg_branch_state.body": {
    group: "Page: PG branch in a state — body",
    fields: {
      round_title: { label: "Round heading — {branch}, {state}, {year}, {round}", value: "{branch} in {state}: NEET PG {year} {round}" },
      round_intro: {
        label: "Round line — {round_lc}, {state}",
        value:
          "The last rank admitted in MCC's {round_lc} result at {state}'s colleges, by category — All India Quota seats and deemed universities' paid seats — with the score that rank held in NBEMS's result. Over every college in the state that took the branch.",
        long: true,
      },
      quota_title: { label: "Quota heading — {branch}, {state}, {year}", value: "{branch} cutoff in {state}, by quota ({year})" },
      quota_intro: {
        label: "Quota line",
        value:
          "Open / general merit, in each counselling's own category code, over every college in the quota. The fee is one figure per college for that quota — the median, with the middle 80% under it — so the cheapest fee is not the seat with the furthest rank.",
        long: true,
      },
      colleges_title: { label: "Colleges heading — {branch}, {state}", value: "Colleges in {state} offering {branch}" },
      colleges_intro: { label: "Colleges line", value: "Each college's own page has its seats, fee and cutoff band.", long: true },
      // 2026-12-31: "best radiology college in UP" — the state's colleges by type, NIRF's rank first, then NMC's seats.
      best_title: { label: "Best colleges heading — {name}, {state}", value: "Best {name} colleges in {state}" },
      best_intro: {
        label: "Best colleges line — {name}",
        value:
          "Government, private and deemed, each in the order of NIRF's rank and then of NMC's {name} seats. More seats means a larger department; it is not a mark for teaching. The fee is tuition for one year, and * marks a figure as listed for the counselling.",
        long: true,
      },
      best_more: { label: "Colleges with no NMC seat listed in the branch — {name}", value: "Also offered in counselling at:" },
      best_faq: {
        label: "Best college questions — one 'Question | Answer' per line — {name}, {state}, {nirf_year}, {best_top}, {best_govt}, {best_private}, {best_deemed}",
        value:
          "Which is the best {name} college in {state}? | By NIRF's {nirf_year} rank and then by NMC's {name} seats, {best_top} come first in {state}. NIRF ranks the whole institution, so ask about the department too: case load, stipend and bond.\n" +
          "Which is the best government college for {name} in {state}? | In the same order, the first government colleges are {best_govt}.\n" +
          "Which is the best private college for {name} in {state}? | In the same order, the first private colleges are {best_private}.",
        long: true,
      },
      other_states: { label: "Other states heading — {name}", value: "{name} in other states" },
      other_branches: { label: "Other branches heading — {state}", value: "Other branches in {state}" },
      faq_title: { label: "FAQ heading — {name}, {state}", value: "{name} in {state}: common questions" },
      lead_title: { label: "Enquiry heading — {name}, {state}", value: "Planning {name} in {state}?" },
      lead_body: {
        label: "Enquiry line — {state}",
        value: "A counsellor orders your choices across {state}'s quota, the All India Quota and the deemed rounds, against the published closing ranks and your budget.",
        long: true,
      },
    },
  },
  "page.neet_pg_marks_rank.body": {
    group: "Page: NEET PG marks vs rank — body",
    fields: {
      lookup_title: { label: "Lookup heading — {year}", value: "Find your NEET PG {year} rank from your score" },
      lookup_intro: {
        label: "Lookup line",
        value: "Type the score on your scorecard. Everyone with the same score shares a range of ranks — your exact rank is printed on your scorecard.",
        long: true,
      },
      lookup_score: { label: "Lookup: score field — {year}, {outof}", value: "Your NEET PG {year} score (out of {outof})" },
      lookup_category: { label: "Lookup: category field", value: "Category" },
      lookup_button: { label: "Lookup: button", value: "Show my rank" },
      lookup_result: {
        label: "Lookup: result — {score}, {year}, {min}, {max}, {cand}",
        value: "Score {score} in NEET PG {year} = rank {min} – {max}. {cand} candidates had this score.",
        long: true,
      },
      lookup_branches: {
        label: "Lookup: branches reached — {n}, {cat}, {round}, {max}",
        value: "In {round}, {cat} All India Quota seats in these {n} branches went to ranks at or beyond {max} in at least one college:",
        long: true,
      },
      lookup_none: {
        label: "Lookup: no branch reached — {cat}, {round}, {max}",
        value: "No branch's {cat} All India Quota seat in {round} went as far as rank {max}. State quota, deemed and DNB seats close differently — a counsellor can check those for you.",
        long: true,
      },
      lookup_cta: { label: "Lookup: button to the predictor — {rank}", value: "See every college rank {rank} reaches" },
      table_title: { label: "Table heading — {year}, {outof}", value: "NEET PG {year} marks vs rank (out of {outof})" },
      table_intro: {
        label: "Table line",
        value: "Every 10 marks from the top score down. The rank is the All India Rank range NBEMS gave that exact score.",
        long: true,
      },
      branch_title: { label: "Branch table heading — {year}, {round}", value: "Marks vs rank vs branch — NEET PG {year}, {round}" },
      branch_intro: {
        label: "Branch table line — {round}",
        value: "At each score, the MD/MS branches whose All India Quota seats in MCC's {round} result went to a rank at least that far down — in at least one college, and only branches taken in three or more colleges. A branch listed means some seat in it was reached, not every college's.",
        long: true,
      },
      faq_title: { label: "FAQ heading", value: "NEET PG marks vs rank: common questions" },
    },
  },
  "page.neet_ug_cutoff.hero": {
    group: "Page: NEET UG cutoff",
    fields: hero({
      eyebrow: { label: "Hero eyebrow", value: "NEET UG · state quota and All India Quota", was: ["NEET UG · All India Quota"] },
      title: { label: "Hero title — {year}", value: "NEET UG cut off {year}:", was: ["NEET UG cutoff {year}:"] },
      accent: { label: "Hero title, coloured part", value: "state wise and category wise", was: ["MBBS and BDS, by category"] },
      subtitle: {
        label: "Hero line",
        value: "The last rank admitted to MBBS in government colleges, state by state and in the All India Quota, for every category. These are the ranks seats were allotted at, not the qualifying percentile.",
        was: ["Where All India Quota seats actually ran out — the tightest round-1 close and the last rank admitted — from MCC's published results. Not a prediction and not the qualifying percentile."],
        long: true,
      },
      cta: { label: "Hero button", value: "Enter your rank — see every seat it reaches" },
      source: { label: "Source line — {year}", value: "From MCC's and the state counselling authorities' published {year} results. AIR is the All India Rank.", was: ["From MCC's published round results for {year}, All India Quota. AIR is the All India Rank."], long: true },
      visual_title: { label: "Chart title — {year}", value: "MBBS last AIR admitted, {year}" },
    }),
  },
  "page.neet_ug_cutoff.states": {
    group: "Page: NEET UG cutoff",
    fields: {
      own_eyebrow: { label: "State table — eyebrow — {year}", value: "State quota · {year}" },
      own_title: { label: "State table — heading — {year}", value: "State wise NEET cut off {year} for MBBS government colleges" },
      own_intro: {
        label: "State table — line — {states}",
        long: true,
        value: "The last All India Rank each state admitted to its own government colleges, for candidates who meet its domicile rule. The state with the nearest rank comes first. Open a state for private colleges, every category and college wise bands.",
      },
      own_note: {
        label: "State table — small print",
        long: true,
        value: "A rank is the furthest any college in the group went, over three or more colleges, in any round published. Where a state keeps an SEBC or BC list in place of OBC, that list is shown and named. A dash means the state splits that group into lists of its own: open the state for them.",
      },
      aiq_title: { label: "All India Quota by state — heading — {year}", value: "All India Quota cut off, state wise" },
      aiq_intro: {
        label: "All India Quota by state — line — {aiq_states}",
        long: true,
        value: "How far the 15% All India seats in each state's government colleges went. Any candidate can take these, whatever the home state.",
      },
      all_title: { label: "Every state — heading", value: "MBBS colleges and seats in every state" },
      all_intro: {
        label: "Every state — line",
        long: true,
        value: "The other 85% of government seats, and private college seats, are filled by each state's own counselling. Open your state for its colleges, seats and the counselling that fills them.",
      },
      faq: {
        label: "Questions, one 'Question | Answer' a line; a line whose figure is missing is left out — {year}, {states}, {far_state}, {far_rank}, {far_next}, {near_list}, {aiq_far}, {aiq_near}",
        long: true,
        value:
          "Which state has the lowest NEET cut off for MBBS in government colleges? | Among the {states} states whose {year} results are on this page in All India Rank, {far_state} went furthest: its last General seat in a government college went to rank {far_rank}. Next came {far_next}. These are state quota seats, so the state's domicile rule applies.\n" +
          "Which state has the highest NEET cut off for MBBS? | The nearest General ranks in {year} were in {near_list}: a government seat there needed the best rank of the states listed.\n" +
          "Which state is easiest in the All India Quota? | The difference is smaller than in the state quota. In {year}, the General list in government colleges went furthest in {aiq_far}, and closed earliest in {aiq_near}.",
      },
    },
  },
  "site.ug_quota_facts": {
    group: "Site: MBBS quota facts by state",
    fields: {
      no_paid: { label: "States whose private medical colleges have no management or NRI quota, one a line", long: true, value: "Uttar Pradesh" },
      no_paid_note: {
        label: "What their pages say — {state}",
        long: true,
        value: "Private medical colleges in {state} have no management or NRI quota. Their seats are filled from the state counselling's list, with a minority quota at minority colleges.",
      },
    },
  },
  // /neet-ug-cutoff/<state> (2027-01-02) — figures from lib/ugStateCuts.ts.
  "page.ug_cut_state": {
    group: "Page: NEET cut off in one state",
    fields: {
      eyebrow: { label: "Eyebrow — {state}, {year}", value: "NEET UG {year} · {state}" },
      title: { label: "Title — {state}, {year}", value: "NEET cut off for MBBS in {state}, {year}:" },
      accent: { label: "Accent words after the title", value: "category and college wise" },
      answer: {
        label: "Lines under the title, one sentence a line; a line whose figure is missing is left out — {state}, {year}, {gov_n}, {gov_gen}, {gov_list}, {pvt_gen}, {pvt_n}, {aiq_gen}",
        long: true,
        value:
          "In {state}'s {year} counselling, the last General seat in a government medical college went to All India Rank {gov_gen}, across {gov_n} colleges.\n" +
          "Other lists closed at {gov_list}.\n" +
          "At private colleges the state's last General seat went to rank {pvt_gen}.",
        was: [
          "In {state}'s {year} counselling, the last General seat in a government medical college went to All India Rank {gov_gen}, across {gov_n} colleges.\n" +
          "The other lists closed at {gov_list}.\n" +
          "At private colleges the state's last General seat went to rank {pvt_gen}.",
        ],
      },
      cta: { label: "Hero button", value: "See the colleges your rank reaches" },
      source: {
        label: "Source line, one sentence a line — {authority}, {year}, {rounds}, {aiq_year}",
        long: true,
        value: "From the published {year} allotments of {authority}, {rounds}.\nEvery rank is an All India Rank. A later round, where one was held, can reach further.",
      },
      visual_title: { label: "Card title — {state}, {year}", value: "Government colleges, last rank admitted" },
      visual_note: { label: "Card footnote — {state}", value: "{state}'s own quota, all rounds published. All India Ranks." },
      gov_title: { label: "Government colleges — heading — {state}, {year}", value: "NEET cut off {year} for MBBS government colleges in {state}" },
      gov_intro: {
        label: "Government colleges — line — {state}",
        long: true,
        value: "The state quota: seats {state} fills itself, for candidates who meet its domicile rule. The last rank is the furthest any college in the group went, so most colleges closed earlier.",
      },
      pvt_title: { label: "Private colleges — heading — {state}, {year}", value: "NEET cut off {year} for private medical colleges in {state}" },
      pvt_intro: { label: "Private colleges — line — {state}", long: true, value: "Seats at private colleges that the state fills on merit, apart from management and NRI seats." },
      pvt_intro_plain: { label: "Private colleges — line where we hold no management or NRI list — {state}", long: true, value: "Seats at private colleges that the state's counselling fills on merit." },
      more_lists: { label: "Fold under a table — {count}", value: "{count} more, by the state's own codes: women, disability, defence, sports and others", was: ["{count} more lists: women, disability, defence, sports and others"] },
      table_note: {
        label: "Small print under the tables",
        long: true,
        value:
          "*The middle college: half the colleges in the group had closed by this rank, shown as a band. A rank is printed only for a group of three or more colleges. Category names are the state's own.",
      },
      aiq_title: { label: "All India Quota — heading — {state}, {aiq_year}", value: "All India Quota cut off {aiq_year} in {state}'s government colleges" },
      aiq_intro: {
        label: "All India Quota — line — {aiq_n}, {state}",
        long: true,
        value: "15% of the seats in a state's government colleges, filled by MCC and open to candidates of every state. No domicile is needed.",
      },
      paid_title: { label: "Management and NRI — heading — {state}", value: "Management and NRI seats in {state}: how far they went" },
      paid_intro: { label: "Management and NRI — line", long: true, value: "The rank matters less here than the fee: these seats stay open far down the list." },
      college_title: { label: "Colleges — heading — {state}, {year}", value: "College wise NEET cut off {year} in {state}" },
      college_intro: {
        label: "Colleges — line — {state}",
        long: true,
        value: "Each college's cut off on {state}'s own merit seats, as a band (K = thousand, L = lakh), and its All India Quota band. Colleges are in order of name.",
      },
      bds_title: { label: "BDS — heading — {state}, {year}", value: "BDS cut off {year} in {state}" },
      bds_intro: { label: "BDS — line", long: true, value: "Dental colleges on the state's own merit list, where three or more of them admitted in a category." },
      lead_title: { label: "Enquiry band — heading — {short}", value: "Which {short} colleges fit your rank and category?" },
      lead_body: {
        label: "Enquiry band — line",
        long: true,
        value: "Tell us your rank, category and domicile. A counsellor sets out the state, All India and private seats that fit, in the order to fill them.",
      },
      others_title: { label: "Other states — heading", value: "NEET cut off in other states, government colleges" },
      faq_title: { label: "Questions — heading — {state}", value: "NEET cut off in {state}: common questions" },
      faq: {
        label: "Questions, one 'Question | Answer' a line; a line whose figure is missing is left out",
        long: true,
        value:
          "What is the NEET cut off {year} for MBBS government colleges in {state}? | For the General category, {state}'s own counselling admitted up to All India Rank {gov_gen} in government colleges ({rounds}, {gov_n} colleges).\n" +
          "What is the {short} NEET cut off for OBC, SC, ST and the other categories? | In {year}, the last ranks in {state}'s government colleges on the state quota were {gov_all}.\n" +
          "How far does the {short} cut off move after round 1? | In {year}, the last General seat in a government college went to rank {gov_gen_r1} in round 1 and to {gov_gen} by the last round published.\n" +
          "What is the NEET cut off for private medical colleges in {state}? | On the seats the state fills on merit, the last General seat in a private college went to All India Rank {pvt_gen} in {year}, across {pvt_n} colleges.\n" +
          "Do private medical colleges in {state} have management or NRI seats? | {no_paid_note}\n" +
          "What rank gets a management seat in {state}? | On the {paid_name} list, private colleges in {state} admitted up to All India Rank {paid_last} in {year}, across {paid_n} colleges. The fee decides these seats more than the rank does.\n" +
          "What is the All India Quota cut off in {state}? | In MCC's {aiq_year} All India Quota, the last General seat in {state}'s government colleges went to All India Rank {aiq_gen}. These seats are open to candidates of any state.\n" +
          "Which rank is safe for a government MBBS seat in {state}? | Look at the middle college rather than the last one: in {year}, half of {state}'s government colleges had closed their General list by a rank of {gov_mid}. A rank inside that band had a real choice of colleges; a rank near {gov_gen} had far fewer.\n" +
          "Is this cut off in marks or in rank? | In rank. Counselling allots seats by NEET All India Rank, and the marks behind a rank change every year with the paper. Your rank is printed on your NEET scorecard.\n" +
          "What will the NEET {next_year} cut off be in {state}? | It is known only when the {next_year} counselling allots its seats. The {year} ranks on this page are the latest published allotments and the closest guide until then.",
        was: [
          "What is the NEET cut off {year} for MBBS government colleges in {state}? | For the General category, {state}'s own counselling admitted up to All India Rank {gov_gen} in government colleges ({rounds}, {gov_n} colleges). Round 1 alone had reached {gov_gen_r1}.\n" +
          "What is the {short} NEET cut off for OBC, SC and ST? | In {year}, the last ranks in {state}'s government colleges on the state quota were OBC {gov_obc}, SC {gov_sc} and ST {gov_st}.\n" +
          "What is the NEET cut off for private medical colleges in {state}? | On the seats the state fills on merit, the last General seat in a private college went to All India Rank {pvt_gen} in {year}, across {pvt_n} colleges. Management and NRI seats went further.\n" +
          "What is the All India Quota cut off in {state}? | In MCC's {aiq_year} All India Quota, the last General seat in {state}'s government colleges went to All India Rank {aiq_gen}. These seats are open to candidates of any state.\n" +
          "Which rank is safe for a government MBBS seat in {state}? | Look at the middle college rather than the last one: in {year}, half of {state}'s government colleges had closed their General list by a rank of {gov_mid}. A rank inside that band had a real choice of colleges; a rank near {gov_gen} had far fewer.\n" +
          "Is this cut off in marks or in rank? | In rank. Counselling allots seats by NEET All India Rank, and the marks behind a rank change every year with the paper. Your rank is printed on your NEET scorecard.\n" +
          "What will the NEET {next_year} cut off be in {state}? | It is known only when the {next_year} counselling allots its seats. The {year} ranks on this page are the latest published allotments and the closest guide until then.",
        ],
      },
      cue: { label: "Link from other pages — {short}, {year}", value: "{short} NEET cut off {year}: category and college wise →" },
      cue_note: { label: "Line under that link — {gov_gen}, {gov_n}", value: "Government colleges, General: last rank {gov_gen}" },
    },
  },
  "page.quota_management.hero": {
    group: "Page: Management quota",
    fields: hero({
      eyebrow: { label: "Hero eyebrow", value: "Management quota · MD/MS" },
      title: { label: "Hero title", value: "Management quota seats:" },
      accent: { label: "Hero title, coloured part", value: "what they cost, state by state" },
      subtitle: {
        label: "Hero line — {colleges}, {year}",
        value: "{colleges} MD/MS colleges filled management seats in the {year} counselling results. What those seats cost, quota by quota and state by state, and how far down the rank list they stayed open — which of them your own rank reaches is shown after a free sign-in.",
        long: true,
      },
      cta: { label: "Hero button", value: "See which management seats your rank reaches" },
      source: {
        label: "Source line — {year}",
        value: "From the {year} published counselling results and the fee each college published. Not a quotation: a college can revise its fee.",
        long: true,
      },
      visual_title: { label: "Chart title", value: "Where the colleges are" },
    }),
  },
  "page.quota_nri.hero": {
    group: "Page: NRI quota fees",
    fields: hero({
      eyebrow: { label: "Hero eyebrow", value: "NRI quota · MD/MS" },
      title: { label: "Hero title", value: "NRI quota seats:" },
      accent: { label: "Hero title, coloured part", value: "what they cost, state by state" },
      subtitle: {
        label: "Hero line — {colleges}, {year}",
        value: "{colleges} MD/MS colleges filled NRI seats in the {year} counselling results. What those seats cost, quota by quota and state by state, and how far down the rank list they stayed open — which of them your own rank reaches is shown after a free sign-in.",
        long: true,
      },
      cta: { label: "Hero button", value: "See which NRI seats your rank reaches" },
      source: {
        label: "Source line — {year}",
        value: "From the {year} published counselling results and the fee each college published. Not a quotation: a college can revise its fee.",
        long: true,
      },
      visual_title: { label: "Chart title", value: "Where the colleges are" },
    }),
  },
  "page.quota.mbbs_fees": {
    group: "Page: NRI and management quota fees — MBBS table",
    fields: {
      title: { label: "Heading — {family}, {session}", value: "MBBS {family} fees by state, {session}" },
      intro: {
        label: "Intro — {family}, {session}, {colleges}, {lo}, {hi}, {median}",
        value: "At {colleges} colleges with a {session} {family} fee, most charge {lo} to {hi} a year, and the middle seat costs about {median}.",
        long: true,
      },
      note: {
        label: "Under the table — {session}",
        value: "One yearly fee per college, from the {session} fee orders and the colleges' own notices. A fee set in US dollars is converted to rupees; a fee stated only for the whole course is left out of this table and shown on the college's page. Hostel, deposits and university charges are extra. Confirm the fee for your seat before you pay.",
        long: true,
      },
    },
  },
  "page.nri_colleges.hero": {
    group: "Page: Colleges with NRI seats",
    fields: hero({
      eyebrow: { label: "Hero eyebrow", value: "NRI quota · colleges" },
      title: { label: "Hero title", value: "Colleges with NRI seats," },
      accent: { label: "Hero title, coloured part", value: "state by state" },
      subtitle: {
        label: "Hero line — {mbbs}, {bds}, {pg}, {year}",
        value: "{mbbs} MBBS, {bds} BDS and {pg} MD/MS colleges filled NRI seats in the {year} counselling results. Every one is listed here, with the counselling that allots its NRI seats and, for MBBS and MD/MS, its NRI fee where one is published.",
        was: ["{mbbs} MBBS, {bds} BDS and {pg} MD/MS colleges filled NRI seats in the {year} counselling results. Every one is listed here, with the counselling that allots its NRI seats and, for MD/MS, the fee it published."],
        long: true,
      },
      cta: { label: "Hero button", value: "See which NRI seats your rank reaches" },
      source: {
        label: "Source line — {year}",
        value: "From the {year} counselling results published by MCC and the state authorities. A college can add or drop an NRI quota from one year to the next — check the current seat matrix before you plan around one.",
        long: true,
      },
      visual_title: { label: "Chart title", value: "Where the colleges are" },
    }),
  },
  "page.nri_colleges.body": {
    group: "Page: Colleges with NRI seats — body",
    fields: {
      list_intro: {
        label: "Above the list",
        value: "Open a college for its courses, fees and seats. Which of these your own rank reaches is shown in chance words after a free sign-in — never as a closing rank.",
        long: true,
      },
      pg_fee_note: {
        label: "MD/MS fee note",
        value: "The fee is the NRI seat's own, as the counselling authority or college published it. Most fee schedules quote a year's tuition; some deemed universities quote the whole course or a dollar figure — check which one you are reading before you plan around it.",
        long: true,
      },
      mbbs_fee_note: {
        label: "MBBS fee note — {session}",
        value: "The fee on a card is the NRI seat's own, from the {session} fee order or the college's notice, for the period the notice gives. A card without one has no {session} NRI fee published that we could confirm — ask us before you plan around an older figure.",
        long: true,
      },
      ug_fee_note: {
        label: "BDS fee note",
        value: "BDS counselling results do not say which quota a fee belongs to, so this list does not guess an NRI fee. The college's own prospectus has it — or ask us.",
        was: ["MBBS and BDS counselling results do not say which quota a fee belongs to, so this list does not guess an NRI fee. The college's own prospectus has it — or ask us."],
        long: true,
      },
      faq1_q: { label: "Question 1", value: "Which medical colleges have an NRI quota for MBBS?" },
      faq1_a: {
        label: "Answer 1 — {mbbs}, {year}, {mbbs_states}, {top_states}",
        value: "{mbbs} colleges filled NRI MBBS seats in the {year} counselling results we hold, across {mbbs_states} states — most of them in {top_states}. Every one is listed on this page, state by state.",
        long: true,
      },
      faq2_q: { label: "Question 2", value: "Who allots NRI seats — the college or a counselling?" },
      faq2_a: {
        label: "Answer 2 — {mcc_deemed}, {state_counsellings}",
        value: "A counselling authority, not the college on its own. MCC allots the NRI seats of deemed universities ({mcc_deemed} MBBS colleges here), and a state counselling allots them at private colleges in the states that keep an NRI quota — {state_counsellings}. Who counts as an NRI is that authority's rule, and it is re-issued every year.",
        long: true,
      },
      faq3_q: { label: "Question 3", value: "Do government medical colleges have NRI seats?" },
      faq3_a: {
        label: "Answer 3 — {pg_private}, {pg_deemed}, {govt_line}",
        value: "For MD/MS, not in the results we hold: every NRI seat is at a private college ({pg_private}) or a deemed university ({pg_deemed}). For MBBS, a state can keep NRI seats in its government colleges{govt_line}.",
        long: true,
      },
      faq4_q: { label: "Question 4", value: "What does an NRI medical seat cost?" },
      faq4_a: {
        label: "Answer 4 — {session}, {mbbs_fee_colleges}, {mbbs_fee_p10}, {mbbs_fee_p90}, {mbbs_fee_median}, {pg_fee_p10}, {pg_fee_p90}, {pg_fee_median}",
        value: "For MBBS, the {session} NRI fee at {mbbs_fee_colleges} colleges mostly runs from {mbbs_fee_p10} to {mbbs_fee_p90} a year, and the middle NRI seat costs about {mbbs_fee_median}. For MD/MS, most published NRI fees run from {pg_fee_p10} to {pg_fee_p90}, and the middle seat costs about {pg_fee_median}. Some notices quote a dollar figure or the whole course, so check which one you are reading. BDS results publish no fee per quota — the college's prospectus is the place to check.",
        was: ["For MD/MS, most published NRI fees run from {pg_fee_p10} to {pg_fee_p90}, and the middle NRI seat costs about {pg_fee_median}. Most fee schedules quote a year's tuition, some the whole course. MBBS and BDS results publish no fee per quota, so the college's prospectus is the place to check."],
        long: true,
      },
      faq5_q: { label: "Question 5", value: "How do I find out which of these my rank can get?" },
      faq5_a: {
        label: "Answer 5",
        value: "Enter your rank in the seat predictor with the NRI seat type and sign in free: it shows the colleges your rank reaches in chance words, from High chance to Reach, with an approximate fee bracket. A counsellor can then check the NRI documents each college asks for.",
        long: true,
      },
    },
  },
  "page.nri.fees": {
    group: "Page: NRI quota — fees section",
    fields: {
      eyebrow: { label: "Eyebrow", value: "What it costs" },
      title: { label: "Heading", value: "NRI quota fees, as colleges published them" },
      intro: {
        label: "Intro — {pg}, {year}, {mbbs}, {session}",
        value: "What an NRI seat costs at {mbbs} MBBS colleges, from the {session} fee notices, and at {pg} MD/MS colleges — private colleges and deemed universities apart, because they are priced very differently.",
        was: ["{pg} MD/MS colleges published an NRI fee in the {year} counselling. Here is what those fees look like at private colleges and at deemed universities, and state by state."],
        long: true,
      },
      mbbs_title: { label: "Note heading", value: "Reading these figures", was: ["And MBBS?"] },
      mbbs_note: {
        label: "Note text — {session}",
        value: "The MBBS figures are a year's NRI fee from the {session} fee orders and the colleges' own notices, one figure per college. A fee set in US dollars is converted to rupees. Hostel, deposits and university charges are extra, and every college's own figure is on its page.",
        was: ["MBBS counselling results do not say which quota a fee belongs to, so we do not print a guessed NRI fee for MBBS. Many deemed universities quote NRI fees in US dollars and state NRI quotas in rupees — ask us and we will send you the college's own fee notice."],
        long: true,
      },
      states_title: { label: "State table heading", value: "Median NRI fee by state, MD/MS" },
      considerations_title: { label: "Checklist heading", value: "Before you budget for an NRI seat" },
      c1_t: { label: "Point 1 title", value: "Read what a fee covers" },
      c1_d: {
        label: "Point 1 text",
        value: "Some notices quote a year's tuition, some the whole course. Hostel, mess, caution deposit and university charges are usually listed separately.",
        long: true,
      },
      c2_t: { label: "Point 2 title", value: "Dollar fees move with the rupee" },
      c2_d: {
        label: "Point 2 text",
        value: "A fee quoted in US dollars costs more in rupees when the rupee weakens — budget with a margin.",
        long: true,
      },
      c3_t: { label: "Point 3 title", value: "Fees are re-issued every session" },
      c3_d: {
        label: "Point 3 text",
        value: "Authorities and colleges publish a new fee notice each year. Last year's figure is a guide, not a quotation.",
        long: true,
      },
      c4_t: { label: "Point 4 title", value: "Check refund and bond rules" },
      c4_d: {
        label: "Point 4 text",
        value: "Leaving a seat after a round can forfeit fees. Read the counselling's own rules on refunds, forfeiture and service bonds before you accept one.",
        long: true,
      },
    },
  },
  "page.nri_documents.hero": {
    group: "Page: NRI documents",
    fields: hero({
      eyebrow: { label: "Hero eyebrow", value: "NRI quota · documents" },
      title: { label: "Hero title", value: "NRI quota documents:" },
      accent: { label: "Hero title, coloured part", value: "what MCC asks for" },
      subtitle: {
        label: "Hero line — {count}",
        value: "The {count} documents MCC asks NRI-quota candidates for in the 2026 MBBS, BDS and MD/MS counselling, what each one has to prove, and who may sponsor you.", was: ["The {count} documents MCC asked NRI-quota candidates for in the 2025 MBBS, BDS and MD/MS counselling, what each one has to prove, and who may sponsor you."],
        long: true,
      },
      cta: { label: "Hero button", value: "Get your documents checked" },
      source: {
        label: "Source line",
        value: "From MCC's NEET UG Counselling 2026 Information Bulletin (1 Aug 2026, chapter 3), its NEET UG 2026 candidate user guide and its NEET PG Counselling 2026 Information Bulletin (chapter 4). The rules are re-issued every year — read the current bulletin on mcc.nic.in before you register.", was: ["From MCC's 2025 NEET UG notices (July and September 2025) and its NEET PG 2025 information bulletin. The rules are re-issued every year — read the current notice on mcc.nic.in before you apply."],
        long: true,
      },
      visual_title: { label: "Panel title", value: "The rules in brief" },
    }),
  },
  "page.nri_documents.body": {
    group: "Page: NRI documents — body",
    fields: {
      rule_nri: {
        label: "Panel: who counts as an NRI",
        value: "MCC follows the Supreme Court's rule from Anshul Tomar vs State of M.P. (2008): you, a parent, or a real brother or sister is an NRI who ordinarily lives abroad — shown by an NRI certificate from the Indian embassy or consulate.", was: ["An Indian citizen with an Indian passport who has lived abroad for more than 182 days. OCI and PIO cardholders are covered too."],
        long: true,
      },
      rule_ward: {
        label: "Panel: ward (MBBS/BDS)",
        value: "Your nearest NRI relation — a real uncle or aunt on either side, a grandparent or a first cousin — who has looked after you as your guardian, with evidence and an affidavit.", was: ["A minor under an NRI's bonafide guardianship, proved to the Indian mission with evidence and an affidavit."],
        long: true,
      },
      rule_pg: {
        label: "Panel: MD/MS priority",
        value: "The same rule. As candidates are adults, no guardianship court order is needed — the guardian's affidavit and proof such as fee receipts, educational and bank records are.", was: ["NRIs and their children first; then candidates sponsored by NRI uncles, aunts, grandparents or first cousins."],
        long: true,
      },
      rule_sponsor: {
        label: "Panel: sponsorship",
        value: "A notarised affidavit to pay the whole course fee and living costs during the course, backed by the sponsor's NRE passbook (NRE or NRO for MD/MS).", was: ["A notarised affidavit to pay the whole course fee and living costs, backed by the sponsor's NRE passbook."],
        long: true,
      },
      list_title: { label: "Checklist heading", value: "The checklist" },
      list_intro: {
        label: "Checklist intro",
        value: "Upload clear PDFs of these on MCC's portal when you register and choose NRI quota; bring every original when you report to the college. Keep one clean set, named and in the order below.", was: ["Scanned copies go to MCC for every round, and the originals are checked when you report to the college. Keep one clean set, named and in the order below."],
        long: true,
      },
      eligibility_title: { label: "Eligibility heading", value: "Who can claim an NRI seat" },
      ug_title: { label: "MBBS/BDS card heading", value: "MBBS and BDS" },
      ug_body: {
        label: "MBBS/BDS card text",
        value: "You are an NRI, or a parent or a real brother or sister is one (MCC's category I); an Indian candidate whose NRI legal guardian sponsors you, with legal proof of guardianship under the Guardian and Wards Act 1890 (category II); an OCI or PIO cardholder (III); or a foreign national (IV).", was: ["An NRI, the child of an NRI, or a ward of an NRI — a minor under an NRI's bonafide guardianship, shown to the Indian mission with evidence and an affidavit. Having looked after a student does not, by itself, make a relative their guardian."],
        long: true,
      },
      pg_title: { label: "MD/MS card heading", value: "MD/MS" },
      pg_body: {
        label: "MD/MS card text",
        value: "Four categories: an NRI candidate, parent or real brother or sister; an OCI cardholder; a foreign national; and an Indian candidate converted to NRI through an NRI guardian — uncle or aunt on either side, grandparent or first cousin — shown by the guardian's affidavit and evidence such as fee receipts and bank records. As candidates are adults, no court order is needed.", was: ["MCC allots NRI seats in two priority groups: NRIs and the children of NRIs first; then candidates sponsored by close relatives who are NRIs — uncles and aunts on either side, grandparents on either side, and first cousins."],
        long: true,
      },
      process_title: { label: "Process heading", value: "How the documents are checked" },
      process_1: {
        label: "Process point 1",
        value: "At registration: choose NRI quota and your sub-category on MCC's portal, and upload every document as a PDF (20–500 KB each).", was: ["By email, every round: one mail, in MCC's format, inside the window the notice gives. Documents sent for an earlier round are not carried forward."],
        long: true,
      },
      process_2: {
        label: "Process point 2",
        value: "Online check before choice filling: MCC's NRI Document Verification Committee reviews the uploads; a discrepancy comes back by SMS and email with a window to correct it. NRI seats appear in your choices only after your category is converted.", was: ["Originals at reporting: the college you are allotted checks every original against the scans."],
        long: true,
      },
      process_3: {
        label: "Process point 3",
        value: "Originals at reporting: the allotted college checks every original against what you uploaded. Missed the round 1 window? You can still be converted for round 2.", was: ["At the source: MCC sends NRI proofs to the Indian mission for verification. A fake or incomplete document gets the candidature rejected."],
        long: true,
      },
      states_note: {
        label: "State counsellings note",
        value: "This is MCC's list, for deemed universities and the central NRI seats it allots. A state's NRI seat follows that state's own information bulletin, which can ask for more papers or different ones.",
        long: true,
      },
      faq1_q: { label: "Question 1", value: "What documents are needed for NRI quota MBBS admission?" },
      faq1_a: {
        label: "Answer 1",
        value: "For MCC's 2026 counselling: your date of birth certificate, Class 10 and 12 mark sheets and pass certificates, the NEET UG score card, your valid passport, the NRI certificate from the Indian embassy or consulate, and a notarised affidavit by the NRI parent or real brother or sister to pay the whole course fee and living costs, backed by an NRE passbook, with the relationship verified by a revenue officer such as a Tehsildar. OCI and foreign-national candidates have their own shorter lists.", was: ["For MCC's counselling in 2025: the NEET admit card and scorecard, proof of the parent's or relative's NRI status (passport with visa or residence permit, and an NRI certificate from the Indian embassy or consulate), an OCI or PIO card if you hold one, Class 10 and 12 certificates, a birth certificate and a self-attested declaration — plus, if a relative sponsors you, a relationship certificate with a family tree and a notarised sponsorship affidavit backed by an NRE passbook."],
        long: true,
      },
      faq2_q: { label: "Question 2", value: "Can a relative sponsor me for an NRI seat?" },
      faq2_a: {
        label: "Answer 2",
        value: "Yes, a close NRI relative can — a real uncle or aunt on either side, a grandparent or a first cousin — but only as your guardian: they must have looked after you, and MCC asks for evidence and an affidavit. For MBBS and BDS that means legal proof of guardianship under the Guardian and Wards Act 1890; for MD/MS, as candidates are adults, the guardian's affidavit with fee receipts, educational and bank records.", was: ["For MD/MS, yes — after NRIs and their children, MCC allots NRI seats to candidates sponsored by NRI uncles, aunts, grandparents or first cousins. For MBBS and BDS the 2025 notices speak of the child or ward of an NRI, a ward being a minor under the NRI's bonafide guardianship. Read the current notice: the rule has changed between years."],
        long: true,
      },
      faq3_q: { label: "Question 3", value: "Where are NRI documents submitted?" },
      faq3_a: {
        label: "Answer 3",
        value: "On MCC's portal, at registration, once you choose NRI quota — MCC's NRI Document Verification Committee checks them online before choice filling. The originals are then checked by the college at reporting.", was: ["To MCC by email, once for every round, in the format and window its notice gives — documents from an earlier round are not reused. The originals are then checked by the college at reporting."],
        long: true,
      },
      faq4_q: { label: "Question 4", value: "Do state counsellings ask for the same documents?" },
      faq4_a: {
        label: "Answer 4",
        value: "Not necessarily. Each state that keeps an NRI quota sets its own list in its information bulletin, and it can differ from MCC's. Check the bulletin of every counselling you register for.",
        long: true,
      },
      faq5_q: { label: "Question 5", value: "What happens if an NRI document is wrong or missing?" },
      faq5_a: {
        label: "Answer 5",
        value: "MCC's verification committee checks every upload, and a fake or inadequate document — a guardianship affidavit without real evidence, for one — means no NRI seat; mere submission of an affidavit does not establish the claim. A missing original at reporting can cost the seat, which is why we check the whole set before you upload.", was: ["MCC verifies NRI proofs with the Indian mission, and a fake or incomplete document gets the candidature rejected. A missing paper at reporting can cost the seat, which is why we check the whole set before the first round."],
        long: true,
      },
    },
  },
  "page.neet_ug_process": {
    group: "Page: NEET UG process",
    fields: {
      hero_title: { label: "Hero title", value: "NEET UG Admission Process –" },
      hero_accent: { label: "Hero title, coloured part", value: "Complete Step-by-Step Guide" },
      hero_subtitle: {
        label: "Hero line",
        value: "Understand the full MBBS admission journey from exam to college joining with expert guidance.",
        long: true,
      },
      hero_cta_call: { label: "Hero call button", value: "Start Consultation" },
      hero_cta_steps: { label: "Hero steps button", value: "Explore Steps" },
      overview_title: { label: "Overview heading", value: "Overview of Admission Lifecycle" },
      overview_body: {
        label: "Overview text",
        value: "NEET UG is the single national-level entrance examination for MBBS admissions in India. The process is managed by multiple authorities depending on the quota and college type.",
        long: true,
      },
      body_1_title: { label: "Authority 1", value: "NTA" },
      body_1_desc: { label: "Authority 1 role", value: "Conducts NEET UG exam & declares results" },
      body_2_title: { label: "Authority 2", value: "MCC" },
      body_2_desc: { label: "Authority 2 role", value: "Handles AIQ, Deemed & Central counselling" },
      body_3_title: { label: "Authority 3", value: "State Authorities" },
      body_3_desc: { label: "Authority 3 role", value: "Manage state quota (85%) and private admissions" },
      overview_warning: {
        label: "Overview warning",
        value: "Navigating this process correctly is crucial, as small mistakes can cost valuable seats.",
        long: true,
      },
      steps_title: { label: "Steps heading", value: "Step-by-Step Journey" },
      steps_intro: { label: "Steps intro — {count}", value: "We break down the {count} critical milestones of your admission process." },
      mid_title: { label: "Mid banner heading", value: "Not sure which counselling route is right for you?" },
      mid_body: { label: "Mid banner text", value: "Get a personalized roadmap based on your predicted rank and budget." },
      mid_call: { label: "Mid banner call button", value: "Talk to Expert" },
      mid_whatsapp: { label: "Mid banner WhatsApp button", value: "WhatsApp Now" },
      mistakes_title: { label: "Mistakes heading", value: "Common Mistakes to Avoid" },
      mistakes_intro: {
        label: "Mistakes intro",
        value: "Each of these has cost students a better seat — and every one of them is avoidable.",
        long: true,
      },
      mistakes_list: {
        label: "Mistakes — one per line",
        value: "Filling limited choices\nIgnoring state counselling\nNot understanding quota benefits\nMissing deadlines\nWrong category selection",
        long: true,
      },
      mistakes_critical_label: { label: "Mistakes footnote label", value: "Critical:" },
      mistakes_critical: { label: "Mistakes footnote", value: "These mistakes often result in losing better colleges." },
      helps_title: { label: "How we help — heading", value: "How Admission Hands Helps" },
      helps_intro: {
        label: "How we help — intro",
        value: "We provide the data, strategy, and peace of mind you need for a successful admission.",
        long: true,
      },
      help_1_title: { label: "Help 1", value: "Rank-based Shortlisting" },
      help_1_desc: { label: "Help 1 text", value: "Get a strategic list of target MBBS colleges matching your rank, category, and budget.", long: true },
      help_2_title: { label: "Help 2", value: "Multi-counselling Strategy" },
      help_2_desc: { label: "Help 2 text", value: "Manage AIQ, State, and Deemed university counsellings in parallel to maximize allotment.", long: true },
      help_3_title: { label: "Help 3", value: "Smart Choice Filling" },
      help_3_desc: { label: "Help 3 text", value: "Optimize your choices to ensure you secure the highest value seat without losing safety options.", long: true },
      help_4_title: { label: "Help 4", value: "Budget Optimization" },
      help_4_desc: { label: "Help 4 text", value: "Align college fees, security deposits, and bond rules with your financial choices.", long: true },
      help_5_title: { label: "Help 5", value: "Documentation Support" },
      help_5_desc: { label: "Help 5 text", value: "Pre-audit all certificates, affidavits, and NRI papers to prevent seat rejections.", long: true },
      help_6_title: { label: "Help 6", value: "End-to-End Guidance" },
      help_6_desc: { label: "Help 6 text", value: "Continuous support from registration through choices to final college joining.", long: true },
      final_title: { label: "Closing heading", value: "Secure Your MBBS Seat with" },
      final_accent: { label: "Closing heading, coloured part", value: "Expert Guidance" },
      final_points: {
        label: "Closing points — one per line",
        value: "Personalized counselling strategy\nStrategic admission planning\nFull support till college joining",
        long: true,
      },
      final_call: { label: "Closing call button", value: "Call Now" },
      final_whatsapp: { label: "Closing WhatsApp button", value: "WhatsApp Now" },
      disclaimer: {
        label: "Disclaimer",
        value: "All information is for guidance purposes only. Admission processes, seat matrix, eligibility, and counselling rules are subject to updates by NTA, MCC, and respective State Authorities. We strongly advise students to verify details from official portals regularly.",
        long: true,
      },
    },
  },
  "page.neet_pg_process": {
    group: "Page: NEET PG process",
    fields: {
      hero_eyebrow: { label: "Hero eyebrow", value: "NEET PG counselling" },
      hero_title: { label: "Hero title", value: "NEET PG counselling," },
      hero_accent: { label: "Hero title, coloured part", value: "explained in the order it happens." },
      hero_subtitle: {
        label: "Hero line",
        value: "Two authorities run at once, the rounds go further than most people expect, and one decision in round 2 can cost the seat you already hold. Here is the whole process, with the numbers from the published results rather than from advice.",
        long: true,
      },
      who_title: { label: "Who runs what — heading", value: "Two counsellings, running at the same time" },
      who_intro: {
        label: "Who runs what — intro",
        value: "This is the part that catches people out. There is no single queue for PG seats — your rank is being used by two different authorities, on two different portals, with two different deadlines. You may take part in both.",
        long: true,
      },
      mcc_name: { label: "MCC card heading", value: "MCC — mcc.nic.in" },
      mcc_runs: {
        label: "MCC runs — one per line",
        value: "50% All India Quota in state government colleges\nAll seats in central universities and central institutes\nAll deemed university seats\nESIC and armed forces seats",
        long: true,
      },
      mcc_note: { label: "MCC card note", value: "No domicile requirement. Any qualified candidate from any state can take part.", long: true },
      state_name: { label: "State card heading", value: "Your state authority" },
      state_runs: {
        label: "State runs — one per line",
        value: "The other 50% of government seats in that state\nMost private medical college seats in that state\nState-specific quotas and reservations",
        long: true,
      },
      state_note: { label: "State card note", value: "Domicile or state-eligibility rules apply, and they differ from state to state.", long: true },
      schedule_year: { label: "Schedule: counselling year", value: "2026" },
      schedule_notified: { label: "Schedule: notified on", value: "7–8 October 2026" },
      schedule_session: { label: "Schedule: academic session begins", value: "20 November 2026" },
      schedule_source_1_label: { label: "Schedule source 1 — name", value: "NEET-PG schedule 2026 — AIQ, deemed, central and state quota (MCC)" },
      schedule_source_1_url: {
        label: "Schedule source 1 — link",
        value: "https://cdnbbsr.s3waas.gov.in/s3e0f7a4d0ef9b84b83b693bbf3feb8e6e/uploads/2026/10/202610081115756031.pdf",
      },
      schedule_source_2_label: { label: "Schedule source 2 — name", value: "Tentative schedule, AIQ and deemed PG counselling 2026, round by round (MCC)" },
      schedule_source_2_url: {
        label: "Schedule source 2 — link",
        value: "https://cdnbbsr.s3waas.gov.in/s3e0f7a4d0ef9b84b83b693bbf3feb8e6e/uploads/2026/10/202610071411981089.pdf",
      },
      rounds_title: { label: "Rounds heading", value: "The rounds, in the order they happen" },
      rounds_intro: {
        label: "Rounds intro",
        value: "Each round changes what the next one can offer you, so the order matters more than any single round does.",
        long: true,
      },
      float_badge: { label: "Float or freeze — badge", value: "The decision that costs a year" },
      float_title: { label: "Float or freeze — heading", value: "Float or freeze" },
      float_p1: {
        label: "Float or freeze — paragraph 1",
        value: "You hold a seat from round 1 and have to decide whether to chase something better. Everyone will tell you the cut always loosens. Usually it does — and for a real slice of seats it does the opposite, closing at better ranks in later rounds than it did in round 1. Give one of those up and you cannot take it back.",
        long: true,
      },
      float_p2: {
        label: "Float or freeze — paragraph 2",
        value: "There is no honest way to answer this with an opinion. The only answer is what actually happened, at your rank, in your category — which is what we publish.",
        long: true,
      },
      float_cta: { label: "Float or freeze — button", value: "See what moved at your rank" },
      held_title: { label: "Figures panel heading", value: "What the published results hold" },
      held_ranks_label: { label: "Figure 1 label", value: "PG closing ranks, round by round" },
      held_ranks_note: {
        label: "Figure 1 note — {branches}",
        value: "Across every MD/MS college and DNB hospital, in {branches} PG courses.",
        was: ["Across {colleges} colleges and {branches} branches."],
      },
      held_rounds_label: { label: "Figure 2 label", value: "Rounds our PG data covers" },
      held_rounds_note: { label: "Figure 2 note", value: "Counselling does not stop after round 2, and the numbers show it." },
      held_tight_label: {
        label: "Figure 3 label",
        value: "PG seat options that tightened after round 1",
        was: ["PG seats that tightened after round 1"],
      },
      held_tight_note: {
        label: "Figure 3 note",
        value: "A seat option is one college, course, quota and category in one year. For each of these, every later round closed at a better rank than round 1 did. Give one up and it is gone.",
        long: true,
        was: ["Every later round closed at a better rank than round 1 did. Give one of those up and it is gone."],
      },
      docs_title: { label: "Documents heading", value: "What to have ready" },
      docs_intro: {
        label: "Documents intro",
        value: "Originals, at reporting. A missing certificate on the day is the most avoidable way to lose an allotted seat, and the reporting window is too short to arrange one.",
        long: true,
      },
      docs_note: {
        label: "Documents note",
        value: "Category and PwBD certificates must be in the format the authority prescribes. The right document in the wrong format is treated as a missing document.",
        long: true,
      },
      docs_list: {
        label: "Documents — one per line",
        value: "MCC (or state) allotment letter\nNEET PG admit card and result / rank letter (NBEMS)\nMBBS degree or provisional certificate, and all mark sheets\nInternship completion certificate, or the head of institution's certificate that it ends by 30 Sep 2026\nPermanent or provisional medical registration\nClass 10 certificate, for date of birth\nCategory certificate (SC / ST / OBC-NCL / EWS), in the prescribed format\nPwBD certificate from a designated centre, if applicable\nDomicile or state-eligibility proof, for state counselling\nPhoto ID (driving licence, voter ID, passport or Aadhaar) and passport photographs",
        was: ["NEET PG scorecard and rank letter\nMBBS degree certificate and all mark sheets\nInternship completion certificate\nPermanent or provisional medical registration\nClass 10 certificate, for date of birth\nCategory certificate (SC / ST / OBC-NCL / EWS), in the prescribed format\nPwBD certificate from a designated centre, if applicable\nDomicile or state-eligibility proof, for state counselling\nPhoto ID, passport photographs, and the allotment letter"],
        long: true,
      },
      mistakes_title: { label: "Mistakes heading — {count}", value: "{count} mistakes that cost people a seat" },
    },
  },
  "page.md_ms.hero": {
    group: "Page: MD/MS overview",
    fields: {
      eyebrow: { label: "Hero eyebrow", value: "NEET PG counselling · MD/MS" },
      title: { label: "Hero title", value: "Your MBBS was the beginning." },
      accent: { label: "Hero title, coloured part", value: "Your specialty defines your legacy." },
      subtitle: {
        label: "Hero line — {pg_ranks_lakh}",
        value: "Every recommendation is checked against {pg_ranks_lakh} published closing ranks, across every MD/MS college and DNB hospital. One named counsellor stays with you from rank analysis to reporting.",
        long: true,
        was: [
          "From rank analysis to college reporting, every recommendation is checked against {pg_ranks_lakh} published closing ranks across every MD/MS college and DNB hospital, with dual-quota handling and one named counsellor throughout.",
        ],
      },
      cta_call: { label: "Call button", value: "Talk to a PG expert" },
      cta_whatsapp: { label: "WhatsApp button", value: "WhatsApp us" },
      wa_text: { label: "WhatsApp message the button starts", value: "Hi, I need guidance for NEET counselling", was: ["Hi, I need guidance for NEET PG counselling"] },
      browse: { label: "Link to the PG colleges list", value: "Browse every MD/MS college" },
      fact_colleges: { label: "Fact 1 — {md_ms_colleges} (NMC's register)", value: "{md_ms_colleges} MD/MS colleges on NMC's register" },
      fact_dnb: { label: "Fact 2 — {dnb_hospitals}, {mcc_year} (MCC's matrix)", value: "{dnb_hospitals} DNB hospitals in MCC's {mcc_year} counselling" },
      fact_ranks: { label: "Fact 3 — {pg_ranks_lakh}", value: "{pg_ranks_lakh} published PG closing ranks" },
      fact_students: { label: "Fact 4 — {students} (the team's figure)", value: "{students} students guided" },
    },
  },
  "page.nri.hero": {
    group: "Page: NRI quota",
    fields: {
      eyebrow: { label: "Hero eyebrow", value: "NRI quota medical admissions" },
      title: { label: "Hero title", value: "Secure your medical seat" },
      accent: { label: "Hero title, coloured part", value: "through the NRI quota" },
      subtitle: {
        label: "Hero line",
        value: "Guidance for NRI, NRI-sponsored, OCI, PIO and foreign-national candidates seeking MBBS, BDS and MD/MS seats in India's medical colleges.",
        long: true,
      },
      cta_primary: { label: "Main button (to the NRI colleges list)", value: "Explore NRI colleges" },
      cta_secondary: { label: "Second button (to eligibility)", value: "Check eligibility" },
      card_title: { label: "Card on the photograph: title", value: "Why the NRI quota?" },
      card_body: {
        label: "Card on the photograph: text",
        value: "A separate pool of seats for NRI candidates, allotted through counselling, with its own fees and documents.",
        long: true,
      },
    },
  },
  // The four eligibility groups used to be tabs, so three of them were hidden until clicked; they are
  // four cards side by side now (owner, 2026-10-21: "koi bhi information hide na ho"). Lists are one
  // item per line.
  "page.nri.eligibility": {
    group: "Page: NRI quota — eligibility",
    fields: {
      title: { label: "Heading", value: "NRI Quota" },
      accent: { label: "Heading, coloured part", value: "Eligibility Criteria" },
      intro: {
        label: "Intro",
        value: "Understanding who qualifies for NRI quota seats is crucial for a successful application process.",
        long: true,
      },
      docs_label: { label: "Label over each group's documents", value: "Documentation" },
      g1_title: { label: "Group 1: name", value: "Non-Resident Indians (NRI)" },
      g1_def: {
        label: "Group 1: who it is",
        value: "An Indian citizen who is ordinarily residing outside India and holds an Indian Passport.",
        long: true,
      },
      g1_points: {
        label: "Group 1: requirements — one per line",
        value:
          "Must hold an Indian passport\nShould be ordinarily residing outside India\nNEET-UG qualification (mandatory, NRI seats included)\nMust have completed 10+2 with PCB",
        long: true,
      },
      g1_not: { label: "Group 1: not accepted — one per line", value: "", long: true },
      g1_docs: {
        label: "Group 1: documents",
        value: "NRI certificate from the Indian embassy or consulate, your valid passport, a notarised affidavit by the NRI parent, brother or sister to pay the whole course fee backed by an NRE passbook, and the relationship verified by a revenue officer (Tehsildar), with your Class 10 and 12 certificates and NEET score card.",
        long: true,
      },
      g2_title: { label: "Group 2: name", value: "NRI Sponsored Candidates" },
      g2_def: {
        label: "Group 2: who it is",
        value: "Indian nationals sponsored by an NRI legal guardian — the nearest NRI relation who has looked after them — with legal proof of guardianship under the Guardian and Wards Act 1890 (an NRI parent, brother or sister is the first group).",
        long: true,
      },
      g2_points: {
        label: "Group 2: requirements — one per line",
        value: "Student must be an Indian national\nMust have a clear blood relation\nNEET qualification required",
        long: true,
      },
      g2_not: {
        label: "Group 2: not accepted — one per line",
        value: "Distant relatives or friends typically not acceptable",
        long: true,
      },
      g2_docs: {
        label: "Group 2: documents",
        value: "The guardian's valid passport and NRI certificate, legal proof of guardianship, a notarised affidavit to pay the whole course fee backed by an NRE passbook, your valid passport and NEET score card.",
        long: true,
      },
      g3_title: { label: "Group 3: name", value: "OCI/PIO Card Holders" },
      g3_def: {
        label: "Group 3: who it is",
        value: "Overseas Citizen of India (OCI) or Person of Indian Origin (PIO) card holders.",
        long: true,
      },
      g3_points: { label: "Group 3: requirements — one per line", value: "", long: true },
      g3_not: { label: "Group 3: not accepted — one per line", value: "", long: true },
      g3_docs: {
        label: "Group 3: documents",
        value: "OCI or PIO card, valid passport, Class 10 and 12 mark sheets and certificates, NEET UG score card",
        long: true,
      },
      g4_title: { label: "Group 4: name", value: "Foreign Nationals" },
      g4_def: { label: "Group 4: who it is", value: "Non-Indian citizens who wish to study medicine in India.", long: true },
      g4_points: { label: "Group 4: requirements — one per line", value: "", long: true },
      g4_not: { label: "Group 4: not accepted — one per line", value: "", long: true },
      g4_docs: {
        label: "Group 4: documents",
        value: "Foreign passport, visa, residence or work permit, Class 10 and 12 mark sheets (AIU equivalence for a foreign board), NEET UG score card",
        long: true,
      },
      general_title: { label: "Academic requirements heading", value: "General Academic Requirements" },
      general_points: {
        label: "Academic requirements — one per line",
        value:
          "Min 50% marks in PCB in 10+2\nQualified NEET-UG score\nAt least 17 years old by 31 December of the admission year\nPhysics, Chemistry, Biology and English passed in Class 12",
        long: true,
      },
      cta_title: { label: "Help box: heading", value: "Eligibility differs by state, college and document." },
      cta_accent: { label: "Help box: heading, coloured part", value: "One missing paper can cost an NRI seat." },
      cta_body: {
        label: "Help box: text",
        value: "Our NRI desk checks your profile and paperwork against each college before you apply — sponsorship letters, embassy attestation and all.",
        long: true,
      },
      cta_whatsapp: { label: "Help box: WhatsApp button", value: "Ask the NRI desk" },
      wa_text: { label: "Help box: WhatsApp message", value: "Hello AdmissionHands, I need help with NRI quota eligibility." },
      cta_call: { label: "Help box: call button", value: "Call an expert counsellor" },
    },
  },
  // The counselling categories and the seat matrix, one section (owner, 2026-10-21). Each category's
  // goal strategy is printed under it — it used to sit behind a "Learn strategy" button.
  "page.mbbs.counselling": {
    group: "Page: MBBS — counselling system & seat matrix",
    fields: {
      eyebrow: { label: "Eyebrow", value: "Counselling & seats" },
      title: { label: "Heading", value: "The Counselling System" },
      accent: { label: "Heading, coloured part", value: "& Seat Matrix" },
      intro: {
        label: "Intro",
        value: "Understanding seat division is vital. Each category below carries our recommended goal strategy.",
        long: true,
      },
      strategy_label: { label: "Label over each goal strategy", value: "Goal strategy" },
      seats_title: { label: "Seat box: heading", value: "Seat Distribution & Matrix" },
      seats_intro: {
        label: "Seat box: line",
        value: "India's medical infrastructure is expanding. Here's a quick look at the current seat distribution.",
        long: true,
      },
      states_title: { label: "Seat box: top states heading", value: "Top States by Seats" },
    },
  },
  "page.mbbs.why": {
    group: "Page: MBBS — why students trust us",
    fields: {
      title: { label: "Heading (under the four phases)", value: "Why Students Trust Admission Hands" },
      intro: {
        label: "Line under the heading",
        value: "Professional medical counselling with zero compromises on quality and transparency.",
        long: true,
      },
    },
  },
  // Overview, quota system and counselling parameters, one section (owner, 2026-10-21). The quota cards
  // had been switched off with their section; they are back, inside this one.
  "page.md_ms.overview": {
    group: "Page: MD/MS — overview, quotas & counselling parameters",
    fields: {
      eyebrow: { label: "Eyebrow", value: "PG Admission Overview" },
      title: { label: "Heading", value: "Everything You Need to Know About" },
      accent: { label: "Heading, coloured part", value: "MD/MS Admissions" },
      intro: {
        label: "Intro",
        value: "The PG medical admission landscape is complex — multiple exams, parallel counselling systems, and high-stakes decisions at every step.",
        long: true,
      },
      quota_title: { label: "Quota cards: heading", value: "Understanding PG Seat Distribution" },
      quota_intro: {
        label: "Quota cards: line",
        value: "PG medical seats are distributed across multiple quota systems. Understanding each one is key to maximizing your admission chances.",
        long: true,
      },
      params_title: { label: "Parameter table: heading", value: "Counselling Process Parameters" },
      params_intro: {
        label: "Parameter table: line",
        value: "Core parameters governing NEET PG seat allocation across centralized and state-level quota systems.",
        long: true,
      },
      cta_strong: { label: "Call band: bold line", value: "Counselling rules, seat matrices, and state policies change every year." },
      cta_body: {
        label: "Call band: text",
        value: "Our experts build your customized strategy using real-time seat availability and historical trends. We manage registrations and strategy across all quota systems simultaneously.",
        long: true,
      },
      cta_button: { label: "Call band: button", value: "Get Strategic Counselling Support" },
    },
  },
  "page.services.figures": {
    group: "Site: the team's own figures (used on every page)",
    fields: {
      students: { label: "Students guided (the team's figure)", value: "2100+" },
      years: { label: "Years of counselling (the team's figure)", value: "15+" },
    },
  },
  "page.services": {
    group: "Page: Services",
    fields: {
      hero_badge: { label: "Hero badge", value: "Expert NEET UG & NEET PG Counselling", was: ["Expert NEET Counselling"] },
      hero_title: { label: "Hero title", value: "Your Unfair Advantage in" },
      // 2026-12-02, owner: "Why this page only state MBBS only?" — the page sells MBBS, MD/MS and DNB counselling.
      hero_accent: { label: "Hero title, coloured part", value: "MBBS, MD/MS & DNB Admissions", was: ["MBBS Admissions"] },
      hero_subtitle: {
        label: "Hero line — {students}, {years}",
        value:
          "While others guess, you get a plan built on the authorities' own round-by-round results, for MBBS, BDS, MD/MS, DNB, deemed and NRI seats, from counsellors who have guided {students} students in {years} years. Whatever your rank, we find the best seats it can reach, and the order to claim them.",
        // The old line promised "published closing ranks" (none are shown since 2026-10-12) and a seat for every rank.
        was: ["While others guess, our students get data-driven strategy, two years of published closing ranks, and dedicated counsellors who've guided {students} students to their dream medical colleges. Every rank has a best-fit seat — we find yours."],
        long: true,
      },
      hero_points: {
        label: "Hero points — one per line",
        value:
          "1-on-1 counselling with senior experts, for NEET UG and NEET PG\nEvery shortlist checked for fee, stipend and bond in the official documents\nDirect fee talks with college offices: instalments and terms, where the college offers them\nMCC, deemed and every state's counselling, handled round by round",
        // No "package" and no "confirmed in writing" (owner, 2026-11-05 and 11-27), no closing ranks shown (2026-10-12).
        was: [
          "1-on-1 Personalized counseling with senior experts\nEvery shortlist backed by the published closing rank it came from\nFee packages negotiated directly with colleges, confirmed in writing\nEvery document pre-checked weeks before your reporting date",
          "1-on-1 Personalized counseling with senior experts\nEvery shortlist backed by the published closing rank it came from\nEvery document pre-checked weeks before your reporting date",
        ],
        long: true,
      },
      hero_call: { label: "Hero call button", value: "Talk to an Expert" },
      hero_whatsapp: { label: "Hero WhatsApp button", value: "WhatsApp Us" },
      hero_whatsapp_message: {
        label: "WhatsApp opening message",
        value: "Hi, I want to know about your NEET UG / NEET PG counselling services",
        was: ["Hi, I want to know about your NEET counselling services"],
      },
      stat_students: { label: "Stats bar: students label", value: "Students Guided" },
      stat_ranks: { label: "Stats bar: closing ranks label", value: "Closing Ranks" },
      stat_years: { label: "Stats bar: years label", value: "Years Experience" },
      stat_states: { label: "Stats bar: states label", value: "States Covered" },
      why_badge: { label: "Why us — badge", value: "Why Admission Hands" },
      why_title: { label: "Why us — heading", value: "The" },
      why_accent: { label: "Why us — heading, coloured part", value: "Competitive Edge" },
      why_title_end: { label: "Why us — heading, after the coloured part", value: "You Deserve" },
      why_intro: {
        label: "Why us — intro — {students}",
        value: "NEET counselling is a high-stakes, zero-margin-for-error process. Here's why {students} families trusted us with their child's medical career.",
        long: true,
      },
      why_1_title: { label: "Why 1", value: "Data, Not Opinions" },
      why_1_desc: {
        label: "Why 1 text — {closing_ranks}",
        value: "Our recommendations are backed by {closing_ranks} published closing ranks across every college in the counselling, and real allotment outcomes — not surface-level guesswork.",
        long: true,
      },
      why_2_title: { label: "Why 2", value: "Dedicated Counsellor" },
      why_2_desc: {
        label: "Why 2 text",
        value: "You get a single, named expert assigned to your case from Day 1 to final admission. No rotating call-centre staff, no repeated explanations.",
        long: true,
      },
      why_3_title: { label: "Why 3", value: "Documents Checked Early" },
      why_3_desc: {
        label: "Why 3 text",
        value: "We check every document against your state's requirements weeks before the deadline, so a missing certificate is found while there is still time to get it.",
        long: true,
      },
      services_badge: { label: "Services — badge", value: "Our Services" },
      services_title: { label: "Services — heading", value: "Complete" },
      services_accent: { label: "Services — heading, coloured part", value: "Admission Support" },
      services_title_end: { label: "Services — heading, after the coloured part", value: "System" },
      services_intro: {
        label: "Services — intro — {count}",
        value: "{count} specialized services covering every phase of NEET counselling — from score analysis to college reporting.",
        long: true,
      },
      details_show: { label: "Service card: show details", value: "View" },
      details_hide: { label: "Service card: hide details", value: "Hide" },
      how_title: { label: "How it works — heading", value: "How It" },
      how_accent: { label: "How it works — heading, coloured part", value: "Works" },
      how_intro: {
        label: "How it works — intro",
        value: "From a free first call to the day you join — your counsellor with you at every step.",
        was: ["From first call to final admission — a streamlined, expert-guided process."],
      },
      step_1_title: { label: "Step 1", value: "Free rank check & call", was: ["Free Consultation"] },
      step_1_desc: {
        label: "Step 1 text",
        value: "Check your chances on the predictor, then a short free call: where your rank stands and which counselling routes are open to you.",
        long: true,
        was: ["Share your NEET score, category, and preferences. We assess your options in a free call."],
      },
      step_2_title: { label: "Step 2", value: "Expert Counselling", was: ["Strategy Blueprint"] },
      step_2_desc: {
        label: "Step 2 text",
        value: "Your counsellor checks every quota you qualify for and builds your preference list — which colleges, in which order — within your budget.",
        long: true,
        was: ["Receive a personalized admission strategy with target colleges, timelines, and budget breakdown."],
      },
      step_3_title: { label: "Step 3", value: "Round by round", was: ["Active Counselling"] },
      step_3_desc: {
        label: "Step 3 text",
        value: "Registrations, choice filling, and the float, freeze or upgrade call in every MCC and state round — made with you, on time.",
        long: true,
        was: ["We manage your MCC/State registrations, choice filling, and real-time decision-making across all rounds."],
      },
      step_4_title: { label: "Step 4", value: "Joining your college", was: ["Seat Secured"] },
      step_4_desc: {
        label: "Step 4 text",
        value: "From allotment letter to reporting — documents, fee and hostel terms — so nothing is missed at the last step.",
        long: true,
        was: ["From allotment letter to physical reporting — we make sure no formality is missed."],
      },
      cta_title: { label: "Closing band — heading", value: "Get Expert Counselling", was: ["Start with the free call"] },
      cta_body: {
        label: "Closing band — text",
        value:
          "Start with a short free call — your rank, category and budget, and a straight read on what is reachable. Fees depend on your course and counselling; your counsellor tells you before anything starts.",
        long: true,
        was: ["Twenty minutes, your actual rank and budget, and a straight read on what is reachable. No obligation after it."],
      },
      cta_button: { label: "Closing band — button", value: "Get Expert Counselling", was: ["Book my free call"] },
    },
  },
  "page.bds.states": {
    group: "Page: BDS colleges",
    fields: {
      title: { label: "State table — heading — {year}", value: "BDS cut off {year}, state wise" },
      intro: {
        label: "State table — line",
        long: true,
        value: "The last All India Rank each state admitted on its own merit list, in the government dental colleges and in the private ones. Management and NRI seats are not counted.",
      },
      note: {
        label: "State table — small print",
        long: true,
        value: "A rank is the furthest any college in the group went, over three or more colleges, in any round published. Where a state keeps an SEBC or BC list in place of OBC, that list is shown and named.",
      },
      faq: {
        label: "Questions, one 'Question | Answer' a line; a line whose figure is missing is left out — {year}, {govt_list}, {pvt_far}, {pvt_near}",
        long: true,
        value:
          "What is the BDS cut off for government colleges in the state quota? | In {year}, the last General seat in government dental colleges went to All India Rank {govt_list}. Where a state has fewer than three, each college's own page shows its band.\n" +
          "What is the BDS cut off for private colleges? | Private dental colleges go much further down the list. In {year}, their last General seat on the state's merit list went furthest in {pvt_far}, and closed earliest in {pvt_near}.",
      },
    },
  },
  "page.bds.hero": {
    group: "Page: BDS colleges",
    fields: hero({
      eyebrow: { label: "Hero eyebrow", value: "BDS · NEET UG" },
      title: { label: "Hero title", value: "BDS colleges in India:" },
      accent: { label: "Hero title, coloured part", value: "cutoff and counselling" },
      subtitle: {
        label: "Hero line",
        value: "Every dental college with published NEET closing ranks, state by state — and where All India Quota BDS seats ran out in each category.",
        long: true,
      },
      cta: { label: "Hero button", value: "Check which BDS seats your rank reaches" },
      source: { label: "Source line — {year}", value: "From MCC's and the state counselling authorities' published results, {year}.", long: true },
      visual_title: { label: "Chart title", value: "Where the BDS colleges are" },
    }),
  },
  "page.deemed_pg.hero": {
    group: "Page: Deemed universities PG",
    fields: hero({
      eyebrow: { label: "Hero eyebrow", value: "MD/MS · deemed universities" },
      title: { label: "Hero title", value: "Deemed universities:" },
      accent: { label: "Hero title, coloured part", value: "MD/MS fees and cutoff" },
      subtitle: {
        label: "Hero line — {count}, {year}",
        value: "{count} deemed universities with published PG fees — management and NRI quota, college by college — and how far down the NEET PG list their seats stayed open in {year}.",
        long: true,
      },
      cta: { label: "Hero button", value: "Check your PG chances" },
      source: { label: "Source line — {year}", value: "From the fees and results published with the {year} counselling. Not a quotation: a college can revise its fee.", long: true },
      visual_title: { label: "Chart title", value: "Fees by quota" },
    }),
  },
  "page.private_pg_fees.hero": {
    group: "Page: Private college PG fees",
    fields: hero({
      eyebrow: { label: "Hero eyebrow", value: "MD/MS · private colleges" },
      title: { label: "Hero title", value: "MD/MS fees in private colleges," },
      accent: { label: "Hero title, coloured part", value: "quota by quota" },
      subtitle: {
        label: "Hero line — {year}",
        value: "The same college charges very different fees on a state-quota, management or NRI seat. Here is what each costs, nationally and in every state, from the fees published with the {year} counselling.",
        long: true,
      },
      cta: { label: "Hero button", value: "Check your PG chances" },
      source: { label: "Source line — {year}", value: "From the fees published with the {year} counselling. Not a quotation: a college can revise its fee.", long: true },
      visual_title: { label: "Chart title", value: "Fees by quota" },
    }),
  },
  "page.ug_state.hero": {
    group: "Page: MBBS state pages",
    fields: hero({
      eyebrow: { label: "Hero eyebrow — {state}", value: "MBBS · {state}" },
      // The H1 in the words of the title and the search ("mbbs seats in gujarat", 2026-11-05).
      title: { label: "Hero title — {state}", value: "MBBS seats in {state}:", was: ["MBBS in {state}:"] },
      accent: { label: "Hero title, coloured part", value: "colleges, cut off and counselling", was: ["colleges and counselling"] },
      subtitle: {
        label: "Hero line — {count}, {state}, {counsellings}",
        value: "{count} MBBS colleges in {state}, each with its own page of courses, fees, seats and its cutoff band. Seats here are filled through {counsellings} counselling — published results, not estimates.",
        long: true,
      },
      cta: { label: "Hero button", value: "Check which seats your rank reaches" },
      source: { label: "Source line", value: "From the published counselling results: MCC for the All India Quota and deemed seats, the state for its own quota.", long: true },
      visual_title: { label: "Chart title", value: "Who fills MBBS seats here" },
    }),
  },
  "page.pg_branches.hero": {
    group: "Page: PG branches",
    fields: hero({
      eyebrow: { label: "Hero eyebrow", value: "MD · MS · DNB · Diploma" },
      title: { label: "Hero title", value: "NEET PG branches list:", was: ["Every MD/MS branch,"] },
      accent: { label: "Hero title, coloured part", value: "every MD, MS and DNB branch, and the rank it closed at", was: ["and what it closed at"] },
      subtitle: {
        label: "Hero line — {count}",
        value: "{count} branches, with the colleges offering each one and the ranks they actually reached. Pick a branch to see where it is within reach.",
        long: true,
      },
      cta: { label: "Hero button", value: "Check your PG chances" },
      source: { label: "Source line", value: "From the published NEET PG counselling results. A seat option is one college, quota and category — not a count of seats.", long: true },
      visual_title: { label: "Chart title", value: "Most offered branches" },
    }),
  },
  // "top branches in neet pg (rank wise)", "neet pg top branches" (Search Console, 90 days to 13 Nov, position 28–46):
  // the hub had no order of branches. The running round's AIQ closes give one (2026-11-15).
  "page.pg_branches.top": {
    group: "Page: PG branches — top branches in the order they filled",
    fields: {
      eyebrow: { label: "Eyebrow — {year}, {round}", value: "NEET PG {year} · {round}" },
      title: { label: "Heading", value: "Top NEET PG branches, in the order they filled" },
      intro: {
        label: "Intro — {year}, {round}",
        value: "In MCC's {round} result of NEET PG {year}, the last All India Quota seat in the open category went to the rank shown for each MD/MS branch. The earlier a branch closed, the more candidates ranked it first. Each figure is over 3 or more colleges.",
        long: true,
      },
      closed: { label: "Under each branch — {rank}", value: "Closed at AIR {rank}" },
      marks: { label: "Beside the rank — {score}, {out_of}", value: "≈ {score}/{out_of} marks" },
      note: {
        label: "Note under the list",
        value: "Your category, your state's quota and deemed universities' seats close at different ranks. Open a branch for its cut off by category, or see every branch in the round's result.",
        long: true,
      },
      link: { label: "Link to the round — {round}", value: "Every branch in the {round} result" },
      faq_q: { label: "FAQ question", value: "Which are the top branches in NEET PG?" },
      faq_a: {
        label: "FAQ answer — {round}, {year}, {list}",
        value: "By how early they filled in MCC's {round} of NEET PG {year} (All India Quota, open category): {list}. Category, state quota and deemed seats close at different ranks.",
        long: true,
      },
    },
  },
  "page.pg_states.hero": {
    group: "Page: PG states",
    fields: hero({
      eyebrow: { label: "Hero eyebrow", value: "MD/MS · state by state" },
      title: { label: "Hero title", value: "PG medical seats," },
      accent: { label: "Hero title, coloured part", value: "state by state" },
      subtitle: {
        label: "Hero line — {colleges} (MD/MS), {dnb} (DNB hospitals), {states}",
        value: "{colleges} MD/MS colleges and {dnb} DNB hospitals across {states} states and union territories. Open a state for its quotas, cutoffs, fees, branches and stipend.",
        long: true,
        was: ["{colleges} PG colleges across {states} states and union territories. Open one for its quotas, cutoffs, fees, branches and stipend."],
      },
      cta: { label: "Hero button", value: "Check your PG chances" },
      source: {
        label: "Source line",
        value: "From the published NEET PG counselling results; stipend from each college's own document or its state's order where read, otherwise as listed.",
        long: true,
        was: ["From the published NEET PG counselling results; stipend as listed for the counselling, not an official notice (each state's official rate is on its stipend page).", "From the published NEET PG counselling results and each college's own published stipend."],
      },
      visual_title: { label: "Chart title", value: "Most MD/MS colleges", was: ["Most PG colleges"] },
      how_title: { label: "Box title", value: "How PG seats in a state are filled" },
      how_aiq: {
        label: "Box point: All India Quota",
        value: "Half the MD/MS seats in a state's government colleges are the All India Quota, filled by MCC on the NEET PG All India Rank.",
        long: true,
      },
      how_state: {
        label: "Box point: state quota",
        value: "The other half, and the seats in the state's private colleges, are filled by the state's own counselling on its merit list — usually with a domicile rule.",
        long: true,
      },
      how_deemed: {
        label: "Box point: deemed and central",
        value: "Deemed universities and central institutions are filled by MCC for every seat, so they appear in the All India counselling, not the state's.",
        long: true,
      },
    }),
  },
  "page.neet_ss.hero": {
    group: "Page: NEET SS cutoff",
    fields: hero({
      eyebrow: { label: "Hero eyebrow", value: "NEET SS · DM · MCh · DrNB" },
      title: { label: "Hero title — {year}", value: "NEET SS cutoff {year}:" },
      accent: { label: "Hero title, coloured part", value: "DM, MCh and DrNB" },
      subtitle: {
        label: "Hero line — {year}, {prev}",
        value: "Where every super-speciality course closed in MCC's {year} counselling — round 1 and the last rank admitted, with {prev} beside it. Ranks are group ranks.",
        long: true,
      },
      cta: { label: "Hero button", value: "Talk to a counsellor" },
      source: { label: "Source line", value: "From MCC's published super-speciality round results. NEET SS ranks are group ranks: each group has its own merit list.", long: true },
      visual_title: { label: "Chart title", value: "Largest courses" },
    }),
  },
  "page.neet_ss_course.hero": {
    group: "Page: NEET SS course pages",
    fields: hero({
      eyebrow: { label: "Hero eyebrow — {group}", value: "NEET SS · {group}" },
      accent: { label: "Hero title, coloured part", value: "cutoff, seats and colleges" },
      subtitle: { label: "Hero line — {course}, {group}", value: "{group}. Ranks are NEET SS group ranks, from MCC's published round results.", long: true },
      cta: { label: "Hero button", value: "Talk to a counsellor" },
      source: { label: "Source line", value: "From MCC's published super-speciality round results.", long: true },
      visual_title: { label: "Card title", value: "At a glance" },
    }),
  },
  "page.neet_mds.hero": {
    group: "Page: NEET MDS cutoff",
    fields: hero({
      eyebrow: { label: "Hero eyebrow", value: "NEET MDS · All India Quota" },
      title: { label: "Hero title — {year}", value: "NEET MDS cutoff {year}:" },
      accent: { label: "Hero title, coloured part", value: "every speciality" },
      subtitle: {
        label: "Hero line — {year}",
        value: "Where All India Quota and deemed-university MDS seats ran out in MCC's {year} counselling. Ranks are NEET MDS All India Ranks.",
        long: true,
      },
      cta: { label: "Hero button", value: "Talk to a counsellor" },
      source: { label: "Source line", value: "From MCC's published MDS round results.", long: true },
      visual_title: { label: "Chart title", value: "Seats by speciality" },
    }),
  },
  "page.neet_mds_course.hero": {
    group: "Page: NEET MDS course pages",
    fields: hero({
      eyebrow: { label: "Hero eyebrow — {year}", value: "NEET MDS · {year}" },
      accent: { label: "Hero title, coloured part", value: "cutoff and colleges" },
      subtitle: {
        label: "Hero line — {year}",
        value: "Every quota and category MCC filled for this speciality in {year}, round 1 and the last rank admitted. NEET MDS All India Ranks.",
        long: true,
      },
      cta: { label: "Hero button", value: "Talk to a counsellor" },
      source: { label: "Source line", value: "From MCC's published MDS round results.", long: true },
      visual_title: { label: "Card title", value: "At a glance" },
    }),
  },
  "page.ayush.hero": {
    group: "Page: AYUSH colleges",
    fields: hero({
      eyebrow: { label: "Hero eyebrow", value: "BAMS · BHMS · BUMS · BSMS" },
      title: { label: "Hero title", value: "BAMS, BHMS and" },
      accent: { label: "Hero title, coloured part", value: "AYUSH colleges in India" },
      subtitle: {
        label: "Hero line",
        value: "Every Ayurveda, Homoeopathy, Unani and Siddha college — and nursing and veterinary colleges — with published NEET UG closing ranks. Open a college for its courses, fees and seats.",
        long: true,
      },
      cta: { label: "Hero button", value: "Check MBBS and BDS seats for your rank" },
      source: { label: "Source line", value: "From the published NEET UG counselling results of MCC (AACCC for AYUSH) and the states.", long: true },
      visual_title: { label: "Chart title", value: "Colleges by course" },
    }),
  },
  "page.college_pg.mcc": {
    group: "Page: PG college pages — MCC seats, bond and stipend",
    fields: {
      seats_eyebrow: { label: "Seats eyebrow — {year}", value: "MCC seat matrix · {year}" },
      seats_title: { label: "Seats heading — {college}, {year}", value: "{college} seats in MCC's {year} counselling" },
      seats_intro: {
        label: "Seats line — {total}, {year}",
        value:
          "{total} seats at this college are filled through MCC in {year}, course by course and category by category. MCC fills the All India Quota, every seat at a deemed university, the central universities' own quotas and DNB seats. State-quota seats go through the state's own counselling and are not counted here.",
        long: true,
      },
      seats_source: {
        label: "Seats source line — {year}",
        value: "From the NEET PG {year} seat matrix published by the Medical Counselling Committee (MCC).",
        long: true,
      },
      seats_pwd: { label: "Seats note, when a PwD column shows", value: "PwD seats are counted once, in the PwD column." },
      seats_total: { label: "Seats table, total row", value: "All seats MCC fills here" },
      seats_link: { label: "Link to the full seat matrix — {year}", value: "The whole {year} seat matrix" },
      terms_eyebrow: { label: "Terms eyebrow — {year}", value: "Stipend, hostel and exit · {year}", was: ["Bond, stipend and exit · {year}"] },
      terms_title: {
        label: "Terms heading — {college}",
        value: "Stipend, hostel and seat-leaving rules at {college}",
        was: ["Bond, stipend and seat-leaving rules at {college}"],
      },
      terms_intro: {
        label: "Terms line — {year}",
        value:
          "What each type of seat here pays you and what leaving it costs: the stipend in each year and the hostel, as listed for the {year} counselling, and what leaving the seat costs under the counselling's own 2026-27 rules. The service bond is in the box above.",
        long: true,
        was: [
          "What each type of seat here pays and binds you to: the stipend in each year and the service bond, as listed for the {year} counselling, and what leaving the seat costs under the counselling's own 2026-27 rules.",
          "What each type of seat here pays and binds you to: the stipend in each year, the service bond, and the penalty for leaving the seat once you have joined. As listed for the {year} counselling.",
        ],
      },
      terms_caveat: {
        label: "Terms caveat",
        value:
          "The stipend and hostel are as listed for the counselling, not an official notice: they change from year to year, so confirm them in the state's notice or with the college before you pay a fee. What leaving the seat costs is from the counselling's own 2026-27 rules.",
        long: true,
        was: [
          "The stipend, bond and hostel are as listed for the counselling, not an official notice: they change from year to year, so confirm them in the state's notice or with the college before you pay a fee or sign a bond. What leaving the seat costs is from the counselling's own 2026-27 rules.",
          "As listed for the counselling. This is not an official notice: bond and penalty rules change from year to year, so confirm them in the state's notice or with the college before you pay a fee or sign a bond.",
          "Compiled from counselling notices and college fee schedules by a third-party data service. This is not an official notice. Bond and penalty rules change from year to year, so confirm them in the state's notice or with the college before you pay a fee or sign a bond.",
        ],
      },
      terms_stipend: { label: "Card label: stipend", value: "Stipend a month" },
      terms_bond: { label: "Card label: bond", value: "Service bond" },
      terms_exit: { label: "Card label: leaving the seat", value: "Leaving the seat" },
      terms_hostel: { label: "Card label: hostel", value: "Hostel" },
      terms_more: { label: "Button: more seat types — {count}", value: "{count} more seat types" },
      terms_link: { label: "Link to the bond page", value: "Every state's PG bond, side by side" },
      // A college whose bond no official document gives (owner, 2026-11-28: no listed figure, handled clearly).
      bond_ask_chip: { label: "Bond box, no official figure: the chip", value: "Get it in writing" },
      bond_ask_line: {
        label: "Bond box, no official figure: the first line — {college}",
        value:
          "{college}'s service bond for 2026-27 is not in an official notice or document we hold, so we don't print a figure for it. The bond is set in the admission papers the college gives you to sign.",
        long: true,
      },
      bond_ask_items: {
        label: "Bond box, no official figure: what to ask in writing (one per line)",
        value: [
          "Whether your seat (state quota, management or NRI) carries a service bond at all",
          "How many years you would serve, and where",
          "The amount you pay if you do not serve it",
          "What leaving the course costs after you join",
        ].join("\n"),
        long: true,
      },
      bond_ask_after: {
        label: "Bond box, no official figure: the last line",
        value: "Our counsellors check these terms with the college for your seat before you lock it.",
        long: true,
      },
      bond_ask_faq: {
        label: "FAQ answer: PG bond, no official figure — {college}",
        value:
          "{college} has not published its 2026-27 service bond in an official notice or document we hold, so we don't quote a figure. Ask the college in writing whether your seat carries a bond, for how many years, and what it costs if you do not serve it; the bond is set in the admission papers you sign. Our counsellors check it for your seat.",
        long: true,
      },
    },
  },
  "page.pg_branch.mcc": {
    group: "Page: PG branch pages — MCC seats",
    fields: {
      title: { label: "Heading — {branch}, {year}", value: "{branch} seats in MCC's {year} counselling" },
      intro: {
        label: "Line — {branch}, {total}, {colleges}, {year}",
        value:
          "{total} {branch} seats at {colleges} colleges are filled through MCC in {year}. MCC's matrix covers the All India Quota, deemed universities, central universities' own quotas and DNB. State-quota seats are counted by each state's own counselling.",
        long: true,
      },
      source: { label: "Source line — {year}", value: "From the NEET PG {year} seat matrix published by the Medical Counselling Committee (MCC).", long: true },
      link: { label: "Link to the full seat matrix — {year}", value: "The whole {year} seat matrix, branch by branch" },
      by_matrix: { label: "Card heading: by seat matrix", value: "By seat matrix" },
      by_category: { label: "Card heading: by category", value: "By category" },
      top_states: { label: "Line before the top states", value: "Most seats in" },
    },
  },
  "page.pg_seat_matrix.hero": {
    group: "Page: NEET PG seat matrix",
    fields: hero({
      eyebrow: { label: "Hero eyebrow — {year}", value: "NEET PG {year} · MCC" },
      title: { label: "Hero title — {year}", value: "NEET PG seat matrix {year}:" },
      accent: { label: "Hero title, coloured part", value: "every seat MCC fills" },
      subtitle: {
        label: "Hero line — {total}, {year}",
        value:
          "{total} MD, MS, diploma and DNB seats in MCC's {year} counselling, by branch, by state and by category. That includes the All India Quota, deemed universities, central universities' quotas and DNB.",
        long: true,
      },
      cta: { label: "Hero button", value: "Enter your PG rank — see your chances" },
      source: {
        label: "Source line — {year}, {years}",
        value:
          "From the NEET PG {year} seat matrix and MCC's {years} round results, both published by the Medical Counselling Committee. State-quota seats go through each state's own counselling and are not in MCC's matrix.",
        long: true,
      },
      visual_title: { label: "Chart title", value: "Branches with the most seats" },
      visual_caption: { label: "Chart caption — {year}", value: "Seats in MCC's {year} matrix" },
      faq_title: { label: "FAQ heading — {year}", value: "NEET PG seat matrix {year}: common questions" },
    }),
  },
  "page.pg_seat_matrix.body": {
    group: "Page: NEET PG seat matrix — body",
    fields: {
      insight_branch: { label: "Card: largest branch", value: "Most seats" },
      insight_state: { label: "Card: state with most seats", value: "Top state" },
      insight_upgrades: { label: "Card: upgrades — {year}", value: "Upgrades after round 1, {year}" },
      insight_upgrades_note: { label: "Card note: upgrades", value: "candidates moved to a seat they ranked higher" },
      insight_colleges: { label: "Card: colleges in the All India Quota", value: "Colleges in the All India Quota" },
      matrix_title: { label: "Seat matrices heading", value: "What MCC fills, matrix by matrix" },
      matrix_intro: {
        label: "Seat matrices line",
        value: "MCC runs one counselling with several seat matrices in it. Each one has its own eligibility, fee and rules.",
        long: true,
      },
      aiq_note: { label: "What the AIQ row means", value: "Half of every government college's MD/MS seats, open to candidates from any state." },
      deemed_note: { label: "What the Deemed row means", value: "Every seat at a deemed university, including its management (paid), NRI and minority seats." },
      central_note: {
        label: "What the central-universities row means",
        value: "Seats that Delhi University, IP University, AMU and BHU keep for their own graduates. MCC fills them.",
      },
      dnb_note: { label: "What the DNB row means", value: "National Board seats at accredited hospitals: DNB (three years) and the two-year NBE diploma." },
      category_title: { label: "Category heading — {year}", value: "All India Quota seats by category, {year}" },
      category_intro: {
        label: "Category line",
        value: "How the All India Quota's seats are reserved between the categories, as MCC's matrix lists them.",
        long: true,
      },
      branch_title: { label: "Branch heading", value: "Seats by branch" },
      branch_intro: {
        label: "Branch line",
        value: "Every MD, MS, diploma and DNB course in the matrix, largest first. Open a branch for how it filled in each quota and category.",
        long: true,
      },
      state_title: { label: "State heading", value: "Seats by state" },
      state_intro: {
        label: "State line",
        value: "Where the seats are. These are only the seats MCC fills, so a state's own quota seats come on top.",
        long: true,
      },
      rounds_title: { label: "Rounds heading", value: "How many seats changed hands in each round" },
      rounds_intro: {
        label: "Rounds line",
        value:
          "From MCC's published results. A fresh allotment is a candidate with no seat before that round. An upgrade is a candidate who already held a seat and moved to one they ranked higher.",
        long: true,
      },
      rounds_takeaway: {
        label: "Rounds takeaway — {upgraded}, {year}",
        value:
          "{upgraded} candidates moved to a better seat in later rounds of the {year} counselling. Deciding whether to float or freeze a seat matters, so plan it before round 1.",
        long: true,
      },
      faq1_q: { label: "Question 1 — {year}", value: "How many seats are in the NEET PG {year} seat matrix?" },
      faq1_a: {
        label: "Answer 1 — {total}, {aiq}, {deemed}, {central}, {dnb}, {year}",
        value:
          "MCC's {year} seat matrix lists {total} seats: {aiq} in the All India Quota, {deemed} at deemed universities, {central} in the central universities' own quotas and {dnb} DNB and NBE diploma seats. State-quota seats are counted separately by each state.",
        long: true,
      },
      faq2_q: { label: "Question 2", value: "Does the MCC seat matrix include state quota seats?" },
      faq2_a: {
        label: "Answer 2",
        value:
          "No. MCC fills the All India Quota (half of a government college's MD/MS seats), deemed universities, the central universities' quotas and DNB. The other half of government seats, and private colleges' seats, go through each state's own counselling, which publishes its own seat matrix.",
        long: true,
      },
      faq3_q: { label: "Question 3", value: "Which branch has the most PG seats?" },
      faq3_a: {
        label: "Answer 3 — {top_branch}, {top_branch_seats}, {second_branch}, {second_branch_seats}",
        value:
          "In MCC's matrix, {top_branch} has the most seats ({top_branch_seats}), followed by {second_branch} ({second_branch_seats}). The branch table on this page lists every course.",
        long: true,
      },
      faq4_q: { label: "Question 4 — {year}", value: "How many seats are reserved for each category in NEET PG {year}?" },
      faq4_a: {
        label: "Answer 4 — {open}, {ews}, {obc}, {sc}, {st}",
        value:
          "MCC's All India Quota matrix lists {open} open, {ews} EWS, {obc} OBC, {sc} SC and {st} ST seats. The category table on this page shows each one's share.",
        long: true,
      },
      faq5_q: { label: "Question 5", value: "Do seats really move after round 1?" },
      faq5_a: {
        // {upgrade_year}: the latest counselling with a round 3 result (2026-11-20: the matrix year's round 3 was still to come,
        // and the answer said "0 in round 3").
        label: "Answer 5 — {upgrade_year}, {r2_upgraded}, {r3_upgraded}",
        value:
          "Yes. In MCC's {upgrade_year} results, {r2_upgraded} candidates were upgraded in round 2 and {r3_upgraded} in round 3. Every upgrade frees a seat for the next candidate, which is why later rounds can reach much further down the merit list.",
        was: [
          "Yes. In MCC's {year} results, {r2_upgraded} candidates were upgraded in round 2 and {r3_upgraded} in round 3. Every upgrade frees a seat for the next candidate, which is why later rounds can reach much further down the merit list.",
        ],
        long: true,
      },
      lead_title: { label: "Enquiry box heading", value: "Which of these seats should be on your list?" },
      lead_body: {
        label: "Enquiry box line",
        value: "A counsellor takes the seat matrix, your rank and your budget, and builds the choice list with you, in the order to fill it.",
        long: true,
      },
    },
  },
  "page.pg_bond.hero": {
    group: "Page: PG service bond",
    fields: hero({
      eyebrow: { label: "Hero eyebrow", value: "MD/MS · service bond" },
      title: { label: "Hero title", value: "PG medical bond," },
      accent: { label: "Hero title, coloured part", value: "state by state" },
      subtitle: {
        label: "Hero line — {official_states}, {session}",
        value:
          "Every state's own {session} rules for MD/MS seats: how long the government bond binds you, what not serving it costs, what leaving a seat costs round by round, and each private college's own bond. {official_states} states, read from their own notices.",
        long: true,
        was: [
          "How many years each state binds an MD/MS graduate to government service, what breaking that bond costs, and the penalty for leaving a seat once you have joined. Covers {colleges} colleges in {states} states.",
        ],
      },
      answer: {
        label: "Quick answer under the title — {official_states}, {years_range}, {top_bond}, {top_state}, {aiq_states}",
        value:
          "Official {session} rules for {official_states} states: a government-college bond runs {years_range} and costs up to {top_bond} ({top_state}) if you do not serve it, and {aiq_states} states bind All India Quota seats in their colleges too.",
        long: true,
        was: [
          "Official {session} rules for {official_states} states: a government-college bond runs {years_range} and costs up to {top_bond} ({top_state}) if you do not serve it, and {aiq_states} states bind All India Quota seats in their colleges too. Every figure links its notice.",
          "{govt_bonded} of {govt_colleges} government PG colleges bind MD/MS graduates to government service after the course, and not serving it costs a middle {penalty_median}. Leaving a seat once you have joined costs a middle {exit_median} where a penalty is listed. Every state is below.",
        ],
      },
      cta: { label: "Hero button", value: "Check your PG chances" },
      source: {
        label: "Source line — {session}, {as_of}",
        value:
          "From each state's own {session} bulletin, prospectus, orders or gazette, and each college's own notice, read on {as_of}. Where no such document gives a bond, no figure is quoted: ask for it in writing before you pay or sign.",
        long: true,
        was: [
          "From each state's own {session} bulletin, prospectus, orders or gazette, and each college's own notice, read on {as_of}. The few states not read yet are marked: their figures are as listed for the counselling, so confirm before you pay or sign.",
          "From each state's own {session} bulletin, prospectus, orders or gazette, and each college's own notice, read on {as_of}. Every figure links its document. The few states not read yet are marked: their figures are as listed for the counselling, so confirm before you pay or sign.",
          "As listed for the {year} counselling. This is not an official notice: confirm with the state's notice or the college before you pay a fee or sign a bond.",
          "As listed for the {year} counselling, compiled from counselling notices and college fee schedules by a third-party data service. This is not an official notice. Confirm with the state's notice or the college before you pay a fee or sign a bond.",
        ],
      },
      visual_title: { label: "Chart title", value: "Government-college bond, by state", was: ["Bond penalty on government seats"] },
      visual_caption: { label: "Chart caption", value: "Highest MD/MS amount if the service is not done", was: ["Middle penalty for not serving the bond"] },
    }),
  },
  "page.pg_bond.official": {
    group: "Page: PG service bond — official rules (2026-27)",
    fields: {
      states_title: { label: "Official table heading — {session}", value: "Official bond rules, state by state ({session})" },
      states_intro: {
        label: "Official table line — {session}",
        value:
          "Read from each state's own {session} bulletin, prospectus, orders or gazette. Open a state for every rule, the round-by-round seat-leaving terms and each private college's own bond.",
        long: true,
        was: [
          "Read from each state's own {session} bulletin, prospectus, orders or gazette. Open a state for every rule, the round-by-round seat-leaving terms and each private college's own bond, with each figure linked to its notice.",
        ],
      },
      sourced_note: {
        label: "The one line at the end of the bond pages — {as_of}",
        value:
          "Sourced from official updates: each state's own 2026-27 bulletins, orders and gazettes, MCC's bulletin and each college's own notices, read on {as_of}. Confirm the current version with the state or the college before you sign or pay.",
        long: true,
      },
      mcc_title: { label: "MCC box heading", value: "MCC's seats: All India Quota, deemed and central" },
      mcc_intro: {
        label: "MCC box line",
        value: "MCC sets no service bond of its own. What it does set is what leaving a seat costs, round by round, and the security deposit.",
        long: true,
      },
      other_title: {
        label: "Heading over the states not read yet",
        value: "Other states and union territories",
        was: ["Other states, as listed for the counselling"],
      },
      other_intro: {
        label: "Line over the states not read yet",
        value:
          "Their own 2026-27 bond documents are not ones we hold, so no bond figure is quoted for them here. A college's bond is set in the admission papers you sign: ask the college or the counselling authority in writing whether your seat carries one, for how many years and what it costs if you do not serve it. Our counsellors check it for your seat.",
        long: true,
        was: [
          "We have not read these states' own documents yet. These bond figures are as listed for the counselling, not an official notice: confirm with the state's notice or the college before you pay a fee or sign a bond. What leaving a seat costs here is not in an official 2026-27 document we hold, so ask the college or the counselling authority in writing.",
          "We have not read these states' own documents yet. These figures are as listed for the counselling, not an official notice: confirm with the state's notice or the college before you pay a fee or sign a bond.",
        ],
      },
      insight_states: { label: "Card: states with official rules", value: "States read from their own notices" },
      insight_top: { label: "Card: highest government bond", value: "Highest government-college bond" },
      insight_aiq: { label: "Card: states binding AIQ seats", value: "States whose bond binds AIQ seats" },
      insight_private: { label: "Card: private colleges read", value: "Private and deemed colleges read" },
      faq_states_q: { label: "Question: which states", value: "Which states have a PG service bond in {session}?" },
      faq_states_a: {
        label: "Answer — {bond_states}, {other_line}",
        value: "Read from their own {session} rules, these states bind government-college MD/MS graduates to service: {bond_states}. {other_line}",
        long: true,
      },
      faq_top_q: { label: "Question: highest", value: "Which state has the highest PG bond?" },
      faq_top_a: {
        label: "Answer — {top_list}",
        value: "By the highest MD/MS amount the state's own rules print: {top_list}. The amount is what you pay if you do not serve; each state's page prints it branch by branch where the rules do.",
        long: true,
      },
      faq_aiq_q: { label: "Question: AIQ seats", value: "Does the PG bond apply to All India Quota seats?" },
      faq_aiq_a: {
        label: "Answer — {aiq_list}",
        value:
          "MCC sets no service bond of its own. An All India Quota seat in a state's government college carries that state's bond where its rules say so: {aiq_list}. Elsewhere the state's rules do not say it; ask the college before you lock the seat.",
        long: true,
      },
      faq_private_q: { label: "Question: private colleges", value: "Do private medical colleges have a PG bond?" },
      faq_private_a: {
        label: "Answer — {read_colleges}, {own_colleges}",
        value:
          "Most do not set one of their own. Of the {read_colleges} private and deemed colleges whose own current PG documents we read, {own_colleges} print their own service bond. Some states' rules reach private seats too; each state's page says which.",
        long: true,
      },
      faq_leave_q: { label: "Question: leaving a seat", value: "What happens if I leave a PG seat after joining?" },
      faq_leave_a: {
        label: "Answer — {mcc_leave}",
        value: "It depends on the counselling and the round. On MCC's seats: {mcc_leave} Each state prints its own round-by-round terms on its page.",
        long: true,
      },
    },
  },
  "page.pg_state_round": {
    group: "Page: a state's NEET PG round (result, merit list, seat matrix)",
    fields: {
      eyebrow: { label: "Hero eyebrow — {state}, {year}", value: "{state} · State counselling {year}" },
      title: { label: "Hero title — {state}, {round}", value: "{state} NEET PG {round}" },
      accent_out: { label: "Hero title, coloured part, result out — {has} = what the page carries, {year}", value: "{has} {year}", was: ["result, merit list and seat matrix {year}"] },
      accent_wait: { label: "Hero title, coloured part, no result here yet — {has}, {year}", value: "counselling {year}: {has}", was: ["counselling {year}: schedule, seat matrix and result"] },
      subtitle_out: { label: "Hero line, result out — {authority}, {state}, {year}, {round}, {result_date}", value: "{authority} posted {state}'s NEET PG {year} {round} result on {result_date}. The official notices of the round listed here are each linked to the authority's own file.", long: true, was: ["{authority} posted {state}'s NEET PG {year} {round} result on {result_date}. Every official notice of the round is here, each linked to the authority's own file."] },
      subtitle_out_nodate: { label: "Hero line, result out, publication day not known — {authority}, {state}, {year}, {round}", value: "{authority} has posted {state}'s NEET PG {year} {round} result. The official notices of the round listed here are each linked to the authority's own file.", long: true },
      subtitle_wait: { label: "Hero line, no result notice here yet — {state}, {year}, {round}, {count}, {authority}", value: "{state}'s NEET PG {year} {round}: {count} from {authority}, each linked to the authority's own file. No result notice for this round is listed here yet.", long: true, was: ["{state}'s NEET PG {year} {round} is under way: {count} so far, the latest on {latest_date}. Each is linked to the authority's own file."] },
      subtitle_figures_only: { label: "Hero line, figures but no notice — {state}, {year}, {round}", value: "{state}'s NEET PG {year} {round} result in figures: the last rank admitted by quota, category and branch, from the authority's allotment list.", long: true },
      subtitle_figures: { label: "Added to the hero line when the result is loaded", value: "The result's figures follow: the last rank admitted by quota, category and branch.", long: true },
      subtitle_last: { label: "Added to the hero line when last year's round is shown — {last_year}, {round}", value: "{last_year}'s {round} is below for comparison.", long: true },
      source: { label: "Source line — {authority}", value: "Notices: {authority}'s own notices, as published. Figures: read from the authority's own lists, in All India Rank, counted only where three or more colleges admitted.", long: true, was: ["Notices: {authority}'s own site, as published. Figures: the authority's own lists, in All India Rank, counted only where three or more colleges admitted."] },
      cta: { label: "Hero button", value: "Check your PG chances" },
      tile_result: { label: "Tile: result", value: "Result" },
      tile_result_out: { label: "Tile: result out", value: "Out" },
      tile_result_hold: { label: "Tile: the authority has put the round on hold", value: "On hold" },
      tile_result_hold_note: { label: "Under that tile", value: "see the notice below" },
      tile_result_wait: { label: "Tile: no result notice here yet", value: "Not listed yet", was: ["Awaited"] },
      tile_notices: { label: "Tile: notices", value: "Official notices" },
      tile_last: { label: "Tile: last general seat", value: "Last general seat" },
      tile_branches: { label: "Tile: last year's branches — {last_year}", value: "{last_year} branch cut offs" },
      notices_title: { label: "Notices heading — {state}, {round}", value: "{state} {round}: official notices" },
      notices_intro: { label: "Notices line — {authority}", value: "From {authority}, newest first. Each opens the authority's own file or site; check there for anything newer.", long: true, was: ["Published by {authority}. The newest is first; each opens the authority's own file."] },
      figures_title: { label: "Figures heading — {state}, {round}, {year}", value: "{state} {round} result {year}, in figures" },
      figures_intro: { label: "Figures line — {printed}", value: "From the allotment list ({printed}). The last All India Rank admitted on open merit, counted only where three or more colleges admitted. In-service, PwD and sub-category seats are left out, and no single college's closing rank is shown.", long: true },
      quota_title: { label: "Table: by quota", value: "By quota, general category" },
      category_title: { label: "Table: by category — {quota}", value: "By category, {quota}" },
      branch_title: { label: "Table: by branch — {quota}", value: "By branch, {quota}, general category" },
      last_title: { label: "Last year heading — {state}, {round}, {last_year}", value: "{state} {round} in {last_year}: branch-wise cut off" },
      last_intro: { label: "Last year line — {state}, {last_year}, {quota}, {colleges}", value: "The same round last year, from {state}'s own results: {quota}, open category, the last All India Rank admitted in each branch across {colleges} colleges. A branch is listed only where three or more colleges admitted.", long: true },
      last_note: { label: "Under last year's table", value: "All India Rank of the last candidate admitted in that round. Where a state gives in-service candidates extra marks, that candidate may have been one of them.", long: true },
      next_title: { label: "What to do heading — {round}", value: "After {round}: what to check", was: ["After the {round} result: what to do"] },
      next_points: { label: "What to check, one per line: title | text", value: "Check the official list | Find your name and seat in the authority's own file above, not in a forwarded screenshot.\nFollow the dates in the notice | Each state sets its own reporting dates, documents and joining fee. They are in the authority's notice for the round.\nKnow what leaving costs | The service bond, the seat-leaving penalty and the deposit differ by state. Read the state's own rules before you join or resign.\nKeep the All India rounds in view | MCC's All India Quota, deemed-university and DNB seats run on MCC's own dates. Check MCC's schedule beside the state's.", long: true, was: ["Check the official list | Find your name and seat in the authority's own file above, not in a forwarded screenshot.\nReport by the date in the notice | Each state sets its own reporting dates, documents and the fee to pay at joining. Read the authority's notice for the round: a seat not joined by its last date is cancelled.\nKnow what leaving costs | The service bond, the seat-leaving penalty and the deposit differ by state and by round. Read them before you join or resign.\nKeep the All India rounds in view | MCC's All India Quota, deemed-university and DNB seats run on their own dates, and one candidate holds one seat at a time."] },
      faq_title: { label: "FAQ heading — {state}, {round}, {year}", value: "{state} NEET PG {round} {year}: questions" },
      faq_out_q: { label: "FAQ: is it out — {state}, {round}, {year}", value: "Is the {state} NEET PG {round} result {year} out?" },
      faq_out_a: { label: "…answer when out — {authority}, {result_date}, {result_title}", value: "Yes. {authority} posted it on {result_date}: “{result_title}”. The official file is linked on this page.", long: true },
      faq_out_nodate_a: { label: "…answer when out, publication day not known — {authority}, {result_title}", value: "Yes. {authority} has posted it: “{result_title}”. The official file is linked on this page.", long: true },
      faq_out_figures_a: { label: "…answer when the allotment list is loaded — {state}, {round}, {printed}", value: "Yes. {state}'s {round} allotment list is out ({printed}); what it shows is in the tables on this page.", long: true },
      faq_wait_a: { label: "…answer when no result notice is here — {round}, {latest_title}, {authority}", value: "No result notice for {round} is listed on this page yet. The latest notice here is “{latest_title}”. {authority} publishes the result on its own site: check there for anything newer.", long: true, was: ["Not yet. {authority} has not posted a {round} result so far; its latest notice for the round is “{latest_title}”, of {latest_date}. This page lists each notice as it is published."] },
      faq_where_q: { label: "FAQ: where to download — {state}, {round}", value: "Where can I download the {state} NEET PG {round} merit list and allotment list?" },
      faq_where_a: { label: "…answer — {authority}, {kinds}", value: "From {authority}'s own site. The files listed on this page for the round ({kinds}) each open the official link. Download only from the official link.", long: true, was: ["From {authority}'s own site. This page links each file the authority has published for the round: {kinds}. Download only from the official link."] },
      faq_cut_q: { label: "FAQ: this year's cut off — {state}, {round}, {year}", value: "What is the {state} NEET PG {round} cut off {year}?" },
      faq_cut_a: { label: "…answer — {quota}, {round}, {last}, {colleges}", value: "On {quota}, open merit, the last general-category seat of {round} went at All India Rank {last}, across {colleges} colleges. Category and branch figures are in the tables above. A single college's closing rank is not published here.", long: true },
      faq_last_q: { label: "FAQ: last year's cut off — {state}, {round}, {last_year}", value: "What was the {state} NEET PG {round} cut off in {last_year}?" },
      faq_last_a: { label: "…answer — {last_year}, {round}, {quota}, {top_branch}, {top_rank}, {deep_branch}, {deep_rank}, {n}", value: "In {last_year}'s {round}, on {quota} (open category), {top_branch} closed at All India Rank {top_rank} and {deep_branch} at {deep_rank}. All {n} branches are in the table above.", long: true },
      faq_matrix_q: { label: "FAQ: seat matrix — {state}, {round}", value: "Where is the {state} NEET PG {round} seat matrix?" },
      faq_matrix_a: { label: "…answer — {matrix_title}", value: "It is linked under the official notices above: “{matrix_title}”.", long: true, was: ["{authority} published it on {matrix_date}: “{matrix_title}”. It is linked under the official notices above."] },
      faq_next_q: { label: "FAQ: what next — {round}, {state}", value: "What should I do after {round} in {state}?", was: ["What happens after {round} in {state}?"] },
      faq_next_a: { label: "…answer — {authority}", value: "Follow {authority}'s notice for the round: it gives the reporting dates, the documents and the fee. What upgrading, resigning or leaving a seat involves is in the state's own bulletin and differs from state to state: read it, or ask a counsellor, before you decide.", long: true, was: ["Candidates who are allotted report to the college with their documents and the fee by the date in the authority's notice. Seats left vacant go to the next round. The rules on upgrading, resigning and the deposit are the state's own: read its bulletin, or ask a counsellor before you decide."] },
      // A page made ahead of the round's result (2026-11-26): the round before it is out, this one is not.
      accent_ahead: { label: "Hero title, coloured part, next round before its result — {has}, {year}", value: "result {year}: {has}" },
      subtitle_ahead: {
        label: "Hero line, next round before its result, no notice of its own yet — {state}, {year}, {round}, {prev_round}, {authority}",
        value: "{state}'s NEET PG {year} {round} follows its {prev_round}. No {round} result notice from {authority} is listed here yet.",
        long: true,
      },
      subtitle_when: { label: "Added to that hero line when MCC's schedule gives the states' window — {year}, {round}, {window}", value: "MCC's {year} schedule gives the states' {round} as {window}.", long: true },
      subtitle_compare: { label: "Added to that hero line when last year's two rounds are shown — {last_year}, {prev_round}, {round}", value: "Below: {last_year}'s {prev_round} and {round}, branch by branch.", long: true },
      tile_when: { label: "Tile: the states' window in MCC's schedule — {round}", value: "States' {round}" },
      tile_prev: { label: "Tile: the round before, last general seat — {prev_round}, {year}", value: "{prev_round} {year}, last general seat" },
      dates_title: { label: "Dates heading — {state}, {round}, {year}", value: "{state} NEET PG {round} {year}: dates" },
      dates_intro: {
        label: "Dates line — {year}, {state}, {round}, {authority}",
        value: "MCC's {year} counselling schedule sets the window for the All India Quota rounds and for the states' rounds. {state}'s own {round} dates are the ones in {authority}'s notice for the round.",
        long: true,
      },
      dates_state_window: { label: "Dates row: the states' window — {round}", value: "States' {round} (state quota)" },
      dates_state_join: { label: "Dates row: last day to join", value: "Last day to join a state-quota seat" },
      dates_aiq: { label: "Dates row: MCC's own round — {round}", value: "MCC's {round} (All India Quota)" },
      dates_source: { label: "Dates source link — {year}", value: "MCC's {year} schedule for the All India and state quota rounds (official PDF)" },
      prev_title: { label: "The round before, heading — {state}, {prev_round}, {year}", value: "{state} {prev_round} {year} in figures" },
      prev_intro: {
        label: "The round before, line — {state}, {prev_round}, {prev_printed}",
        value: "From {state}'s {prev_round} allotment list ({prev_printed}): the last All India Rank admitted on open merit, general category, by quota, counted only where three or more colleges admitted.",
        long: true,
      },
      prev_link: { label: "Link to the round before — {state}, {prev_round}, {year}", value: "{state} NEET PG {prev_round} {year}: every table →" },
      compare_title: { label: "Last year's two rounds, heading — {state}, {round}, {last_year}, {prev_round}", value: "{state} {round} in {last_year}, beside {prev_round}" },
      compare_intro: {
        label: "…line, with this year's round before — {quota}, {last_year}, {prev_round}, {round}, {year}",
        value: "{quota}, open category: the last All India Rank admitted in each branch in {last_year}'s {prev_round} and {round}, and in {prev_round} {year}. A branch is listed only where three or more colleges admitted.",
        long: true,
      },
      compare_intro_last: {
        label: "…line, last year only — {quota}, {last_year}, {prev_round}, {round}",
        value: "{quota}, open category: the last All India Rank admitted in each branch in {last_year}'s {prev_round} and {round}. A branch is listed only where three or more colleges admitted.",
        long: true,
      },
      compare_note: {
        label: "Under that table",
        value: "Past rounds, not a forecast. Which colleges and seats a round fills changes its last rank admitted, so a later round can close below or above the one before it. Where a state gives in-service candidates extra marks, the last candidate admitted may have been one of them.",
        long: true,
      },
      faq_ahead_a: {
        label: "FAQ: is it out — answer before any notice of the round — {round}, {authority}",
        value: "Not on this page yet: no {round} result notice from {authority} is listed here. {authority} publishes it on its own site; check there for anything newer.",
        long: true,
      },
      faq_when_q: { label: "FAQ: when is the result — {state}, {round}, {year}", value: "When will the {state} NEET PG {round} result {year} come?" },
      faq_when_a: {
        label: "…answer with MCC's window and joining date — {authority}, {year}, {round}, {window}, {join}",
        value: "{authority} sets the date in its notice for the round. MCC's {year} schedule gives the states' {round} as {window}, with joining by {join}; a state can run later than that. No {round} result notice is listed here yet.",
        long: true,
      },
      faq_when_nojoin_a: {
        label: "…answer with MCC's window only — {authority}, {year}, {round}, {window}",
        value: "{authority} sets the date in its notice for the round. MCC's {year} schedule gives the states' {round} as {window}; a state can run later than that. No {round} result notice is listed here yet.",
        long: true,
      },
      faq_when_nodate_a: {
        label: "…answer with no schedule — {authority}, {round}",
        value: "{authority} sets the date in its notice for the round. No {round} result notice is listed here yet; the notices are added to this page as {authority} posts them.",
        long: true,
      },
      faq_move_q: { label: "FAQ: last year's two rounds — {state}, {prev_round}, {round}, {last_year}", value: "What was the {state} NEET PG {prev_round} and {round} cut off in {last_year}?" },
      faq_move_a: {
        label: "…answer — {quota}, {move_branch}, {move_from}, {move_to}, {last_year}, {prev_round}, {round}",
        value: "On {quota} (open category), the last general seat in {move_branch} went at All India Rank {move_from} in {last_year}'s {prev_round} and {move_to} in its {round}. Every branch is in the table above.",
        long: true,
      },
      rounds_line: { label: "On the state's pages, before its round links — {state}, {year}", value: "{state} NEET PG {year}, round by round:" },
      hub_title: { label: "On MCC's round page: the states heading — {round}, {year}", value: "{round} in the states, {year}" },
      other_rounds_title: { label: "Other rounds heading — {state}", value: "{state}: other rounds" },
      newer_out: { label: "Under the hero of an earlier round, a later round's result is out — {state}, {newer_round}", value: "{state}'s NEET PG {newer_round} result is out." },
      newer_next: { label: "Under the hero of an earlier round, the next round is coming — {state}, {newer_round}", value: "Next in {state}: {newer_round}." },
      newer_link: { label: "The link to that round — {state}, {newer_round}, {year}", value: "{state} NEET PG {newer_round} {year}" },
      other_states_title: { label: "Other states heading — {round}", value: "{round} in other states" },
      links_title: { label: "Links heading — {state}", value: "More on NEET PG in {state}" },
      lead_title: { label: "Enquiry heading — {state}, {round}", value: "Plan your next move after {state}'s {round}" },
      lead_body: { label: "Enquiry line", value: "Join, upgrade or wait for the next round: a counsellor reads your rank against the state's and MCC's rounds with you.", long: true },
      hub_intro: { label: "On MCC's round page: the states line — {round}", value: "Each state's counselling authority runs its own rounds for the state-quota seats, on its own dates. Its notices and result for {round}, state by state.", long: true, was: ["Each state runs its own {round} for its state-quota seats, on its own dates. The state authority's notices and result, state by state."] },
    },
  },
  "page.pg_cut_reduction": {
    group: "Page: NEET PG cut off reduction",
    fields: {
      eyebrow: { label: "Hero eyebrow — {session}", value: "NBEMS · {session} session" },
      title: { label: "Hero title", value: "NEET PG cut off reduction" },
      accent_wait: {
        label: "Hero title, coloured part, no reduction notice listed — {year}, {session}",
        value: "{year}: will it be reduced? Latest on the revised cut off and percentile",
        was: ["{year}: qualifying percentile, {session} session"],
      },
      accent_out: { label: "Hero title, coloured part, a reduction notice is listed — {year}, {session}", value: "{year}: revised qualifying percentile, {session} session" },
      subtitle_wait: {
        label: "Hero line, no reduction notice listed — {year}, {gen}, {gen_pct}, {pwd}, {res}, {out_of}, {prev_year}, {prev_date}",
        value:
          "No NEET PG {year} percentile reduction or revised cut off is listed here yet. The cut off declared with the result stands: {gen} marks for General/EWS ({gen_pct} percentile), {pwd} for General PwBD and {res} for SC/ST/OBC, out of {out_of}. In {prev_year}, NBEMS lowered it on {prev_date}, for round 3 of the counselling — that change is below.",
        long: true,
        was: ["No notice lowering the NEET PG {year} qualifying percentile is listed here yet. The cut off declared with the result stands: {gen} marks for General/EWS ({gen_pct} percentile), {pwd} for General PwBD and {res} for SC/ST/OBC, out of {out_of}. In {prev_year}, NBEMS lowered it on {prev_date}, for round 3 of the counselling — that change is below."],
      },
      // 2026-12-05: MCC's Notice No. 15 (03.12.2026) said no decision to reduce the percentile had been taken and called the
      // reduction news fake. While such an advisory is the year's latest word and NBEMS has lowered nothing, the page says so.
      subtitle_denied: {
        label: "Hero line, MCC/NBEMS has denied a reduction — {year}, {adv_by}, {adv_date}, {gen}, {gen_pct}, {pwd}, {res}, {out_of}, {prev_year}, {prev_date}",
        value:
          "Not yet: there is no revised cut off for NEET PG {year}. On {adv_date} {adv_by} said no decision to reduce the NEET PG {year} counselling percentile has been taken so far, and called the reduction news going round fake. The cut off declared with the result stands: {gen} marks for General/EWS ({gen_pct} percentile), {pwd} for General PwBD and {res} for SC/ST/OBC, out of {out_of}. In {prev_year}, NBEMS lowered it on {prev_date}, for round 3.",
        long: true,
        was: ["Not yet. On {adv_date} {adv_by} said no decision to reduce the NEET PG {year} counselling percentile has been taken so far, and called the reduction news going round fake. The cut off declared with the result stands: {gen} marks for General/EWS ({gen_pct} percentile), {pwd} for General PwBD and {res} for SC/ST/OBC, out of {out_of}. In {prev_year}, NBEMS lowered it on {prev_date}, for round 3."],
      },
      tile_status_denied: { label: "Tile: denied for now", value: "Not yet" },
      seo_description_denied: {
        label:
          "Search description while no reduction is decided, up to 160 characters (empty = written from the notices) — {year}, {gen}, {res}, {out_of}",
        value: "",
        long: true,
      },
      status_denied: {
        label: "Status line, MCC/NBEMS has denied a reduction — {year}, {adv_by}, {adv_date}, {adv_title}, {prev_year}",
        value:
          "Not yet. On {adv_date} {adv_by} posted “{adv_title}”: no decision to reduce the percentile for NEET PG {year} counselling has been taken by the competent authority so far, the news going round is fake, and candidates should not decide anything on social media rumours. A reduction is the Health Ministry's decision and NBEMS notifies it. It was lowered for every NEET PG from 2021 to {prev_year}, each time after counselling had begun, so this page shows NBEMS's notice the day it is posted.",
        long: true,
      },
      latest_title: { label: "Latest updates — heading — {year}", value: "NEET PG {year} cut off reduction: latest updates" },
      latest_intro: {
        label: "…line — {year}",
        long: true,
        value:
          "MCC's and NBEMS's own notices on the {year} counselling, newest first, each linked to the official file. A {year} reduction, when NBEMS posts one, goes at the top of this list.",
      },
      latest_lines: {
        label:
          "Latest updates — what a notice says, one per line \"YYYY-MM-DD | what it says | official or news link\". A line whose link is a notice already listed explains that notice; any other line is listed by its date. Lines older than six weeks are not shown.",
        long: true,
        value: [
          "2026-12-10 | MCC's PG page says choice filling is available now. MCC has posted no last date for it and no new Round 3 schedule with it. | https://mcc.nic.in/choice-filling-is-available-now/",
          "2026-12-07 | The resignation window for Round 1 and Round 2 seats was extended from 12 noon to 6 PM on 7 Dec 2026. | https://mcc.nic.in/the-resignation-for-round-1-and-round-2-of-pg-2026-further-extended-till-600-pm-07-12-2026/",
          "2026-12-04 | Round 3 was put on hold while MCC reopened the resignation of Round 1 and Round 2 seats, from 5 PM on 4 Dec to 12 noon on 7 Dec 2026, after the Delhi High Court's order of 3 Dec; the counselling was to resume once the window closed (MCC Notice No. 16). | https://cdnbbsr.s3waas.gov.in/s3e0f7a4d0ef9b84b83b693bbf3feb8e6e/uploads/2026/12/20261204391808519.pdf",
          "2026-12-03 | MCC Notice No. 15: no decision on percentile reduction in PG Counselling 2026 has been taken by the competent authority so far; the reduction news in the public domain is fake. MCC hosts no website other than mcc.nic.in. | https://cdnbbsr.s3waas.gov.in/s3e0f7a4d0ef9b84b83b693bbf3feb8e6e/uploads/2026/12/202612031818184912.pdf",
          "2026-12-02 | The Supreme Court heard the plea against NEET PG 2025's cut off reduction (Justices P.S. Narasimha and Alok Aradhe) and said it will issue directions to stop recurring litigation rather than deliver a judgment, as Medical Dialogues reported. | https://medicaldialogues.in/news/education/medical-admissions/over-31000-seats-still-vacant-will-cut-off-be-reduced-for-neet-pg-counselling-2026-184431",
          "2026-11-30 | MCC's Round 3 seat lists: 10,382 seats on the clear vacancy list, and 21,095 on the virtual vacancy list (seats that open only if the candidates holding them upgrade or leave). | https://cdnbbsr.s3waas.gov.in/s3e0f7a4d0ef9b84b83b693bbf3feb8e6e/uploads/2026/11/20261130492821281.pdf",
        ].join("\n"),
        was: [[
          "2026-12-04 | Round 3 is on hold while MCC reopens the resignation of Round 1 and Round 2 seats, from 5 PM on 4 Dec to 12 noon on 7 Dec 2026, after the Delhi High Court's order of 3 Dec; the counselling resumes once the resignation window closes (MCC Notice No. 16). | https://cdnbbsr.s3waas.gov.in/s3e0f7a4d0ef9b84b83b693bbf3feb8e6e/uploads/2026/12/20261204391808519.pdf",
          "2026-12-03 | MCC Notice No. 15: no decision on percentile reduction in PG Counselling 2026 has been taken by the competent authority so far; the reduction news in the public domain is fake. MCC hosts no website other than mcc.nic.in. | https://cdnbbsr.s3waas.gov.in/s3e0f7a4d0ef9b84b83b693bbf3feb8e6e/uploads/2026/12/202612031818184912.pdf",
          "2026-12-02 | The Supreme Court heard the plea against NEET PG 2025's cut off reduction (Justices P.S. Narasimha and Alok Aradhe) and said it will issue directions to stop recurring litigation rather than deliver a judgment, as Medical Dialogues reported. | https://medicaldialogues.in/news/education/medical-admissions/over-31000-seats-still-vacant-will-cut-off-be-reduced-for-neet-pg-counselling-2026-184431",
          "2026-11-30 | MCC's Round 3 seat lists: 10,382 seats on the clear vacancy list, and 21,095 on the virtual vacancy list (seats that open only if the candidates holding them upgrade or leave). | https://cdnbbsr.s3waas.gov.in/s3e0f7a4d0ef9b84b83b693bbf3feb8e6e/uploads/2026/11/20261130492821281.pdf",
        ].join("\n")],
      },
      subtitle_out: {
        label: "Hero line, a reduction notice is listed — {notice_by}, {notice_title}, {notice_date}",
        value: "{notice_by} has posted “{notice_title}” ({notice_date}). It is linked below, beside the cut off declared with the result.",
        long: true,
      },
      source: {
        label: "Source line",
        value: "From NBEMS's own notices and NEET PG result, and the counselling authorities' notices as published. Counts of candidates are read from NBEMS's published scores and ranks.",
        long: true,
      },
      cta: { label: "Hero button", value: "Check your PG chances" },
      tile_status: { label: "Tile: reduction — {year}", value: "{year} reduction notice" },
      tile_status_wait: { label: "Tile: none listed", value: "Not listed yet" },
      tile_status_out: { label: "Tile: listed", value: "Posted" },
      tile_cur: { label: "Tile: this year's cut off — {year}", value: "{year} qualifying cut off" },
      tile_prev: { label: "Tile: last year lowered to — {prev_year}", value: "{prev_year}: lowered to" },
      tile_more: { label: "Tile: more candidates — {prev_year}", value: "{prev_year}: more eligible" },
      status_title: {
        label: "Status heading, none listed — {year} (the search as typed: “will neet pg 2026 cut off be reduced”)",
        value: "Will the NEET PG {year} cut off be reduced?",
        was: ["Has the NEET PG {year} cut off been reduced?"],
      },
      status_title_out: { label: "Status heading, a notice is listed — {year}", value: "Has the NEET PG {year} cut off been reduced?" },
      status_wait: {
        label: "Status line, none listed — {year}",
        value:
          "Not yet: no NBEMS notice lowering it is listed so far. The Health Ministry decides a reduction and NBEMS notifies it. It was lowered for every NEET PG from 2021 to {prev_year}, each time after counselling had begun, so whether it comes for {year} is known only from NBEMS's notice. This page shows that notice when it is posted.",
        long: true,
        was: [
          "Not by any notice listed here so far. A reduction is the Health Ministry's decision and NBEMS notifies it on natboard.edu.in; this page lists NBEMS's or MCC's notice when it appears in their notice lists, and does not forecast one.",
        ],
      },
      status_out: {
        label: "Status line, listed — {notice_by}, {notice_date}",
        value: "Yes, by the notice below ({notice_by}, {notice_date}). Read the notice itself for the revised scores and the round it applies to.",
        long: true,
      },
      states_title: { label: "Heading over the states' notices", value: "What the counselling authorities posted after it" },
      cur_title: {
        label: "This year's cut off heading — {year}",
        value: "NEET PG {year} qualifying cut off: as declared, and revised if NBEMS lowers it",
        was: ["NEET PG {year} qualifying cut off, as declared with the result"],
      },
      cur_intro: {
        label: "…line — {date}, {year}",
        value:
          "From NBEMS's result notice of {date}. Qualifying makes a candidate eligible to take part in counselling; it is not a seat. “Candidates at or above” counts the ranks at that score in NBEMS's published NEET PG {year} result.",
        long: true,
      },
      cur_note: { label: "Under this year's table", value: "The percentiles are the minimum qualifying criteria in NBEMS's information bulletin.", long: true },
      prev_title: {
        label: "Last year heading — {prev_year}",
        value: "NEET PG {prev_year} percentile reduction: how the cut off was lowered",
        was: ["NEET PG {prev_year}: how the cut off was lowered"],
      },
      prev_intro: {
        label: "…line — {prev_year}, {prev_date}",
        value:
          "NBEMS's notice of {prev_date} lowered the minimum qualifying percentile for the third round of the {prev_year} counselling, on the Health Ministry's direction. The ranks published with the result did not change.",
        long: true,
      },
      prev_note: {
        label: "Under last year's tables — {prev_year}, {p_gen_from}, {p_gen_to}, {p_reach_from}, {p_reach_to}, {p_more}",
        value:
          "General/EWS: {p_reach_from} candidates scored {p_gen_from} or more; {p_reach_to} scored {p_gen_to} or more — {p_more} more on the General/EWS criteria. Candidates at or above counts every category's ranks together.",
        long: true,
      },
      mds_title: { label: "NEET MDS heading — {year}, {mds_date}", value: "NEET MDS {year}: lowered on {mds_date}" },
      mds_intro: {
        label: "…line — {year}",
        value: "For dental PG (MDS), NBEMS lowered the NEET MDS {year} qualifying percentiles. That notice is for MDS only; it does not change NEET PG.",
        long: true,
      },
      earlier_title: { label: "Earlier notices heading", value: "Earlier NBEMS notices lowering the NEET PG cut off" },
      earlier_intro: {
        label: "…line",
        value:
          "As NBEMS's notice list reads in our notice feed. Not every year's notice is in it: 2023's (lowered to zero percentile, September 2023) and 2024's (lowered to the 5th percentile, February 2025) are on NBEMS's own notice board on natboard.edu.in.",
        long: true,
        was: ["As NBEMS's notice list reads in our notice feed. Not every year's notice is in it; NBEMS's own notice board on natboard.edu.in has them all."],
      },
      lead_title: { label: "Enquiry heading", value: "Just below the cut off, or just above it?" },
      lead_body: {
        label: "Enquiry line",
        value: "A counsellor reads your score and rank against MCC's and the states' rounds, and plans what to do if the cut off moves — or if it does not.",
        long: true,
      },
      faq_title: { label: "FAQ heading — {year}", value: "NEET PG cut off reduction {year}: questions" },
      faq_will_q: { label: "FAQ: will it be reduced — {year}", value: "Will the NEET PG {year} cut off be reduced?" },
      faq_will_a: {
        label: "…answer, none listed — {prev_year}, {prev_date}",
        value:
          "No notice lowering it is listed here yet. A reduction is decided by the Health Ministry and notified by NBEMS. It was lowered for every NEET PG from 2021 to {prev_year}; in {prev_year} after two rounds of counselling, by NBEMS's notice of {prev_date}, for round 3. Whether it happens this year is not known until NBEMS posts a notice.",
        long: true,
        was: [
          "No notice lowering it is listed here yet. A reduction is decided by the Health Ministry and notified by NBEMS. In {prev_year} it was lowered after two rounds of counselling, by NBEMS's notice of {prev_date}, for round 3; whether it happens this year is not known until NBEMS posts a notice.",
        ],
      },
      faq_will_denied_a: {
        label: "…answer, MCC/NBEMS has denied it for now — {year}, {adv_by}, {adv_date}, {prev_year}, {prev_date}",
        long: true,
        value:
          "Not so far. On {adv_date} {adv_by} said no decision to reduce the percentile for NEET PG {year} counselling has been taken by the competent authority, and called the reduction news going round fake. A reduction is decided by the Health Ministry and notified by NBEMS. It was lowered for every NEET PG from 2021 to {prev_year}; in {prev_year} after two rounds of counselling, by NBEMS's notice of {prev_date}, for round 3. Whether it happens this year is known only from NBEMS's notice.",
      },
      faq_revised_q: { label: "FAQ: revised cut off — {year}", value: "What is the NEET PG {year} revised cut off?" },
      faq_revised_a: {
        label: "…answer, none listed — {year}, {date}, {gen}, {pwd}, {res}, {out_of}",
        long: true,
        value:
          "There is none yet: no notice revising the NEET PG {year} cut off is listed here. The cut off in force is the one NBEMS declared with the result on {date}: {gen} marks for General/EWS, {pwd} for General PwBD and {res} for SC/ST/OBC, out of {out_of}. When NBEMS posts revised marks, they go on this page beside these.",
      },
      faq_spot_q: { label: "FAQ: spotting a fake notice", value: "How do I check whether a NEET PG cut off reduction notice is real?" },
      faq_spot_a: {
        label: "…answer",
        long: true,
        value:
          "Open natboard.edu.in and look for it in NBEMS's own list of notices. NBEMS's earlier notices name the exam year and give the revised percentile and marks for each category. MCC says it hosts no website other than mcc.nic.in, so a lookalike address is not MCC's. Do not register, pay or give up a seat on the strength of a screenshot or a forwarded PDF.",
      },
      faq_gap_q: { label: "FAQ: how long after the result", value: "How long after the result was the NEET PG cut off reduced in earlier years?" },
      faq_gap_a: {
        label: "…answer (NBEMS's dates) — {year}, {date}",
        long: true,
        value:
          "NEET PG 2025: 147 days, from the result on 19 August 2025 to the notice of 13 January 2026. NEET PG 2024: lowered first in January 2025 and again on 25 February 2025, 186 days after the result of 23 August 2024. NEET PG 2023: 190 days, from 14 March to 20 September 2023. The NEET PG {year} result came on {date}. This is the record of earlier years, not a forecast for {year}.",
      },
      faq_committee_q: { label: "FAQ: expert committee (blank answer hides it) — {year}", value: "What has the expert committee said about reducing the NEET PG cut off?" },
      faq_committee_a: {
        label: "…answer — {year}",
        long: true,
        value:
          "The Union government's expert committee has said qualifying cut offs should not be lowered only to fill vacant seats, as Medical Dialogues reported on 2 December 2026. That is the committee's view, not a decision on NEET PG {year}: the cut off changes only when NBEMS posts a notice.",
      },
      faq_fake_q: { label: "FAQ: is the reduction news true — {year}", value: "Is the NEET PG {year} cut off reduction news true?" },
      faq_fake_a: {
        label: "…answer — {year}, {adv_by}, {adv_date}, {adv_title}",
        long: true,
        value:
          "Not as of {adv_date}: {adv_by}'s notice “{adv_title}” says no decision on percentile reduction in NEET PG {year} counselling has been taken so far and calls the news going round fake. Trust only notices on natboard.edu.in (NBEMS) and mcc.nic.in (MCC); a screenshot or a forwarded PDF is not a notice. This page links NBEMS's notice the day it is posted.",
      },
      faq_vacant_q: { label: "FAQ: vacant seats — {year} (blank answer hides it)", value: "How many NEET PG {year} seats are vacant before round 3?" },
      faq_vacant_a: {
        label: "…answer (MCC's round 3 lists; blank hides the question) — {vac_on}, {vac_clear}, {vac_virtual}",
        long: true,
        value:
          "MCC's Round 3 seat lists of {vac_on} have {vac_clear} seats on the clear vacancy list and {vac_virtual} on the virtual vacancy list. Virtual vacancies are seats held by candidates that open only if those candidates upgrade or leave, so the two are not one count of empty seats. Vacant seats were the reason given for earlier reductions, but a reduction comes only by NBEMS's notice.",
        was: [
          "MCC's Round 3 seat lists of 30 Nov 2026 have 10,382 seats on the clear vacancy list and 21,095 on the virtual vacancy list. Virtual vacancies are seats held by candidates that open only if those candidates upgrade or leave, so the two are not one count of empty seats. Vacant seats were the reason given for earlier reductions, but a reduction comes only by NBEMS's notice.",
        ],
      },
      pct_title: {
        label: "Percentile to marks — heading — {year}",
        value: "NEET PG {year} percentile to marks: every percentile in marks and All India Rank",
      },
      pct_intro: {
        label: "…line — {year}, {ranked}, {gen}, {pwd}, {res}, {prev_year}, {p_gen_to}, {p_pwd_to}, {p_res_to}",
        long: true,
        value:
          "NBEMS declares the qualifying cut off as a percentile and prints it as marks. Worked out from NBEMS's own {year} result ({ranked} candidates ranked): the lowest score at each percentile, and the last All India Rank at that score — which is also how many candidates scored at or above it. The same arithmetic gives back every cut off NBEMS has printed — {gen}, {pwd} and {res} for {year}, and the lowered {p_gen_to}, {p_pwd_to} and {p_res_to} for {prev_year} — so you can check it. It translates the result; it is not a forecast of any reduction.",
      },
      pct_note: {
        label: "…small print under the tables",
        long: true,
        value:
          "A score's percentile is the share of candidates who scored the same or less; the cut off at a percentile is the lowest score whose share reaches it. Candidates on the same score share a rank range, so the AIR shown is the last rank at that score.",
      },
      pct_declared: { label: "…row label: a declared cut off — {cat}", value: "cut off, {cat}" },
      pct_lowered: { label: "…row label: a lowered cut off — {cat}, {when}", value: "lowered to, {cat} ({when})" },
      faq_pct_how_q: { label: "FAQ: how is the percentile calculated", value: "How is the NEET PG percentile calculated?" },
      faq_pct_how_a: {
        label: "…answer — {year}, {gen}, {gen_share}, {ranked}",
        long: true,
        value:
          "As the share of candidates who scored the same or less. In NBEMS's {year} result, {gen} marks is the 50th percentile because {gen_share}% of the {ranked} ranked candidates scored {gen} or less. NBEMS sets the qualifying cut off at a percentile and prints the lowest score that reaches it; the table on this page gives every percentile from the 50th to the 0th in marks and rank.",
      },
      faq_pct_low_q: { label: "FAQ: low percentiles in marks — {year}", value: "What is the 7th, 5th and 0th percentile in NEET PG {year} marks?" },
      faq_pct_low_a: {
        label: "…answer — {year}, {pct7}, {pct7_rank}, {pct5}, {pct0}, {out_of}, {prev_year}, {p_gen_pct_to}, {p_gen_to}, {p_out_of}",
        long: true,
        value:
          "In NBEMS's {year} result the 7th percentile is {pct7} marks out of {out_of} (every candidate up to AIR {pct7_rank}), the 5th percentile {pct5} marks, and the 0th percentile the lowest score, {pct0}. {prev_year}'s General/EWS cut off was lowered to the {p_gen_pct_to} percentile ({p_gen_to}/{p_out_of}). This is arithmetic on the result, not a forecast: whether {year}'s cut off is lowered, and how far, is known only from NBEMS's notice.",
      },
      faq_rankbased_q: { label: "FAQ: rank-based system (blank answer hides it)", value: "Will NEET PG move from a percentile cut off to a rank-based system?" },
      faq_rankbased_a: {
        label: "…answer — {year}",
        long: true,
        value:
          "It has been proposed, not brought in. On 3 November 2026 the Centre told the Supreme Court that a 12-member expert committee recommends a rank-based merit system for NEET PG and NEET SS in place of percentile cut offs, and that the NMC has approved the shift in principle, with the regulations still to be drafted (LiveLaw, Medical Dialogues). The court gave the petitioners time to respond. Until a regulation is notified, {year} counselling runs on the percentile cut off NBEMS declared.",
      },
      vac_title: { label: "Round 3 vacant seats — heading — {year}, {vac_clear}", value: "NEET PG {year} Round 3 vacant seats, branch wise: {vac_clear} clear vacancies" },
      vac_intro: {
        label: "…line — {vac_on}, {vac_clear}, {vac_colleges}, {vac_virtual}",
        long: true,
        value:
          "From MCC's Round 3 lists of {vac_on}: {vac_clear} clear vacancies — seats nobody holds — at {vac_colleges} colleges, and {vac_virtual} virtual vacancies — seats that open only if the candidate holding them upgrades or leaves. Counted branch by branch, quota by quota and state by state from MCC's own lists, which add up to the totals MCC prints. MCC can revise the lists before the Round 3 allotment.",
      },
      vac_tile_clear: { label: "…tile: clear", value: "Clear vacancies" },
      vac_tile_virtual: { label: "…tile: virtual", value: "Virtual vacancies" },
      vac_tile_clinical: { label: "…tile: clinical MD/MS", value: "Clinical MD/MS, clear" },
      vac_tile_colleges: { label: "…tile: colleges", value: "Colleges with a clear vacancy" },
      vac_branch_title: { label: "…branch table heading", value: "Vacant seats by branch" },
      vac_quota_title: { label: "…quota table heading", value: "Clear vacancies by seat type" },
      vac_state_title: { label: "…state table heading", value: "Clear vacancies by state (top 12)" },
      vac_cat_title: { label: "…category table heading", value: "Clear vacancies by category" },
      vac_note: {
        label: "…small print — {vac_on}",
        long: true,
        value:
          "Seat counts only, from MCC's Round 3 clear and virtual vacancy lists of {vac_on}. A vacant seat is open to any eligible candidate in merit order; which seats a given rank can reach, and in what order to fill them, is the counselling work.",
      },
      faq_vac_branch_q: { label: "FAQ: which branches are vacant — {year}", value: "Which branches have vacant seats in NEET PG {year} Round 3?" },
      faq_vac_branch_a: {
        label: "…answer — {vac_on}, {vac_top}, {vac_clinical}, {vac_clear}, {vac_aiq}, {vac_paid}, {vac_dnb}",
        long: true,
        value:
          "In MCC's Round 3 clear vacancy list of {vac_on}, the most seats are in {vac_top}. {vac_clinical} of the {vac_clear} clear vacancies are clinical MD/MS seats. By seat type: {vac_aiq} All India Quota, {vac_paid} deemed universities' paid seats and {vac_dnb} DNB.",
      },
      faq_will_out_a: {
        label: "…answer, listed — {notice_by}, {notice_title}, {notice_date}",
        value: "{notice_by} has posted “{notice_title}” ({notice_date}). The notice is linked on this page; it gives the revised scores and the round they apply to.",
        long: true,
      },
      faq_what_q: { label: "FAQ: this year's cut off — {year}", value: "What is the NEET PG {year} qualifying cut off?" },
      faq_what_a: {
        label: "…answer — {gen}, {gen_pct}, {pwd}, {pwd_pct}, {res}, {res_pct}, {out_of}, {date}",
        value:
          "{gen} marks for General/EWS ({gen_pct} percentile), {pwd} for General PwBD ({pwd_pct}) and {res} for SC/ST/OBC including their PwBD ({res_pct}), out of {out_of}, as NBEMS declared with the result on {date}.",
        long: true,
      },
      faq_prev_q: { label: "FAQ: last year's reduction — {prev_year}", value: "How much was the NEET PG {prev_year} cut off reduced?" },
      faq_prev_a: {
        label: "…answer — {p_gen_from}, {p_gen_to}, {p_gen_pct_from}, {p_gen_pct_to}, {p_pwd_from}, {p_pwd_to}, {p_res_from}, {p_res_to}, {p_out_of}, {prev_date}, {p_more}",
        value:
          "General/EWS from {p_gen_from} to {p_gen_to} marks ({p_gen_pct_from} to {p_gen_pct_to} percentile), General PwBD from {p_pwd_from} to {p_pwd_to}, SC/ST/OBC from {p_res_from} to {p_res_to}, out of {p_out_of}, by NBEMS's notice of {prev_date}. {p_more} more candidates scored at or above the lowered General/EWS cut off than the original.",
        long: true,
      },
      faq_rank_q: { label: "FAQ: does it change the rank", value: "Does a cut off reduction change my NEET PG rank?" },
      faq_rank_a: {
        label: "…answer — {prev_year}",
        value: "No. NBEMS's {prev_year} notice said there was no change in the rank published with the result. A reduction changes who is eligible to take part in counselling.",
        long: true,
      },
      faq_who_q: { label: "FAQ: who becomes eligible", value: "Who becomes eligible after a NEET PG cut off reduction?" },
      faq_who_a: {
        label: "…answer — {prev_year}",
        value:
          "Candidates whose score is at or above the lowered cut off for their category, subject to the bulletin's other eligibility conditions. In {prev_year} they took part from round 3, registering on MCC's and the states' own dates.",
        long: true,
      },
      faq_mds_q: { label: "FAQ: NEET MDS — {year}", value: "Was the NEET MDS {year} cut off reduced?" },
      faq_mds_a: { label: "…answer — {year}, {mds_date}", value: "Yes. NBEMS lowered the NEET MDS {year} qualifying percentiles by its notice of {mds_date}. It applies to MDS (dental PG) only, not to NEET PG.", long: true },
      links_title: { label: "Links heading", value: "More on NEET PG cut off and counselling" },
      plan_eyebrow: { label: "Personal plan — eyebrow", value: "Personal plan · cut off reduction" },
      plan_title: { label: "Personal plan — heading", value: "Eligible after a reduction? Have your list ready before NBEMS's notice." },
      plan_intro: {
        label: "Personal plan — line",
        long: true,
        value:
          "Newly eligible candidates get their seats in the late rounds: round 3, the stray round and the states' later rounds. The window between the notice and choice locking is short, and the students who gain most are the ones whose choice list is ready before it opens.",
      },
      plan_points: {
        label:
          "Personal plan — points, one per line \"title | text\" — {after_seats}, {after_clinical}, {top_clinical}, {state_count}, {state_options}, {prev_year}, {years}, {students}",
        long: true,
        value: [
          "Specialists in the late rounds | {after_seats} seats in MCC's {prev_year} round 3 and stray round went to candidates who were below every category's original cut off. Planning these late rounds has been part of our counsellors' work for {years} years.",
          "Your list before the notice | Branches, colleges, fee, stipend and bond for your rank band, worked out in advance, so you register and lock choices on day one, not day three.",
          "Clinical seats do go | {after_clinical} of those {prev_year} seats were clinical branches, among them {top_clinical}. Which ones fit your rank, budget and bond is the plan we build with you.",
          "MCC, deemed and every state | In {prev_year}, {state_count} states' later rounds also admitted ranks beyond the original cut off ({state_options} seat options). We follow every counselling you can enter.",
          "The rules that cost money | From round 2 a seat you do not join costs the security deposit, and a round 3 seat cannot be resigned. We tell you which seat to take and which to let go.",
        ].join("\n"),
      },
      plan_wa: { label: "Personal plan — WhatsApp button", value: "Get my cut off reduction plan" },
      plan_wa_text: { label: "Personal plan — WhatsApp message", value: "Hi, I want a personal NEET PG plan for the cut off reduction. My NEET PG {year} score / rank: " },
      plan_call: { label: "Personal plan — call button", value: "Call a counsellor" },
      plan_form_title: { label: "Personal plan — form heading", value: "Or leave your number and a counsellor calls you" },
      plan_note: {
        label: "Personal plan — small print",
        long: true,
        value: "A plan gives you every seat your rank can reach, in the right order, on time.",
        was: ["No one can promise a seat: counselling allots it. A plan gives you every seat your rank can reach, in the right order, on time."],
      },
      after_title: { label: "Seats after the reduction — heading — {prev_year}", value: "NEET PG {prev_year}: who got a seat after the cut off was lowered" },
      after_intro: {
        label: "…line — {prev_year}, {floor_rank}, {floor_score}, {p_out_of}",
        long: true,
        value:
          "Counted from MCC's {prev_year} round 3 and stray round results. A candidate ranked beyond AIR {floor_rank} scored below {floor_score}/{p_out_of}, the lowest original cut off of any category, so could take part only because it was lowered.",
      },
      after_tile_seats: { label: "…tile: seats", value: "Seats after the reduction" },
      after_tile_seats_note: { label: "…tile note — {prev_year}", value: "MCC round 3 + stray, {prev_year}" },
      after_tile_clinical: { label: "…tile: clinical", value: "Clinical branches" },
      after_tile_clinical_note: { label: "…tile note", value: "medicine, surgery, radiology and more" },
      after_tile_colleges: { label: "…tile: colleges", value: "Colleges" },
      after_tile_colleges_note: { label: "…tile note", value: "government and deemed" },
      after_tile_aiq: { label: "…tile: AIQ", value: "All India Quota seats" },
      after_tile_aiq_note: { label: "…tile note", value: "at government colleges" },
      after_note: {
        label: "…under the tables — {gen_band}, {p_gen_from}, {floor_score}, {before_max}",
        long: true,
        value:
          "A floor, not the whole count: {gen_band} more seats went to General/EWS candidates between their own cut off ({p_gen_from}) and {floor_score}, who were also eligible only after the reduction. Before the notice, rounds 1 and 2 admitted ranks up to {before_max}.",
      },
      after_branch_title: { label: "…branch table heading", value: "Branch by branch" },
      after_branch_note: {
        label: "…branch table note",
        long: true,
        value: "Seats allotted, not seat options. The last rank admitted is shown only where the branch's seats were at three or more colleges.",
      },
      after_family_title: { label: "…seat type heading", value: "By seat type" },
      after_category_title: { label: "…category heading", value: "By category" },
      after_state_title: { label: "…state heading (MCC)", value: "Where the seats were (MCC)" },
      after_later_title: { label: "…state counsellings heading", value: "The states' own later rounds" },
      after_later_note: {
        label: "…state counsellings note — {floor_rank}, {prev_year}",
        long: true,
        value: "Seat options (a college's course in one quota and category) whose last admitted rank was beyond AIR {floor_rank} in a state's rounds after round 2, {prev_year}.",
      },
      hist_title: { label: "History heading", value: "When, and how far, the NEET PG cut off came down" },
      hist_intro: {
        label: "History line — {prev_year}",
        long: true,
        value:
          "Every NEET PG from 2021 to {prev_year} had its qualifying percentile lowered after counselling had begun. NBEMS notifies it on the Health Ministry's direction; the ranks do not change.",
      },
      hist_rows: {
        label:
          "History rows, one per line \"exam | when | lowered to | for\" — {prev_year}, {prev_date}, {p_gen_pct_to}, {p_gen_to}, {p_pwd_to}, {p_res_to}, {p_out_of}",
        long: true,
        value: [
          "NEET PG {prev_year} | {prev_date} | General/EWS {p_gen_pct_to} percentile ({p_gen_to}/{p_out_of}), General PwBD 5th ({p_pwd_to}), SC/ST/OBC 0th ({p_res_to}) | round 3",
          "NEET PG 2024 | January 2025, then February 2025 | 15th percentile (General/EWS) and 10th (reserved), then the 5th for every category | round 3, then after the stray round",
          "NEET PG 2023 | 20 September 2023 | zero percentile for every category | round 3, registration reopened",
          "NEET PG 2022 | 20 October 2022 | lowered; NBEMS published revised cut-off scores | —",
          "NEET PG 2021 | March 2022 | 15 percentile lower for every category | —",
        ].join("\n"),
      },
      hist_head: { label: "History table headings — exam | when | lowered to | for", value: "NEET PG | Lowered on | Lowered to | For" },
      check_title: { label: "Eligibility check — heading — {year}", value: "Am I eligible for NEET PG {year} counselling?" },
      check_intro: {
        label: "…line — {year}",
        long: true,
        value: "Enter your NEET PG {year} score and category. See in seconds where you stand against the cut off NBEMS declared, and the rank your score held.",
      },
      check_score: { label: "…score field — {year}, {out_of}", value: "Your NEET PG {year} score (out of {out_of})" },
      check_category: { label: "…category field", value: "Your category" },
      check_button: { label: "…button", value: "Check my eligibility" },
      check_eligible: {
        label: "…result: eligible — {score}, {cat}, {cut}",
        long: true,
        value: "You're eligible: {score} is at or above the {cat} cut off of {cut}. Now the order of your choices decides which seat you get, and that is where a better seat is won or lost.",
        was: ["You're eligible: {score} is at or above the {cat} cut off of {cut}. Now the order of your choices decides which seat you get, and that is where most candidates lose a better seat."],
      },
      check_below: {
        label: "…result: below — {score}, {cat}, {cut}, {gap}",
        long: true,
        value: "You're {gap} marks below the {cat} cut off of {cut}. Your way in is a reduction, and if NBEMS posts one, registration and choice filling move fast. Be ready before the notice, not after it.",
      },
      check_rank: { label: "…rank line — {year}, {score}, {rank}", value: "In NBEMS's NEET PG {year} result, a score of {score} held rank {rank}." },
      check_pct: {
        label: "…percentile line — {year}, {score}, {pct}, {share}",
        value: "That is the {pct} percentile: {share}% of candidates in NBEMS's NEET PG {year} result scored {score} or less.",
      },
      check_pct_below: {
        label: "…when below — {need}",
        long: true,
        value: "A qualifying cut off set at the {need} percentile or lower would include this score. Whether NBEMS lowers it, and how far, only its notice will say.",
      },
      check_cta_eligible: { label: "…button when eligible", value: "Get my choice order from a counsellor" },
      check_cta_below: { label: "…button when below", value: "Put me on the reduction plan" },
      check_wa_eligible: { label: "…WhatsApp when eligible — {year}, {score}, {cat}", value: "Hi, my NEET PG {year} score is {score} ({cat}). I am eligible and want help with my choice order." },
      check_wa_below: {
        label: "…WhatsApp when below — {year}, {score}, {cat}, {gap}",
        value: "Hi, my NEET PG {year} score is {score} ({cat}), {gap} marks below the cut off. I want a plan ready for the cut off reduction.",
      },
      check_note: {
        label: "…small print",
        long: true,
        value: "Cut offs as NBEMS declared them with the result. If NBEMS lowers them, this page shows the notice as soon as it is posted. Your score is not stored or sent anywhere unless you message us.",
      },
      ready_title: { label: "Readiness check — heading", value: "Reduction-day readiness: could you move the day the notice comes out?" },
      ready_intro: {
        label: "…line",
        long: true,
        value: "Tick what you already have sorted. Whatever is left is what decides whether a newly eligible candidate gets a good seat, or watches it go to someone who was ready.",
      },
      ready_items: {
        label: "…items, one per line \"what to have ready | how our counsellors handle it\"",
        long: true,
        value: [
          "I know which branches I would take, in order | We build your branch order from what your rank band actually reached, not from guesses.",
          "I have a college shortlist that fits my budget | We match colleges to your fee, stipend and bond limits before the window opens.",
          "I know the bond and seat-leaving rules of every college on my list | We read each state's official bond and leaving rules, so no seat traps you.",
          "I know which counsellings I can enter: MCC, deemed and my state | We track MCC, the deemed universities and every state's registration for you.",
          "My documents are ready for MCC and my state | We check your documents against each authority's list before you need them.",
          "I know when to take a seat, upgrade or let it go | We decide each round with you: join, upgrade, freeze or float, and what each one costs.",
        ].join("\n"),
      },
      ready_result: { label: "…tally — {yes}, {total}", value: "You're ready on {yes} of {total}" },
      ready_gaps: { label: "…open items heading", value: "Still open, and how we handle it" },
      ready_all: { label: "…all ticked", long: true, value: "You're ready on every point. A second pair of expert eyes on your choice order costs nothing to ask for." },
      ready_cta: { label: "…button", value: "Close these gaps with a counsellor" },
      ready_wa: { label: "…WhatsApp — {gaps}", value: "Hi, I want help getting ready for the NEET PG cut off reduction. Still open for me: {gaps}" },
      vs_title: { label: "Alone vs with us — heading", value: "Doing it alone vs doing it with an expert counsellor" },
      vs_head: { label: "…column headings, \"task | alone | with us\"", value: "What it takes | Alone | With Admission Hands" },
      vs_rows: {
        label: "…rows, one per line \"task | alone | with us\"",
        long: true,
        value: [
          "Knowing the notice is out | Check NBEMS, MCC and your state's site yourself, every day | We follow every authority and tell you as soon as it is posted",
          "Registering in time | Find each counselling's window, fee and form on your own | We tell you where to register, and by when",
          "Filling choices | Guess an order from last year's numbers | An order built for your rank, category, budget and bond",
          "Checking a college before you lock it | Fee, stipend, bond and penalties from a dozen PDFs | Read for you, from the official documents",
          "Deciding each round | Join, upgrade, freeze or float, on your own | Decided with a counsellor who knows each round's rules",
          "Reporting at the college | Hope your documents pass | Checked against the list before you travel",
        ].join("\n"),
      },
      final_title: { label: "Closing band — heading", value: "The notice decides who is eligible. The plan decides who gets the seat." },
      final_body: {
        label: "…line",
        long: true,
        value: "Talk to an expert counsellor now, while there is still time to plan, not after the window opens.",
      },
      final_wa: { label: "…WhatsApp button", value: "Get my reduction plan" },
      final_call: { label: "…call button", value: "Call a counsellor now" },
      faq_when_q: { label: "FAQ: when — {year}", value: "When will the NEET PG {year} cut off be reduced?" },
      faq_when_a: {
        label: "…answer — {year}, {prev_year}, {prev_date}",
        long: true,
        value:
          "No date is announced and no notice is listed yet. In earlier years the notice came once counselling was under way: {prev_year}'s on {prev_date} (for round 3), 2024's in January and again in February 2025, 2023's on 20 September 2023 (before round 3). This page shows {year}'s notice when NBEMS or MCC posts it.",
      },
      faq_history_q: { label: "FAQ: how much earlier", value: "How much was the NEET PG cut off reduced in earlier years?" },
      faq_history_a: {
        label: "…answer — {prev_year}, {p_gen_pct_to}",
        long: true,
        value:
          "{prev_year}: to the {p_gen_pct_to} percentile for General/EWS, 5th for General PwBD and 0th for SC/ST/OBC. 2024: to the 15th and 10th percentile in January 2025, then the 5th for every category in February 2025. 2023: to zero for every category. 2021: 15 percentile lower for every category.",
      },
      faq_zero_q: { label: "FAQ: zero percentile", value: "Was the NEET PG cut off reduced to zero percentile?" },
      faq_zero_a: {
        label: "…answer — {year}, {prev_year}, {p_gen_pct_to}, {p_gen_to}, {p_res_to}",
        long: true,
        value:
          "Yes, in recent years: for NEET PG 2023 to zero percentile in every category (20 September 2023), and for NEET PG {prev_year} to the 0th percentile ({p_res_to} marks) for SC/ST/OBC, with General/EWS at the {p_gen_pct_to} percentile ({p_gen_to} marks). For NEET PG {year} no reduction notice is listed yet.",
      },
      faq_minus_q: { label: "FAQ: minus marks — {prev_year}, {p_res_to}", value: "Why was the NEET PG {prev_year} cut off {p_res_to} marks?" },
      faq_minus_a: {
        label: "…answer — {prev_year}, {p_res_to}, {p_out_of}",
        long: true,
        value:
          "The 0th percentile is the lowest score anyone got. With negative marking, that was {p_res_to} out of {p_out_of} in {prev_year}, so after the reduction every SC/ST/OBC candidate who sat the paper was eligible to take part.",
      },
      faq_register_q: { label: "FAQ: registration", value: "Does registration reopen after a NEET PG cut off reduction?" },
      faq_register_a: {
        label: "…answer — {prev_year}",
        long: true,
        value:
          "It has: in {prev_year} newly eligible candidates registered and took part from round 3, on MCC's and each state's own dates, and in 2023 MCC reopened registration and choice filling for round 3 after the zero-percentile notice. The window is short, so have your choice list ready before the notice.",
      },
      faq_state_q: { label: "FAQ: state quota", value: "Does a lowered NEET PG cut off apply to state quota counselling?" },
      faq_state_a: {
        label: "…answer — {prev_year}, {state_count}, {state_options}",
        long: true,
        value:
          "It did in {prev_year}: in {state_count} states, {state_options} state seat options closed at a rank beyond the original cut off in their rounds after round 2. Each state announces its own registration for newly eligible candidates after NBEMS's notice.",
      },
      faq_clinical_q: { label: "FAQ: clinical branch", value: "Can I get a clinical branch after the NEET PG cut off is reduced?" },
      faq_clinical_a: {
        label: "…answer — {prev_year}, {after_clinical}, {top_clinical}",
        long: true,
        value:
          "Candidates did in {prev_year}: {after_clinical} clinical seats in MCC's round 3 and stray round went to candidates who were below every category's original cut off, among them {top_clinical}. Most were All India Quota seats at government colleges or deemed universities' paid seats.",
      },
      faq_colleges_q: { label: "FAQ: which colleges", value: "Which colleges give seats after a NEET PG cut off reduction?" },
      faq_colleges_a: {
        label: "…answer — {prev_year}, {after_colleges}, {after_govt}, {after_deemed}",
        long: true,
        value:
          "In {prev_year}, {after_colleges} colleges admitted candidates who were eligible only after the reduction: {after_govt} seats at government colleges (mostly All India Quota) and {after_deemed} at deemed universities (paid and NRI seats). Which of them fit your rank, budget and bond is what a counsellor works out with you.",
      },
      // As searched ("mcc neet pg cut off reduction", 449 impressions at #9.3 in the week to 2 Dec 2026).
      faq_mcc_q: { label: "FAQ: MCC and the reduction", value: "Does MCC reduce the NEET PG cut off?" },
      faq_mcc_a: {
        label: "…answer — {prev_year}, {prev_date}",
        long: true,
        value:
          "No. The Health Ministry decides a reduction and NBEMS notifies the revised cut off; MCC then applies it in the All India counselling, and each state in its own. After {prev_year}'s reduction (NBEMS's notice of {prev_date}), newly eligible candidates took part from round 3, on MCC's and each state's own dates.",
      },
      faq_court_q: { label: "FAQ: court case", value: "Is the NEET PG cut off reduction case in the Supreme Court?" },
      faq_court_a: {
        label: "…answer — {year}",
        long: true,
        value:
          "Yes, for NEET PG 2025's reduction. The Supreme Court sought the Centre's response in February 2026, as Akashvani reported, and on 2 Dec 2026 a bench of Justices P.S. Narasimha and Alok Aradhe said it would issue directions to stop recurring litigation rather than deliver a judgment, as Medical Dialogues reported. Any change for NEET PG {year} appears on this page only when NBEMS posts a notice.",
        was: [
          "A plea challenging the reduction for NEET PG 2025-26 is before the Supreme Court, which sought the Centre's response in February 2026, as Akashvani reported. Any change for NEET PG {year} appears on this page only when NBEMS posts a notice.",
        ],
      },
      faq_next_q: { label: "FAQ: next year — {next_year}", value: "What will the NEET PG {next_year} cut off be?" },
      faq_next_a: {
        label: "…answer — {next_year}, {year}",
        long: true,
        value:
          "NBEMS declares it with the NEET PG {next_year} result. For {year} the information bulletin's minimum was the 50th percentile for General/EWS, the 45th for General PwBD and the 40th for SC/ST/OBC; the marks follow from how candidates score that year.",
      },
      faq_hindi_q: { label: "FAQ in Hindi — {year}", value: "क्या नीट पीजी {year} का कट ऑफ कम होगा?" },
      faq_hindi_a: {
        label: "…answer in Hindi — {year}, {prev_year}",
        long: true,
        value:
          "अभी तक NBEMS का कट ऑफ घटाने का कोई नोटिस नहीं आया है। कट ऑफ घटाने का फैसला स्वास्थ्य मंत्रालय करता है और NBEMS उसका नोटिस जारी करता है। 2021 से {prev_year} तक हर साल काउंसलिंग शुरू होने के बाद कट ऑफ घटाया गया था; {year} के लिए यह NBEMS के नोटिस से ही पता चलेगा, और नोटिस आते ही इस पेज पर दिखेगा।",
      },
      faq_hindi_denied_a: {
        label: "…answer in Hindi, MCC/NBEMS has denied it for now — {year}, {adv_by}, {adv_date}, {prev_year}",
        long: true,
        value:
          "अभी नहीं। {adv_date} को {adv_by} ने कहा कि नीट पीजी {year} काउंसलिंग के लिए परसेंटाइल घटाने का कोई फैसला अब तक नहीं हुआ है, और कट ऑफ घटने की खबर को फर्जी बताया। कट ऑफ घटाने का फैसला स्वास्थ्य मंत्रालय करता है और NBEMS उसका नोटिस जारी करता है। 2021 से {prev_year} तक हर साल काउंसलिंग शुरू होने के बाद कट ऑफ घटाया गया था; {year} के लिए यह NBEMS के नोटिस से ही पता चलेगा, और नोटिस आते ही इस पेज पर दिखेगा।",
      },
      // 2026-12-31: NBEMS lowered NEET PG 2026's cut off. A `<field>_low` line replaces its plain twin on the page as soon as
      // lowered marks for the year exist (lib/neetPgQualifyingLive.ts withLoweredCopy); the plain ones wait for the next year.
      // Tokens: {l_*} the revised marks, {gen}/{pwd}/{res} the ones declared with the result.
      accent_out_low: { label: "LOWERED MARKS OUT · Hero title, coloured part — {year}, {l_gen}, {l_pwd}, {l_res}", value: "{year}: revised cut off {l_gen}, {l_pwd} and {l_res} marks" },
      subtitle_out_low: {
        label: "LOWERED MARKS OUT · Hero line — {l_gen}, {l_gen_pct}, {l_pwd}, {l_pwd_pct}, {l_res}, {l_res_pct}, {l_date}, {l_by}, {out_of}, {session}",
        long: true,
        value:
          "Yes, it is reduced. NBEMS's notice of {l_date} lowers the NEET PG {year} qualifying percentile{l_by}. The revised cut off is {l_gen} marks for General/EWS ({l_gen_pct} percentile), {l_pwd} for General PwBD ({l_pwd_pct}) and {l_res} for SC/ST/OBC including their PwBD ({l_res_pct}), out of {out_of}. Ranks do not change.",
      },
      source_low: {
        label: "LOWERED MARKS OUT · Source line",
        long: true,
        value:
          "From NBEMS's notice revising the cut off, its NEET PG result notice, and the counselling authorities' notices as published. Counts of candidates are read from NBEMS's published scores and ranks.",
      },
      tile_status_out_low: { label: "LOWERED MARKS OUT · Tile: reduction", value: "Reduced" },
      tile_low_gen: { label: "LOWERED MARKS OUT · Tile: General/EWS", value: "General / EWS, revised" },
      tile_low_pwd: { label: "LOWERED MARKS OUT · Tile: General PwBD", value: "General PwBD, revised" },
      tile_low_res: { label: "LOWERED MARKS OUT · Tile: SC/ST/OBC", value: "SC / ST / OBC, revised" },
      status_out_low: {
        label: "LOWERED MARKS OUT · Status line — {l_gen}, {l_gen_pct}, {l_pwd}, {l_pwd_pct}, {l_res}, {l_res_pct}, {l_date}, {gen}, {pwd}, {res}, {out_of}, {session}",
        long: true,
        value:
          "Yes. By NBEMS's notice of {l_date}, issued on the Health Ministry's letter, the cut off for the {session} session moves from {gen} to {l_gen} marks for General/EWS, from {pwd} to {l_pwd} for General PwBD, and from {res} to {l_res} for SC/ST/OBC including their PwBD, out of {out_of}. The rank on your scorecard stays the same, and candidature stays provisional. The notice gives no counselling dates: it asks candidates to follow MCC's website, mcc.nic.in.",
      },
      latest_intro_low: {
        label: "LOWERED MARKS OUT · Latest updates — line under the heading — {year}",
        long: true,
        value:
          "MCC's and NBEMS's own notices on the {year} counselling, newest first, each linked to the official file. The newest ones on Round 3 dates will be here too.",
      },
      cur_title_low: { label: "LOWERED MARKS OUT · Marks table — heading — {year}", value: "NEET PG {year} revised cut off, category wise: before and after the reduction" },
      cur_intro_low: {
        label: "LOWERED MARKS OUT · …line — {date}, {l_date}, {year}",
        long: true,
        value:
          "The revised marks are from NBEMS's notice of {l_date}, the earlier ones from its result notice of {date}. Qualifying makes a candidate eligible to take part in counselling; it is not a seat.",
      },
      cur_note_low: {
        label: "LOWERED MARKS OUT · …under the table — {year}, {l_gen}, {l_gen_reach}, {gen}, {gen_reach}",
        long: true,
        value:
          "“Candidates at or above” counts the ranks at that score in NBEMS's NEET PG {year} result, every category together: {l_gen_reach} candidates scored {l_gen} or more, against {gen_reach} at {gen}.",
      },
      rev_category: { label: "Revised marks table: category column", value: "Category" },
      rev_now: { label: "Revised marks table: revised column", value: "Revised cut off" },
      rev_before: { label: "Revised marks table: with-the-result column", value: "With the result" },
      rev_reach: { label: "Revised marks table: candidates column", value: "Candidates at or above" },
      rev_more: { label: "Revised marks table: more candidates — {more}", value: "{more} more" },
      rev_link: { label: "Revised marks table: link to NBEMS's lowering notice — {l_date}", value: "NBEMS's notice of {l_date} →" },
      rev_link_result: { label: "Revised marks table: link to NBEMS's result notice", value: "NBEMS's result notice →" },
      check_title_low: { label: "LOWERED MARKS OUT · Eligibility check — heading — {year}", value: "Am I eligible under the revised NEET PG {year} cut off?" },
      check_intro_low: {
        label: "LOWERED MARKS OUT · …line — {year}",
        long: true,
        value:
          "Enter your NEET PG {year} score and category. See in seconds where you stand against NBEMS's revised cut off, and the rank your score held.",
      },
      check_eligible_low: {
        label: "LOWERED MARKS OUT · …result: eligible — {score}, {cat}, {cut}",
        long: true,
        value:
          "You're eligible: {score} is at or above the revised {cat} cut off of {cut}. Now the order of your choices decides which seat you get, and that is where a better seat is won or lost.",
      },
      check_newly_low: {
        label: "LOWERED MARKS OUT · …result: eligible only since the reduction — {score}, {cat}, {was}, {cut}",
        long: true,
        value:
          "You're eligible now. {score} was below the {cat} cut off of {was} declared with the result, and it clears the revised {cut}. Registration and choice filling will move fast, so have your choice list ready before they open.",
      },
      check_wa_newly_low: {
        label: "LOWERED MARKS OUT · …WhatsApp when newly eligible — {year}, {score}, {cat}",
        long: true,
        value:
          "Hi, my NEET PG {year} score is {score} ({cat}). I became eligible with the revised cut off and want a plan for Round 3.",
      },
      check_below_low: {
        label: "LOWERED MARKS OUT · …result: below — {gap}, {cat}, {cut}",
        long: true,
        value:
          "You're {gap} marks below the revised {cat} cut off of {cut}, so this score cannot take part in counselling under the notice as it stands. A counsellor can go through what you can do from here.",
      },
      check_pct_below_low: {
        label: "LOWERED MARKS OUT · …below: the percentile that would include the score — {need}",
        long: true,
        value:
          "A qualifying cut off at the {need} percentile or lower would include this score. NBEMS's revised cut off does not.",
      },
      check_cta_below_low: { label: "LOWERED MARKS OUT · …button when below", value: "Ask a counsellor about my options" },
      check_wa_below_low: {
        label: "LOWERED MARKS OUT · …WhatsApp when below — {year}, {score}, {cat}, {gap}",
        long: true,
        value:
          "Hi, my NEET PG {year} score is {score} ({cat}), {gap} marks below the revised cut off. What can I do from here?",
      },
      check_note_low: {
        label: "LOWERED MARKS OUT · …note — {l_date}",
        long: true,
        value:
          "Checked against the revised cut off in NBEMS's notice of {l_date}. Your score is not stored or sent anywhere unless you message us.",
      },
      plan_title_low: { label: "LOWERED MARKS OUT · Personal plan — heading", value: "Eligible under the revised cut off? Have your choice list ready before Round 3 opens." },
      plan_intro_low: {
        label: "LOWERED MARKS OUT · Personal plan — line",
        long: true,
        value:
          "Newly eligible candidates get their seats in the late rounds: round 3, the stray round and the states' later rounds. The window to register and fill choices is short, and the students who gain most are the ones whose list is ready before it opens.",
      },
      plan_points_low: {
        label: "LOWERED MARKS OUT · Personal plan — points, one per line \"title | text\"",
        long: true,
        value: [
          "Specialists in the late rounds | {after_seats} seats in MCC's {prev_year} round 3 and stray round went to candidates who were below every category's original cut off. Planning these late rounds has been part of our counsellors' work for {years} years.",
          "Your list before the round opens | Branches, colleges, fee, stipend and bond for your rank band, worked out in advance, so you register and lock choices on day one, not day three.",
          "Clinical seats do go | {after_clinical} of those {prev_year} seats were clinical branches, among them {top_clinical}. Which ones fit your rank, budget and bond is the plan we build with you.",
          "MCC, deemed and every state | In {prev_year}, {state_count} states' later rounds also admitted ranks beyond the original cut off ({state_options} seat options). We follow every counselling you can enter.",
          "The rules that cost money | From round 2 a seat you do not join costs the security deposit, and a round 3 seat cannot be resigned. We tell you which seat to take and which to let go.",
        ].join("\n"),
      },
      plan_wa_low: { label: "LOWERED MARKS OUT · Personal plan — WhatsApp button", value: "Get my Round 3 plan" },
      plan_wa_text_low: {
        label: "LOWERED MARKS OUT · Personal plan — WhatsApp message — {year}",
        long: true,
        value:
          "Hi, I want a personal NEET PG plan after the revised cut off. My NEET PG {year} score / rank: ",
      },
      pct_intro_low: {
        label: "LOWERED MARKS OUT · Percentile table — line",
        long: true,
        value:
          "NBEMS declares the qualifying cut off as a percentile and prints it as marks. Worked out from NBEMS's own {year} result ({ranked} candidates ranked): the lowest score at each percentile, and the last All India Rank at that score, which is also how many candidates scored at or above it. The same arithmetic gives back every cut off NBEMS has printed: {gen}, {pwd} and {res} with the {year} result, {l_gen}, {l_pwd} and {l_res} after the reduction, and {prev_year}'s lowered {p_gen_to}, {p_pwd_to} and {p_res_to}. So you can check it.",
      },
      ready_title_low: { label: "LOWERED MARKS OUT · Readiness — heading", value: "Round 3 readiness: could you move the day registration opens?" },
      ready_wa_low: {
        label: "LOWERED MARKS OUT · Readiness — WhatsApp — {gaps}",
        long: true,
        value:
          "Hi, I want help getting ready for NEET PG Round 3 after the revised cut off. Still open for me: {gaps}",
      },
      vs_rows_low: {
        label: "LOWERED MARKS OUT · Alone vs expert — rows, one per line \"what | alone | with us\"",
        long: true,
        value: [
          "Knowing the Round 3 dates are out | Check MCC and your state's site yourself, every day | We follow every authority and tell you as soon as they are posted",
          "Registering in time | Find each counselling's window, fee and form on your own | We tell you where to register, and by when",
          "Filling choices | Guess an order from last year's numbers | An order built for your rank, category, budget and bond",
          "Checking a college before you lock it | Fee, stipend, bond and penalties from a dozen PDFs | Read for you, from the official documents",
          "Deciding each round | Join, upgrade, freeze or float, on your own | Decided with a counsellor who knows each round's rules",
          "Reporting at the college | Hope your documents pass | Checked against the list before you travel",
        ].join("\n"),
      },
      final_title_low: { label: "LOWERED MARKS OUT · Closing — heading", value: "The notice makes you eligible. The plan gets you the right seat." },
      final_wa_low: { label: "LOWERED MARKS OUT · Closing — WhatsApp button", value: "Get my Round 3 plan" },
      lead_title_low: { label: "LOWERED MARKS OUT · Counsellor band — heading", value: "Newly eligible, or just above the revised cut off?" },
      lead_body_low: {
        label: "LOWERED MARKS OUT · Counsellor band — line",
        long: true,
        value:
          "A counsellor reads your score and rank against MCC's and the states' rounds, and works out the order to fill in Round 3 and after.",
      },
      hist_intro_low: {
        label: "LOWERED MARKS OUT · History — line — {year}",
        long: true,
        value:
          "Every NEET PG from 2021 to {year} had its qualifying percentile lowered after counselling had begun. NBEMS notifies it on the Health Ministry's direction; the ranks do not change.",
      },
      hist_row_now: {
        label: "LOWERED MARKS OUT · History — this year's row, \"exam | when | lowered to | for\" — {year}, {l_gen}, {l_gen_pct}, {l_pwd}, {l_pwd_pct}, {l_res}, {l_res_pct}, {l_date}, {out_of}, {session}",
        long: true,
        value:
          "NEET PG {year} | {l_date} | General/EWS {l_gen_pct} percentile ({l_gen}/{out_of}), General PwBD {l_pwd_pct} ({l_pwd}), SC/ST/OBC {l_res_pct} ({l_res}) | {session} session",
      },
      faq_will_q_low: { label: "LOWERED MARKS OUT · FAQ: is it reduced — {year}", value: "Is the NEET PG {year} cut off reduced?" },
      faq_will_out_a_low: {
        label: "LOWERED MARKS OUT · …answer",
        long: true,
        value:
          "Yes. NBEMS's notice of {l_date} lowers the qualifying percentile{l_by}: {l_gen_pct} percentile for General/EWS, {l_pwd_pct} for General PwBD and {l_res_pct} for SC/ST/OBC including their PwBD. It applies to the {session} session, and the notice is linked on this page.",
      },
      faq_revised_a_low: {
        label: "LOWERED MARKS OUT · FAQ: the revised cut off — answer",
        long: true,
        value:
          "{l_gen} marks for General/EWS, {l_pwd} for General PwBD and {l_res} for SC/ST/OBC including their PwBD, out of {out_of}, by NBEMS's notice of {l_date}. The cut off declared with the result on {date} was {gen}, {pwd} and {res}.",
      },
      faq_more_q_low: { label: "LOWERED MARKS OUT · FAQ: how many more — {year}", value: "How many more candidates qualify after the NEET PG {year} cut off reduction?" },
      faq_more_a_low: {
        label: "LOWERED MARKS OUT · …answer — {gen_reach}, {l_gen_reach}, {l_gen_more}, {res_reach}, {l_res_reach}",
        long: true,
        value:
          "NBEMS's notice gives no count. In its published result, {l_gen_reach} candidates scored {l_gen} or more, against {gen_reach} who scored {gen} or more: {l_gen_more} more at the General/EWS mark. At the SC/ST/OBC mark it is {l_res_reach} at {l_res} or more, against {res_reach} at {res}. These counts put every category's ranks together, so they are not the number newly eligible in one category.",
      },
      faq_round_q_low: { label: "LOWERED MARKS OUT · FAQ: Round 3 dates — {year}", value: "When does NEET PG {year} Round 3 start after the cut off reduction?" },
      faq_round_a_low: {
        label: "LOWERED MARKS OUT · …answer",
        long: true,
        value:
          "NBEMS's notice gives no date; it asks candidates to follow mcc.nic.in. MCC sets the dates for registration, choice filling and the result, and each state sets its own. Our Round 3 page carries MCC's dates as they are posted.",
      },
      faq_again_q_low: { label: "LOWERED MARKS OUT · FAQ: again? — {year}", value: "Will the NEET PG {year} cut off be reduced again?" },
      faq_again_a_low: {
        label: "LOWERED MARKS OUT · …answer — {year}",
        long: true,
        value:
          "NBEMS has announced nothing further. It has happened once in recent years: NEET PG 2024's was lowered in January 2025 and again on 25 February 2025. Any change for {year} would come by a notice on natboard.edu.in.",
      },
      faq_register_a_low: {
        label: "LOWERED MARKS OUT · FAQ: does registration reopen — answer",
        long: true,
        value:
          "MCC and each state announce it on their own sites. In {prev_year} newly eligible candidates registered and took part from round 3, on MCC's and each state's own dates, and in 2023 MCC reopened registration and choice filling for round 3 after the zero-percentile notice. The window is short, so keep your choice list and documents ready.",
      },
      faq_rank_a_low: {
        label: "LOWERED MARKS OUT · FAQ: does it change the rank — answer",
        long: true,
        value:
          "No. NBEMS's notice of {l_date} says there is no change in the NEET PG {year} rank published with the result. A reduction changes who is eligible to take part in counselling.",
      },
      faq_who_a_low: {
        label: "LOWERED MARKS OUT · FAQ: who becomes eligible — answer",
        long: true,
        value:
          "Candidates whose NEET PG {year} score is at or above {l_gen} (General/EWS), {l_pwd} (General PwBD) or {l_res} (SC/ST/OBC including their PwBD). NBEMS says candidature is provisional: the information bulletin's eligibility conditions still apply, and Face ID or biometric verification where it is required.",
      },
      faq_history_a_low: {
        label: "LOWERED MARKS OUT · FAQ: how much earlier — answer",
        long: true,
        value:
          "{year}: to the {l_gen_pct} percentile for General/EWS, {l_pwd_pct} for General PwBD and {l_res_pct} for SC/ST/OBC. {prev_year}: to the {p_gen_pct_to} percentile for General/EWS, 5th for General PwBD and 0th for SC/ST/OBC. 2024: to the 15th and 10th percentile in January 2025, then the 5th for every category in February 2025. 2023: to zero for every category. 2021: 15 percentile lower for every category.",
      },
      faq_zero_a_low: {
        label: "LOWERED MARKS OUT · FAQ: zero percentile — answer",
        long: true,
        value:
          "Not for NEET PG {year}: the revised cut off is the {l_gen_pct} percentile for General/EWS, {l_pwd_pct} for General PwBD and {l_res_pct} for SC/ST/OBC. It went to zero for NEET PG 2023 in every category (20 September 2023), and for NEET PG {prev_year} to the 0th percentile ({p_res_to} marks) for SC/ST/OBC, with General/EWS at the {p_gen_pct_to} percentile ({p_gen_to} marks).",
      },
      faq_court_a_low: {
        label: "LOWERED MARKS OUT · FAQ: the Supreme Court case — answer",
        long: true,
        value:
          "Yes, for NEET PG 2025's reduction. The Supreme Court sought the Centre's response in February 2026, as Akashvani reported, and on 2 Dec 2026 a bench of Justices P.S. Narasimha and Alok Aradhe said it would issue directions to stop recurring litigation rather than deliver a judgment, as Medical Dialogues reported.",
      },
      faq_hindi_q_low: { label: "LOWERED MARKS OUT · FAQ in Hindi — {year}", value: "नीट पीजी {year} का कट ऑफ कितना कम हुआ?" },
      faq_hindi_a_low: {
        label: "LOWERED MARKS OUT · …answer in Hindi — {l_date_hi}, {gen}, {pwd}, {res}, {out_of}",
        long: true,
        value:
          "NBEMS ने {l_date_hi} के नोटिस में नीट पीजी {year} का क्वालिफाइंग परसेंटाइल सभी श्रेणियों के लिए घटा दिया है। नया कट ऑफ General/EWS के लिए {l_gen} अंक, General PwBD के लिए {l_pwd} और SC/ST/OBC (उनके PwBD सहित) के लिए {l_res} है, {out_of} में से। पहले यह {gen}, {pwd} और {res} था। रैंक में कोई बदलाव नहीं है।",
      },
    },
  },
  // Typed by the team the day NBEMS lowers the year's qualifying percentile (owner, 2026-12-02), so the reduction and
  // qualifying-marks pages, the eligibility check and the /neet-pg-cutoff table use the new marks without a deploy.
  // Read by lib/neetPgQualifyingLive.ts: used only when all three scores, a date and an official link are filled, and
  // each score is no higher than the result's. Empty = nothing lowered.
  "page.pg_qualifying_lowered": {
    group: "NEET PG: lowered qualifying marks (fill in when NBEMS lowers them)",
    fields: {
      gen: { label: "General / EWS — lowered score (a number, e.g. 103)", value: "" },
      gen_pct: { label: "General / EWS — lowered percentile (e.g. 7th)", value: "" },
      pwd: { label: "General PwBD — lowered score", value: "" },
      pwd_pct: { label: "General PwBD — lowered percentile", value: "" },
      res: { label: "SC / ST / OBC (incl. their PwBD) — lowered score (may be negative, e.g. -40)", value: "" },
      res_pct: { label: "SC / ST / OBC — lowered percentile (e.g. 0th)", value: "" },
      date: { label: "Date of NBEMS's notice (YYYY-MM-DD)", value: "" },
      source: { label: "Link to NBEMS's notice (an official address: natboard.edu.in, nbe.edu.in, *.gov.in, *.nic.in)", value: "" },
      title: { label: "The notice's title as NBEMS prints it (optional)", value: "" },
    },
  },
  "page.pg_qualifying": {
    group: "Page: NEET PG qualifying marks (and below them)",
    fields: {
      eyebrow: { label: "Hero eyebrow — {year}", value: "NBEMS · NEET PG {year}" },
      title: { label: "Hero title — {year}", value: "NEET PG {year} qualifying marks" },
      accent: { label: "Hero title, coloured part", value: "category wise, and what to do below them" },
      subtitle: {
        label: "Hero line — {gen}, {gen_pct}, {pwd}, {pwd_pct}, {res}, {res_pct}, {out_of}, {date}",
        long: true,
        value:
          "{gen} for General/EWS ({gen_pct} percentile), {pwd} for General PwBD ({pwd_pct}) and {res} for SC/ST/OBC including their PwBD ({res_pct}), out of {out_of}, as NBEMS declared with the result on {date}. Below your category's mark? There is a plan for that too.",
      },
      source: { label: "Source line", long: true, value: "From NBEMS's NEET PG result notice and its published scores and ranks, and MCC's NEET PG counselling bulletin." },
      cta: { label: "Hero button", value: "Plan my next step" },
      tile_gen: { label: "Tile: General/EWS", value: "General / EWS" },
      tile_pwd: { label: "Tile: General PwBD", value: "General PwBD" },
      tile_res: { label: "Tile: SC/ST/OBC", value: "SC / ST / OBC" },
      tile_below: { label: "Tile: below every mark", value: "Below every category's mark" },
      tile_below_note: { label: "…note — {year}", value: "candidates in NEET PG {year}" },
      check_title: { label: "Check — heading — {year}", value: "Did I qualify NEET PG {year}?" },
      check_intro: {
        label: "…line — {year}",
        long: true,
        value: "Enter your score and category. See at once whether you qualified, the rank your score held, and the next step either way.",
      },
      check_score: { label: "…score field — {year}, {out_of}", value: "Your NEET PG {year} score (out of {out_of})" },
      check_category: { label: "…category field", value: "Your category" },
      check_button: { label: "…button", value: "Check" },
      check_eligible: {
        label: "…result: qualified — {score}, {cat}, {cut}",
        long: true,
        value: "You qualified: {score} is at or above the {cat} mark of {cut}. Now your choice order decides which seat you get, and that is where a better seat is won or lost.",
      },
      check_below: {
        label: "…result: below — {score}, {cat}, {cut}, {gap}",
        long: true,
        value:
          "You're {gap} marks below the {cat} mark of {cut}. Your way into this year's counselling is a reduction of the qualifying percentile. Get your plan ready now, so you can move the day it is notified.",
      },
      check_rank: { label: "…rank line — {year}, {score}, {rank}", value: "In NBEMS's NEET PG {year} result, a score of {score} held rank {rank}." },
      check_pct: {
        label: "…percentile line — {year}, {score}, {pct}, {share}",
        value: "That is the {pct} percentile: {share}% of candidates in NBEMS's NEET PG {year} result scored {score} or less.",
      },
      check_pct_below: {
        label: "…when below — {need}",
        long: true,
        value: "A qualifying cut off set at the {need} percentile or lower would include this score. Whether NBEMS lowers it, and how far, only its notice will say.",
      },
      check_cta_eligible: { label: "…button when qualified", value: "Get my choice order from a counsellor" },
      check_cta_below: { label: "…button when below", value: "Get my below-cut-off plan" },
      check_wa_eligible: { label: "…WhatsApp when qualified — {year}, {score}, {cat}", value: "Hi, my NEET PG {year} score is {score} ({cat}). I qualified and want help with my choice order." },
      check_wa_below: {
        label: "…WhatsApp when below — {year}, {score}, {cat}, {gap}",
        value: "Hi, my NEET PG {year} score is {score} ({cat}), {gap} marks below the qualifying mark. I want personal counselling and a seat plan for if the cut off is reduced.",
      },
      check_note: {
        label: "…small print",
        long: true,
        value: "Qualifying marks as NBEMS declared them with the result. Your score is not stored or sent anywhere unless you message us.",
      },
      marks_title: { label: "Marks table heading — {year}", value: "NEET PG {year} qualifying marks, category wise" },
      pct_link: { label: "…link to every percentile in marks — {year} (blank hides it)", value: "Every NEET PG {year} percentile in marks and All India Rank, 50th to 0th" },
      marks_intro: {
        label: "…line — {date}",
        long: true,
        value: "From NBEMS's result notice of {date}. Qualifying makes you eligible to take part in counselling; it is not a seat. “Candidates at or above” counts the ranks at that score in NBEMS's published result.",
      },
      prev_line: {
        label: "Last year's line — {prev_year}, {p_gen_from}, {p_gen_to}, {p_out_of}, {prev_date}",
        long: true,
        value: "In {prev_year} the General/EWS mark was {p_gen_from}/{p_out_of} at the result and was lowered to {p_gen_to} on {prev_date}, for round 3.",
      },
      prev_link: { label: "…link words", value: "How the cut off was lowered, year by year" },
      elig_title: { label: "Eligibility heading — {year}", value: "Qualifying is step one: what NEET PG {year} counselling also asks" },
      elig_points: {
        label: "Eligibility points, one per line (from MCC's bulletin)",
        long: true,
        value: [
          "Your MBBS degree, or the provisional certificate, and the mark sheets of every professional examination",
          "Your internship complete by 30 September 2026, or a certificate from your institution's head that it will be",
          "Permanent or provisional registration with a State Medical Council (provisional only if the internship ends by 30 September 2026)",
          "Foreign medical graduates: the FMGE pass, registration with NMC or a State Medical Council, and the internship complete by 30 September 2026",
        ].join("\n"),
      },
      elig_note: { label: "…note", value: "From MCC's NEET PG Counselling 2026 information bulletin. Each state adds its own domicile and document rules." },
      below_eyebrow: { label: "Below the marks — eyebrow", value: "Below the qualifying marks" },
      below_title: { label: "…heading", value: "Didn't qualify? This is not the end of your PG plan." },
      below_intro: {
        label: "…line",
        long: true,
        value:
          "If the qualifying percentile comes down, the candidates who gain most are the ones who are ready. We make sure you are first in line: the right list, the right budget and the right documents, prepared before the notice.",
        was: ["No college can make you eligible, and no one can promise a seat. What we can do is make sure that if the qualifying percentile comes down, you are first in line with the right list, the right budget and the right documents."],
      },
      below_status: {
        label: "…the reduction's latest word, while MCC/NBEMS has denied one — {year}, {adv_by}, {adv_date}",
        long: true,
        value:
          "Latest on the reduction: on {adv_date} {adv_by} said no decision to reduce the NEET PG {year} counselling percentile has been taken so far, and called the news going round fake.",
      },
      below_status_link: { label: "…link to the reduction page's updates", value: "Every update on the cut off reduction →" },
      below_points: {
        label: "…points, one per line \"title | text\" — {prev_year}, {after_seats}, {after_clinical}",
        long: true,
        value: [
          "Personal counselling, one to one | A senior counsellor on your case: your score, category, budget and states, and what to do each day until the notice, and after it.",
          "Expert seat strategy and analysis | We map the branches, colleges and seat types your rank band reached in the late rounds, with fee, stipend and bond, so your list is ready before the notice.",
          "Ready for the reduction | It came for every NEET PG from 2021 to {prev_year}. In {prev_year}, {after_seats} seats in MCC's round 3 and stray round went to candidates below every category's original mark, {after_clinical} of them clinical.",
          "College fee terms, talked through | We speak with college offices about instalments, a lump-sum or early-payment discount where the college offers one, and hostel and deposit terms. The seat itself comes only through counselling.",
          "Your documents, checked in advance | MBBS, internship, registration and category certificates checked against MCC's and your state's lists, so nothing stops you on the day.",
        ].join("\n"),
      },
      below_wa: { label: "…WhatsApp button", value: "Get my below-cut-off plan" },
      below_wa_text: { label: "…WhatsApp message — {year}", value: "Hi, I did not qualify NEET PG {year}. I want personal counselling and a seat plan for if the cut off is reduced. My score: " },
      below_call: { label: "…call button", value: "Call a counsellor" },
      below_form: { label: "…form heading", value: "Or leave your number and a counsellor calls you" },
      faq_title: { label: "FAQ heading — {year}", value: "NEET PG {year} qualifying marks: questions" },
      faq: {
        label:
          "FAQs, one per line \"question | answer\" — {year}, {gen}, {pwd}, {res}, {out_of}, {gen_pct}, {pwd_pct}, {res_pct}, {prev_year}, {after_seats}",
        long: true,
        value: [
          "What are the NEET PG {year} qualifying marks for General and EWS? | {gen} out of {out_of}, the {gen_pct} percentile, as NBEMS declared with the result.",
          "What are the NEET PG {year} qualifying marks for OBC, SC and ST? | {res} out of {out_of}, the {res_pct} percentile, for SC, ST and OBC candidates and their PwBD candidates.",
          "What are the NEET PG {year} qualifying marks for PwBD (PwD)? | {pwd} out of {out_of} ({pwd_pct} percentile) for General PwBD; {res} for SC, ST and OBC PwBD.",
          "What are the passing marks of NEET PG? | NEET PG has no pass mark: it has a qualifying percentile. For {year} that was {gen} for General/EWS, {pwd} for General PwBD and {res} for SC/ST/OBC, out of {out_of}.",
          "Can I get an MD, MS or DNB seat without qualifying NEET PG? | No. Every PG seat, including management and NRI seats, is allotted through counselling among candidates who qualified, and NMC's regulations bar a college from admitting anyone on its own.",
          "Is direct admission in MD/MS possible through management quota? | No. Management, NRI and deemed seats are allotted in counselling too. Anyone offering a PG seat without counselling is offering something no college can legally give.",
          "Will the NEET PG {year} qualifying marks be reduced? | Only NBEMS's notice can say. The qualifying percentile was lowered for every NEET PG from 2021 to {prev_year}, each time after counselling had begun; our cut off reduction page shows this year's notice when it is posted.",
          "What should I do if I did not qualify NEET PG {year}? | Get ready for a reduction before it comes: a shortlist for your rank band with fee, stipend and bond checked, your documents in order, and your registrations planned. In {prev_year}, {after_seats} seats went to candidates who became eligible only after the reduction.",
        ].join("\n"),
      },
      links_title: { label: "Links heading", value: "More on NEET PG cut off and counselling" },
      // 2026-12-31: used once the year's marks are lowered, in place of the same field without `_low`. Here {gen}/{pwd}/{res} are the
      // marks in force (the revised ones) and {o_*} the ones declared with the result.
      accent_low: { label: "LOWERED MARKS OUT · Hero title, coloured part", value: "revised, category wise" },
      subtitle_low: {
        label: "LOWERED MARKS OUT · Hero line — {gen}, {gen_pct}, {pwd}, {pwd_pct}, {res}, {res_pct}, {out_of}, {date}, {o_gen}, {o_pwd}, {o_res}",
        long: true,
        value:
          "{gen} for General/EWS ({gen_pct} percentile), {pwd} for General PwBD ({pwd_pct}) and {res} for SC/ST/OBC including their PwBD ({res_pct}), out of {out_of}. NBEMS lowered them by its notice of {date}; with the result they were {o_gen}, {o_pwd} and {o_res}.",
      },
      source_low: {
        label: "LOWERED MARKS OUT · Source line",
        long: true,
        value:
          "From NBEMS's notice revising the cut off, its NEET PG result notice and published scores and ranks, and MCC's NEET PG counselling bulletin.",
      },
      tile_below_low: { label: "LOWERED MARKS OUT · Tile: below every mark", value: "Below every revised mark" },
      marks_title_low: { label: "LOWERED MARKS OUT · Marks — heading — {year}", value: "NEET PG {year} qualifying marks, category wise: revised and original" },
      marks_intro_low: {
        label: "LOWERED MARKS OUT · Marks — line — {date}, {o_date}",
        long: true,
        value:
          "The revised marks are from NBEMS's notice of {date}, the original ones from its result notice of {o_date}. Qualifying makes you eligible to take part in counselling; it is not a seat. “Candidates at or above” counts the ranks at that score in NBEMS's published result.",
      },
      check_intro_low: {
        label: "LOWERED MARKS OUT · Check — line",
        long: true,
        value:
          "Enter your score and category. See at once whether you qualify under the revised marks, the rank your score held, and the next step either way.",
      },
      check_eligible_low: {
        label: "LOWERED MARKS OUT · Check — qualified — {score}, {cat}, {cut}",
        long: true,
        value:
          "You qualify: {score} is at or above the revised {cat} mark of {cut}. Now your choice order decides which seat you get, and that is where a better seat is won or lost.",
      },
      check_newly_low: {
        label: "LOWERED MARKS OUT · Check — qualified only since the reduction — {score}, {cat}, {was}, {cut}",
        long: true,
        value:
          "You qualify now. {score} was below the {cat} mark of {was} declared with the result, and it clears the revised {cut}. Have your choice list ready before Round 3 registration opens.",
      },
      check_wa_newly_low: {
        label: "LOWERED MARKS OUT · Check — WhatsApp when newly qualified — {year}, {score}, {cat}",
        long: true,
        value:
          "Hi, my NEET PG {year} score is {score} ({cat}). I qualify under the revised cut off and want a plan for Round 3.",
      },
      check_below_low: {
        label: "LOWERED MARKS OUT · Check — below — {gap}, {cat}, {cut}",
        long: true,
        value:
          "You're {gap} marks below the revised {cat} mark of {cut}, so this score cannot take part in counselling under the notice as it stands. A counsellor can go through what you can do from here.",
      },
      check_pct_below_low: {
        label: "LOWERED MARKS OUT · Check — below: the percentile — {need}",
        long: true,
        value:
          "A qualifying cut off at the {need} percentile or lower would include this score. NBEMS's revised cut off does not.",
      },
      check_cta_below_low: { label: "LOWERED MARKS OUT · Check — button when below", value: "Ask a counsellor about my options" },
      check_wa_below_low: {
        label: "LOWERED MARKS OUT · Check — WhatsApp when below — {year}, {score}, {cat}, {gap}",
        long: true,
        value:
          "Hi, my NEET PG {year} score is {score} ({cat}), {gap} marks below the revised qualifying mark. What can I do from here?",
      },
      check_note_low: {
        label: "LOWERED MARKS OUT · Check — note — {date}",
        long: true,
        value:
          "Revised qualifying marks from NBEMS's notice of {date}. Your score is not stored or sent anywhere unless you message us.",
      },
      below_eyebrow_low: { label: "LOWERED MARKS OUT · Plan block — eyebrow", value: "Newly qualified, or still below" },
      below_title_low: { label: "LOWERED MARKS OUT · Plan block — heading", value: "Qualified after the reduction? Plan your seat before Round 3 opens." },
      below_intro_low: {
        label: "LOWERED MARKS OUT · Plan block — line",
        long: true,
        value:
          "Newly qualified candidates get a short window to register and fill choices in Round 3 and the states' rounds. We get the right list, the right budget and the right documents ready before it opens. Still below the revised mark? A counsellor will go through your options for this year and the next with you.",
      },
      below_points_low: {
        label: "LOWERED MARKS OUT · Plan block — points, one per line \"title | text\"",
        long: true,
        value: [
          "Personal counselling, one to one | A senior counsellor on your case: your score, category, budget and states, and what to do at each step of the late rounds.",
          "Expert seat strategy and analysis | We map the branches, colleges and seat types your rank band reached in the late rounds, with fee, stipend and bond, so your list is ready before choice filling opens.",
          "The late rounds do admit | In {prev_year}, after that year's reduction, {after_seats} seats in MCC's round 3 and stray round went to candidates below every category's original mark, {after_clinical} of them clinical.",
          "College fee terms, talked through | We speak with college offices about instalments, a lump-sum or early-payment discount where the college offers one, and hostel and deposit terms. The seat itself comes only through counselling.",
          "Your documents, checked in advance | MBBS, internship, registration and category certificates checked against MCC's and your state's lists, so nothing stops you on the day.",
        ].join("\n"),
      },
      below_wa_low: { label: "LOWERED MARKS OUT · Plan block — WhatsApp button", value: "Get my Round 3 plan" },
      below_wa_text_low: {
        label: "LOWERED MARKS OUT · Plan block — WhatsApp message — {year}",
        long: true,
        value:
          "Hi, I want personal NEET PG counselling after the revised cut off. My NEET PG {year} score: ",
      },
      faq_low: {
        label: "LOWERED MARKS OUT · FAQ, one per line \"question | answer\" — {gen}, {gen_pct}, {pwd}, {pwd_pct}, {res}, {res_pct}, {out_of}, {date}, {o_gen}, {o_pwd}, {o_res}, {o_date}",
        long: true,
        value: [
          "What are the NEET PG {year} qualifying marks for General and EWS? | {gen} out of {out_of}, the {gen_pct} percentile, by NBEMS's notice of {date}. With the result on {o_date} it was {o_gen}.",
          "What are the NEET PG {year} qualifying marks for OBC, SC and ST? | {res} out of {out_of}, the {res_pct} percentile, for SC, ST and OBC candidates and their PwBD candidates. With the result it was {o_res}.",
          "What are the NEET PG {year} qualifying marks for PwBD (PwD)? | {pwd} out of {out_of} ({pwd_pct} percentile) for General PwBD, lowered from {o_pwd}; {res} for SC, ST and OBC PwBD.",
          "What are the passing marks of NEET PG? | NEET PG has no pass mark: it has a qualifying percentile. For {year} the marks are now {gen} for General/EWS, {pwd} for General PwBD and {res} for SC/ST/OBC, out of {out_of}.",
          "Were the NEET PG {year} qualifying marks reduced? | Yes, by NBEMS's notice of {date}. The ranks published with the result do not change. The cut off reduction page has the notice, the earlier years and what happens next.",
          "I qualify only under the revised marks. What should I do? | Follow mcc.nic.in and your state's site for the registration dates, and get ready before they open: a shortlist for your rank band with fee, stipend and bond checked, and your documents in order. In {prev_year}, {after_seats} seats went to candidates who became eligible only after that year's reduction.",
          "Can I get an MD, MS or DNB seat without qualifying NEET PG? | No. Every PG seat, including management and NRI seats, is allotted through counselling among candidates who qualified, and NMC's regulations bar a college from admitting anyone on its own.",
          "Is direct admission in MD/MS possible through management quota? | No. Management, NRI and deemed seats are allotted in counselling too. Anyone offering a PG seat without counselling is offering something no college can legally give.",
        ].join("\n"),
      },
    },
  },
  "page.pg_bond_state": {
    group: "Page: PG bond in a state (official rules)",
    fields: {
      eyebrow: { label: "Hero eyebrow — {session}", value: "Official · {session}" },
      title: { label: "Hero title — {state}", value: "{state} PG bond" },
      accent: { label: "Hero title, coloured part — {session}", value: "and seat leaving rules, {session}" },
      source: {
        label: "Source line — {state}, {session}, {as_of}",
        value:
          "From {state}'s own {session} bulletin, prospectus and orders, and each college's own notice, read on {as_of}. Check the current version before you sign or pay.",
        long: true,
        was: [
          "From {state}'s own {session} bulletin, prospectus and orders, and each college's own notice, read on {as_of}. Each figure links its document; check the current version before you sign or pay.",
        ],
      },
      cta: { label: "Hero button", value: "Check your PG chances" },
      govt_title: { label: "Government bond heading", value: "Government colleges: the service bond" },
      govt_lead: {
        label: "When the government bond is only a lead",
        value:
          "{state}'s own 2026-27 documents do not print the government bond, so no figure is quoted here. The bond is set in the admission papers you sign: ask the college or the state's counselling authority for the years and the amount in writing before you join. Our counsellors check it for your seat.",
        was: [
          "{state}'s own 2026-27 documents do not print the government bond, so the figure here is as listed for the counselling. Our counsellors confirm it with the state's counselling authority before you sign.",
          "No official document confirms the government bond yet. Ask the state's counselling authority before you rely on any figure.",
        ],
        long: true,
      },
      govt_not_notified: { label: "When the state has not notified it — {session}", value: "The state has not notified a service bond for the {session} batch yet.", long: true },
      course_title: { label: "Leaving the course heading", value: "Leaving the course midway" },
      seat_title: { label: "Round-by-round heading", value: "Leaving a seat, round by round" },
      seat_intro: { label: "Round-by-round line", value: "What leaving an allotted seat costs, by round, as the state's own rules print it.", long: true },
      deposit_title: { label: "Deposit heading", value: "Security deposit" },
      private_title: { label: "Private colleges heading", value: "Private and deemed colleges" },
      private_intro: {
        label: "Private colleges line",
        value:
          "The state's rules for private seats, then each college's own bond as its own notice prints it. A college with no bond figure in an official notice says so: its bond is in the admission papers you sign.",
        was: [
          "The state's rules for private seats, then each college's own bond as its own notice prints it. A college whose own notice is not read shows its terms as listed for the counselling.",
          "The state's rules for private seats, then each college's own bond as its own notice prints it. Where we have not read a college's current documents, the row says so.",
          "The state's rules for private seats, then each college's own bond as its own notice prints it. Colleges whose terms are not confirmed yet are named under the table.",
        ],
        long: true,
      },
      ask: {
        label: "Under the college table, when a row has no official bond figure",
        value:
          "A row marked “no official figure” is a college whose 2026-27 bond is not in an official notice or document we hold, so no figure is printed for it. Its bond is set in the admission papers you sign: ask for the years and the amount in writing. Our counsellors check them with the college for your seat.",
        was: [
          "A row marked “as listed for the counselling” shows the college's bond and seat-leaving terms as listed for the 2026 counselling, not its own notice. Our counsellors confirm them with the college before you lock a seat.",
          "Not read yet: ask the college",
          "{n} more colleges: their 2026-27 bond terms are not confirmed in an official document yet. The state's rules above apply to their seats, and our counsellors confirm each college's own terms before you put it on your list.",
        ],
        long: true,
      },
      govt_list_title: { label: "Government colleges heading — {state}", value: "Government colleges in {state}" },
      govt_list_intro: { label: "Government colleges line", value: "The government bond above applies to these colleges as its rules say. Each page has the seats, fees and stipend.", long: true },
      notes_title: { label: "Notes heading", value: "Also in the notices" },
      mcc_line: {
        label: "Line about MCC's seats",
        value: "All India Quota and deemed seats are allotted by MCC, whose own rules apply to leaving them.",
        long: true,
      },
      mcc_link: { label: "Link to MCC's rules", value: "MCC's seat-leaving rules →" },
      faq_title: { label: "FAQ heading — {state}", value: "{state} PG bond: common questions" },
      faq_is_q: { label: "Question: is there a bond — {state}", value: "Is there a PG service bond in {state}?" },
      faq_amount_q: { label: "Question: how much — {state}", value: "How much is the PG bond in {state}?" },
      faq_aiq_q: { label: "Question: AIQ seats — {state}", value: "Does the {state} PG bond apply to All India Quota seats?" },
      faq_leave_q: { label: "Question: leaving a seat — {state}", value: "What is the penalty for leaving a PG seat in {state}?" },
      faq_private_q: { label: "Question: private colleges — {state}", value: "Do private medical colleges in {state} have a PG bond?" },
      lead_title: { label: "Enquiry box heading — {state}", value: "Will the {state} bond fit your plans?" },
      lead_body: {
        label: "Enquiry box line",
        value: "A counsellor weighs each seat's bond, stipend and leaving rules against your plans, before you lock a choice you cannot easily leave.",
        long: true,
      },
      links_title: { label: "Links heading — {state}", value: "{state}: more on PG seats" },
    },
  },
  "page.pg_bond.body": {
    group: "Page: PG service bond — body",
    fields: {
      faq_title: { label: "FAQ heading", value: "PG service bond: common questions" },
      list_title: { label: "College list heading", value: "Every government college's bond" },
      list_intro: {
        label: "College list line",
        value:
          "Open a state for its government colleges. Where the state's own rules have been read, they apply as printed and each college links its page; for the rest, the listing's figures are shown with their caveat.",
        long: true,
        was: [
          "Open a state to see each government college's bond, penalty, seat-leaving terms and first-year stipend. Each college's page has its terms seat type by seat type.",
        ],
      },
      lead_title: { label: "Enquiry box heading", value: "Can you serve the bond that comes with the seat?" },
      lead_body: {
        label: "Enquiry box line",
        value: "A counsellor weighs each seat's stipend, bond and seat-leaving penalty against your plans, before you lock a choice you cannot easily leave.",
        long: true,
      },
    },
  },
  "page.counselling_updates": {
    group: "Page: NEET counselling updates",
    fields: hero({
      eyebrow: { label: "Hero eyebrow — {year}", value: "MCC · NBEMS · state authorities · {year}" },
      title: { label: "Hero title — {year}", value: "NEET counselling {year}:" },
      accent: { label: "Hero title, coloured part", value: "latest updates" },
      subtitle: {
        label: "Hero line — {pg}, {ug}, {authorities}",
        value:
          "The newest NEET PG and NEET UG counselling notices from MCC, NBEMS and {authorities} state authorities — schedules, seat matrices, merit lists, allotments and fee notices — newest first, each linked to the authority's own file.",
        long: true,
      },
      pg_title: { label: "Heading: NEET PG", value: "NEET PG counselling notices" },
      ug_title: { label: "Heading: NEET UG", value: "NEET UG counselling notices" },
      empty: { label: "When a list is empty", value: "No new notice in the last 75 days." },
      note: {
        label: "Under the lists",
        value: "Every notice opens the authority's own file. A counselling authority can change a date after a notice; its latest notice is the final word.",
        long: true,
      },
    }),
  },
  "page.md_vs_dnb": {
    group: "Page: MD/MS vs DNB",
    fields: hero({
      eyebrow: { label: "Hero eyebrow — {year}", value: "NEET PG {year} · seats, cut off, stipend" },
      title: { label: "Hero title", value: "MD/MS vs DNB:" },
      accent: { label: "Hero title, coloured part", value: "what the numbers say" },
      subtitle: {
        label: "Hero line — {mdms_seats}, {dnb_seats}, {dnb_hospitals}, {year}",
        value:
          "MCC's {year} counselling has {mdms_seats} MD/MS seats (All India Quota, deemed and central universities) and {dnb_seats} DNB and NBE diploma seats at {dnb_hospitals} hospitals. Both come through the same NEET PG counselling; what differs is where you train, what it costs, what it pays — and how far down the list each seat goes.",
        long: true,
      },
      answer: {
        label: "The answer under the title — {deeper}, {compared}, {round} (blank hides it)",
        value: "In {round}, DNB's last Open seat went further down the list than MD/MS All India Quota's in {deeper} of {compared} branches.",
      },
      table_title: { label: "Heading: branch by branch — {round}", value: "MD/MS vs DNB, branch by branch: {round}" },
      table_intro: {
        label: "Under that heading",
        value: "The last All India Rank admitted on an Open seat — All India Quota for MD/MS, MCC's DNB quota for DNB — only where three or more colleges took the branch, with the NEET PG score that rank held. Seats are MCC's seat matrix.",
        long: true,
      },
      diff_title: { label: "Heading: how they differ", value: "How MD/MS and DNB differ" },
      diff: {
        label: "Rows, one a line: what | MD/MS | DNB",
        value: [
          "Awarded by | The university of an NMC-permitted medical college | The National Board of Examinations in Medical Sciences (NBEMS)",
          "Where you train | A medical college and its teaching hospital | A hospital NBEMS has accredited — government, corporate, trust or a medical college",
          "How seats are allotted | NEET PG counselling: MCC's All India Quota, deemed and central rounds, and the state's own rounds | NEET PG counselling: MCC's DNB quota; some states allot their government DNB seats in their own rounds",
          "Final exam | The university's exam | NBEMS's national exit exam, theory and practical",
          "Teaching jobs | Eligible for medical college faculty posts | Accepted for faculty posts on conditions NMC sets — check NMC's current teacher-eligibility rules if you aim to teach",
        ].join("\n"),
        long: true,
      },
      money_title: { label: "Heading: stipend and fee", value: "Stipend and fee: MD/MS vs DNB" },
      money_note: {
        label: "Caveat under the stipend and fee figures — {session}",
        value: "One figure per hospital, as listed for the {session} counselling — not an official notice. Confirm with the college or hospital before you pay a fee or sign a bond.",
        long: true,
      },
      counsel: { label: "Counsellor card topic", value: "MD/MS or DNB" },
    }),
  },
  "page.new_colleges": {
    group: "Page: new medical colleges",
    fields: hero({
      eyebrow: { label: "Hero eyebrow — {session}", value: "NMC's register · AY {session}" },
      title: { label: "Hero title", value: "New medical colleges" },
      accent: { label: "Hero title, coloured part — {year}", value: "{year}" },
      subtitle: {
        label: "Hero line — {n}, {seats}, {govt}, {govt_seats}, {private}, {private_seats}, {session}",
        value:
          "NMC has permitted {n} new medical colleges for {session}, with {seats} MBBS seats: {govt} government colleges ({govt_seats} seats) and {private} private ({private_seats} seats). Each is listed below with its state, seats and the date NMC granted its Letter of Permission.",
        long: true,
      },
      answer: {
        label: "The answer under the title — {n}, {seats}, {top_state}, {top_n}, {year}",
        value: "{n} new MBBS colleges with {seats} seats in {year}; {top_state} has the most ({top_n}).",
      },
      states_title: { label: "Heading: by state", value: "New medical colleges by state" },
      list_title: { label: "Heading: every college — {year}", value: "Every new medical college in {year}" },
      list_note: {
        label: "Under the list",
        value: "Seats are NMC's approved MBBS intake for the first batch. A new college admits under a Letter of Permission (LoP), which NMC renews year by year until its first batch finishes and the course is recognised.",
        long: true,
      },
      prev_title: { label: "Heading: the year before — {prev}", value: "New medical colleges in {prev}" },
      raised_title: { label: "Heading: colleges that raised their MBBS seats", value: "Colleges that raised their MBBS seats" },
      counsel_title: { label: "Counsellor block heading", value: "A new college on your list? Check it before you fill it." },
      counsel_body: {
        label: "Counsellor block text",
        value: "A new college has no closing rank of its own yet, its fee may not be published, and its hospital and faculty are what NMC inspects for the LoP. Our counsellors check each one — and where it should sit in your order — before you lock choices.",
        long: true,
      },
      source: { label: "Source line — {date}", value: "Source: National Medical Commission, college and course register (updated {date}).", long: true },
    }),
  },
  "page.methodology": {
    group: "Page: how we check our data",
    fields: hero({
      eyebrow: { label: "Hero eyebrow", value: "Our sources and checks" },
      title: { label: "Hero title", value: "How we check" },
      accent: { label: "Hero title, coloured part", value: "every figure" },
      subtitle: {
        label: "Hero line — {nmc_colleges}, {ranks}, {counsellings}",
        value:
          "Every cut off, seat count, fee and stipend on this site comes from a document an authority or a college published: {ranks} closing-rank records from {counsellings} counsellings, and the register of {nmc_colleges} medical colleges. This page says where each kind of figure comes from, what we check, and what we never publish.",
        long: true,
      },
      sources_title: { label: "Heading: where the figures come from", value: "Where the figures come from" },
      sources: {
        label: "Sources, one a line: name | what we take from it",
        value: [
          "Medical Counselling Committee (MCC) | All India Quota, deemed and central university results round by round, the seat matrix, the seats added after a round, and the counselling schedule — from MCC's own result files and notices.",
          "National Board of Examinations (NBEMS) | NEET PG results: the score each rank held, and DNB seats.",
          "National Medical Commission (NMC) | Every medical college and course in India with its approved seats, ownership and founding year — from NMC's college and course register.",
          "State counselling authorities | Each state's round results, merit lists and notices, from the authority's own website.",
          "Colleges and universities | 2026-27 fees, read from the college's or university's own fee notice, marked with the session and whether the figure is tuition alone.",
          "NIRF, Ministry of Education | College ranks, from the official NIRF Medical list.",
        ].join("\n"),
        long: true,
      },
      checks_title: { label: "Heading: what we check", value: "What we check before a figure goes on a page" },
      checks: {
        label: "Checks, one a line: title | text",
        value: [
          "Every figure has a document behind it | A figure on a data page traces to a published result, register or notice. Counts, medians and ranges are worked out from those records, never typed in by hand.",
          "Totals must add up | A result is used only when its rows add up to the totals the authority prints, and each year is compared with the year before; anything that moves too far is checked by a person against the source.",
          "One row is one seat | Every figure on a row belongs to the same college, course, quota and category. A government seat's rank is never shown beside a management seat's fee.",
          "Group figures need three colleges | A range or a last-rank-admitted figure is shown only across three or more colleges, so it never stands in for one college's seat.",
          "Fees carry their year | A fee shows the session it is for and whether it is tuition alone. A whole-course figure is never called a year's fee, and a figure we hold only from a listing is shown as a bracket and marked as such.",
          "Listings are labelled | Where a bond, penalty or stipend comes from a listing rather than an authority's notice, the page says so and asks you to confirm with the state's notice or the college before you pay or sign.",
        ].join("\n"),
        long: true,
      },
      never_title: { label: "Heading: what we never publish", value: "What we never publish" },
      never: {
        label: "One a line",
        value: [
          "A college's exact closing rank — college pages show a band and the chance in words; a counsellor takes you through the detail.",
          "A promise of a seat. Counselling allots seats; nobody can promise one.",
          "A discount, donation or 'direct admission' the college does not publish itself.",
          "A fee without its year, or a stock photo presented as a named college.",
        ].join("\n"),
        long: true,
      },
      fix_title: { label: "Heading: corrections", value: "Found a figure that does not match?" },
      fix: {
        label: "Corrections text",
        value:
          "Send us the authority's or the college's notice on WhatsApp or by email. We check it against the source and correct the page; the page's date moves whenever its data changes.",
        long: true,
      },
      reviewer: {
        label: "Who reviews — {name}, {role}",
        value: "Data pages are reviewed by {name}, {role}, with the counselling team that works these rounds every year.",
        long: true,
      },
    }),
  },
  "page.open_data.hero": {
    group: "Page: Open data",
    fields: hero({
      eyebrow: { label: "Hero eyebrow", value: "Open data · free with a link" },
      title: { label: "Hero title", value: "NEET counselling data," },
      accent: { label: "Hero title, coloured part", value: "free to use" },
      subtitle: {
        label: "Hero line",
        value: "Cutoffs, stipends and fees compiled from the counselling authorities' published results. Download any table as CSV, embed it on your site, or quote it — with a link back to the source.",
        long: true,
      },
      source: { label: "Source line", value: "Free to use, with a link to AdmissionHands as the source.", long: true },
      visual_title: { label: "Card title", value: "Datasets" },
    }),
  },
  "page.stipend_report.hero": {
    group: "Page: Stipend report",
    fields: hero({
      eyebrow: { label: "Hero eyebrow", value: "Report · October 2026" },
      title: { label: "Hero title", value: "What a PG resident earns," },
      accent: { label: "Hero title, coloured part", value: "state by state" },
      subtitle: {
        label: "Hero line — {colleges}, {states}",
        value: "First-year MD/MS stipends at {colleges} medical colleges, across {states} states.",
        long: true,
        was: [
          "First-year MD/MS stipends published by {colleges} colleges and DNB hospitals, across {states} states.",
          "First-year MD/MS stipends published by {colleges} medical colleges, compiled across {states} states."],
      },
      cta: { label: "Hero button", value: "See every state's stipend" },
      source: {
        label: "Source line",
        value: "First year, per month. Each college counts once: its own document, else its state's order for government colleges, else the figure listed for the counselling. Each state's official rate is on its stipend page.",
        long: true,
        was: [
          "Stipends as listed for the counselling (first year, per month, the latest year listed), not an official notice. Each state's official rate from its own order is on its stipend page.",
          "From each college's own published stipend: first year, per month, the latest year it published one.",
          "Every figure is computed from each college's own published stipend when the page is opened — nothing is typed in.",
        ],
      },
      visual_title: { label: "Chart title", value: "Highest-paying states" },
    }),
  },
  // /neet-pg-counselling/<year>/<round> (2026-10-21): built by itself from MCC's result PDF — see lib/mccResults.ts.
  "page.pg_round.hero": {
    group: "Page: NEET PG round result",
    fields: hero({
      eyebrow: { label: "Hero eyebrow — {year}, {kind_label}", value: "NEET PG {year} · MCC · {kind_label}" },
      title: { label: "Hero title — {year}, {round}", value: "NEET PG {year} {round} counselling result:", was: ["NEET PG {year} {round} result:"] },
      accent_live: { label: "Hero title, coloured part, result read — {total}", value: "{total} seats allotted" },
      subtitle_live: {
        label: "Hero line, result read — {round_lc}",
        value:
          "MCC's {round_lc} allotment for the All India Quota, deemed universities, central universities' quotas and DNB, read from MCC's own result PDF: seats by branch, quota, category and state, and the last rank admitted in each branch.",
        long: true,
      },
      accent_out: { label: "Hero title, coloured part, PDF just out", value: "out now" },
      subtitle_out: {
        label: "Hero line, result just out — {detected}",
        value:
          "MCC published the result at {detected}. MCC's own PDF is linked below, and the seat allotment analysis — branch-wise last ranks, seats by quota, category and state — follows here shortly.",
        long: true,
        was: [
          "MCC published it at {detected}. This page is reading the PDF now and fills itself in within a few minutes. MCC's own PDF is linked below.",
        ],
      },
      subtitle_failed: {
        label: "Hero line, result out, analysis not ready — {detected}",
        value: "MCC published the result at {detected}. MCC's own PDF is linked below.",
        long: true,
        was: [
          "MCC published it at {detected}, but its PDF could not be read automatically. Our team is on it. Meanwhile, MCC's own PDF is linked below.",
        ],
      },
      accent_due: { label: "Hero title, coloured part, MCC's schedule prints the result's day — {expected}", value: "due on {expected}" },
      accent_pending: { label: "Hero title, coloured part, not out — {expected}", value: "expected around {expected}" },
      accent_pending_nodate: { label: "Hero title, coloured part, not out, no date", value: "not out yet" },
      // Owner, 2026-11-17 ("date bhi galat… chije change hoti rehti hai"): once MCC's scheduled day has passed and the
      // result is not out, the page says so instead of "expected around" a past date.
      accent_overdue: { label: "Hero title, coloured part, MCC's date passed and not out", value: "not out yet, later than MCC's schedule" },
      // 2026-11-17: MCC kept Round 2's result on hold (Madras High Court's interim stay, Notice No. 10). Shown while the
      // round's row in "NEET PG · MCC schedule" carries `hold` (MCC's reason, as {hold}).
      accent_hold: { label: "Hero title, coloured part, MCC has put the round on hold", value: "on hold" },
      subtitle_hold: {
        label: "Hero line, round on hold — {round}, {hold} (the reason, from the schedule row)",
        value:
          "MCC has kept the {round} result on hold: {hold}. It is here the moment MCC declares it: MCC's own PDF, seats allotted by branch, quota, category and state, and the last rank admitted in each branch. Do not pay a fee or join on the basis of any unofficial list.",
        long: true,
      },
      // 2026-12-20: Round 3's choice filling was back on 10 Dec without new dates, and the page still said "on hold". Shown
      // while the schedule row carries `resumed` beside `hold`.
      accent_resumed: { label: "Hero title, coloured part, the round moves again after a hold, no dates yet", value: "not out yet" },
      subtitle_resumed: {
        label: "Hero line, the round moves again after a hold — {round}, {resumed} (from the schedule row)",
        value:
          "MCC has not declared the {round} result yet. {resumed}. The result is here the moment MCC declares it: MCC's own PDF, seats allotted by branch, quota, category and state, and the last rank admitted in each branch. Do not pay a fee or join on the basis of any unofficial list.",
        long: true,
      },
      subtitle_overdue: {
        label: "Hero line, MCC's date passed and not out — {round}, {result_date}, {expected}",
        value:
          "MCC's schedule put the {round} result on {result_date}, and MCC has not published it yet. It is here the moment MCC does: MCC's own PDF, seats allotted by branch, quota, category and state, and the last rank admitted in each branch.",
        long: true,
      },
      subtitle_pending: {
        label: "Hero line, not out — {round}, {window}",
        value:
          "{round} of MCC's counselling runs {window}. The moment MCC publishes the result, it is here: MCC's own PDF, seats allotted by branch, quota, category and state, and the last rank admitted in each branch.",
        long: true,
        was: [
          "{round} of MCC's counselling runs {window}. This page builds itself from MCC's result as soon as it is published: around result day we check MCC's site every two minutes.",
        ],
      },
      subtitle_pending_nodate: {
        label: "Hero line, not out, no date — {round_lc}",
        value:
          "The moment MCC publishes the {round_lc} result, it is here: MCC's own PDF, seats allotted by branch, quota, category and state, and the last rank admitted in each branch.",
        long: true,
        was: ["This page builds itself from MCC's {round_lc} result as soon as it is published: around result day we check MCC's site every two minutes."],
      },
      mcc_link: { label: "Button to MCC's PDF", value: "Open MCC's result PDF" },
      cta: { label: "Hero button", value: "Enter your PG rank — see your chances" },
      cta_live: { label: "Hero button once the result is out — {next_round}", value: "See your {next_round} chances with your rank" },
      source_live: {
        label: "Source line, result read — {kind}, {source_title}",
        value: "From MCC's {kind} result PDF ({source_title}). The allotment list is MCC's own; every count and rank here comes from it.",
        long: true,
        was: [
          "From MCC's {kind} result PDF ({source_title}), read automatically on {published}. The allotment list is MCC's; the counts and ranks here are computed from it.",
          "From MCC's {kind} result PDF ({source_title}), updated {published}. The allotment list is MCC's; the counts and ranks here are computed from it.",
        ],
      },
      source_archive: {
        label: "Source line, an earlier year's result — {kind}, {source_title}",
        value: "From MCC's {kind} result PDF ({source_title}). The allotment list is MCC's; the counts and ranks here are computed from it.",
        long: true,
      },
      source_pending: {
        label: "Source line, not out — {prev_year}",
        value: "Dates from MCC's schedule, which it revises in most years. Last year's figures are from MCC's {prev_year} result PDF.",
        long: true,
      },
      visual_title: { label: "Chart title", value: "Seats allotted, by branch" },
      visual_caption: { label: "Chart caption — {round_lc}, {year}", value: "Largest branches in {round_lc}, {year}" },
      visual_title_waiting: { label: "Card title before the result is read — {round}", value: "{round} at a glance" },
      faq_title: { label: "FAQ heading — {year}, {round_lc}", value: "NEET PG {year} {round_lc} result: common questions" },
    }),
  },
  "page.pg_round.body": {
    group: "Page: NEET PG round result — body",
    fields: {
      status_final: { label: "Badge: final result", value: "Final result" },
      status_provisional: { label: "Badge: provisional result", value: "Provisional result" },
      status_result: { label: "Badge: result", value: "Result" },
      status_out: { label: "Badge: PDF just out", value: "Just published" },
      status_pending: { label: "Badge: not out", value: "Awaited" },
      fact_result_date: { label: "Card fact: the result's day, as MCC's schedule prints it", value: "Result date, MCC's schedule" },
      fact_window: { label: "Card fact: MCC's dates", value: "MCC's dates" },
      fact_join: { label: "Card fact: join by", value: "Join by" },
      // An earlier year's page to the running year's same round (2027-01-02: 2025's and 2024's pages were shown for
      // "neet pg round 3 result" and had no link to 2026's).
      now_link: { label: "Earlier year's page: link to the running year's round — {current}, {round}", value: "NEET PG {current} {round} result" },
      now_note_due: { label: "Earlier year's page: beside that link, the date known — {current_due}", value: "Due on {current_due} as per MCC's schedule. Dates, choice filling and rules." },
      now_note_out: { label: "Earlier year's page: beside that link, the result out", value: "MCC's result PDF, seat allotment and branch-wise cut off." },
      now_note: { label: "Earlier year's page: beside that link, no date", value: "This year's dates, rules and result." },
      news_title: { label: "MCC's notices on the round: heading — {year}, {round}", value: "NEET PG {year} {round} latest news: MCC's notices" },
      news_intro: {
        label: "MCC's notices on the round: line",
        value: "Newest first, each linked to MCC's own notice. A later notice replaces an earlier one.",
        long: true,
      },
      faq_due_q: { label: "Question, awaited round with MCC's date — {year}, {round_lc}", value: "What is the NEET PG {year} {round_lc} result date?" },
      faq_due_a: {
        label: "Answer — {expected}, {year}, {round_lc}, {reporting}",
        value:
          "MCC's schedule puts the NEET PG {year} {round_lc} result on {expected}. Reporting and joining follow: {reporting}. MCC has changed its dates before, so check its latest notice, linked on this page.",
        long: true,
      },
      faq_time_q: { label: "Question, awaited round: the time of day — {year}, {round_lc}", value: "At what time will the NEET PG {year} {round_lc} result be out?" },
      faq_time_a: {
        label: "Answer — {past_times} (this year's earlier rounds), {year}",
        value: "MCC's schedule gives a date, not a time. In this year's earlier rounds the result was on MCC's site at different hours: {past_times}.",
        long: true,
      },
      faq_isout_q: { label: "Question, awaited round: is it out — {year}, {round_lc}", value: "Is the NEET PG {year} {round_lc} result out?" },
      faq_isout_a: {
        label: "Answer — {expected}, {round_lc}",
        value:
          "It is due on {expected} as per MCC's schedule. When MCC publishes it, its result PDF is linked at the top of this page, with the seats allotted and the last rank admitted, branch by branch.",
        long: true,
      },
      dates_title: { label: "Dates table heading — {round}, {year}", value: "NEET PG {year} {round} dates" },
      dates_intro: {
        label: "Dates table line",
        value: "Every step of the round as MCC's latest schedule prints it. MCC revises its schedule in most years — check its notice before a deadline.",
        was: ["Every step of the round as MCC's tentative schedule prints it. MCC revises its schedule in most years — check its notice before a deadline."],
        long: true,
      },
      dates_registration: { label: "Dates row: registration", value: "Registration and fee payment" },
      dates_choice_filling: { label: "Dates row: choice filling", value: "Choice filling" },
      dates_choice_locking: { label: "Dates row: choice locking", value: "Choice locking" },
      dates_result: { label: "Dates row: result", value: "Result" },
      dates_reporting: { label: "Dates row: reporting", value: "Reporting and joining" },
      dates_source: { label: "Dates source link", value: "MCC's schedule" },
      // The round's window and joining dates for MCC and the states (admin's schedule), shown before MCC posts its steps.
      dates_aiq_window: { label: "Dates row: MCC's round (All India Quota, deemed, central)", value: "MCC round (All India Quota, deemed, central)" },
      dates_aiq_join: { label: "Dates row: last date to join, MCC", value: "Last date to join (MCC)" },
      dates_state_window: { label: "Dates row: the states' same round", value: "State counselling round" },
      dates_state_join: { label: "Dates row: last date to join, states", value: "Last date to join (state)" },
      // The round's rules from MCC's bulletin (2026-11-20).
      rules_eyebrow: { label: "Rules: small heading — {year}", value: "MCC's {year} bulletin" },
      rules_title: { label: "Rules: heading — {round}", value: "Who can take part, and the {round} rules" },
      rules_intro: {
        label: "Rules: line under the heading",
        value: "Each rule as MCC's information bulletin states it. They decide whether a seat can be left, upgraded or lost — read them before you fill choices.",
        long: true,
      },
      rules_who: { label: "Rules: who can take part", value: "Who can take part" },
      rules_register: { label: "Rules: registration", value: "Registration" },
      rules_seats: { label: "Rules: seats", value: "Seats" },
      rules_choices: { label: "Rules: choices", value: "Choices" },
      rules_after: { label: "Rules: after the result", value: "After the result" },
      rules_upgrade: { label: "Rules: upgrades", value: "Upgrades" },
      rules_leaving: { label: "Rules: leaving the seat", value: "Leaving the seat" },
      reduction_link: {
        label: "Round 3 and stray pages of the running year — link to the cut off reduction page",
        value: "NEET PG cut off reduction: this year's status, and who got a seat after last year's",
      },
      vacancy_link: {
        label: "Round 3 page of the running year — link to MCC's Round 3 vacant seats, branch wise",
        value: "MCC's Round 3 vacant seats, branch wise: clear and virtual vacancies by branch, seat type and state",
      },
      // A round that was on hold and moves again without new dates (2026-12-20, Round 3).
      faq_h_out_q: { label: "Question, after a hold: is the result out — {year}, {round_lc}", value: "Is the NEET PG {year} {round_lc} result out?" },
      faq_h_out_a: {
        label: "Answer — {year}, {round_lc}, {resumed}",
        value:
          "Not yet. MCC has not declared the NEET PG {year} {round_lc} result. {resumed}. When MCC posts the result PDF, this page links it and shows the seats allotted and the last rank admitted, branch by branch.",
        long: true,
      },
      faq_h_when_q: { label: "Question, after a hold: the result date — {year}, {round_lc}", value: "When will the NEET PG {year} {round_lc} result be declared?" },
      faq_h_when_a: {
        label: "Answer — {round_lc}",
        value:
          "MCC has not given a date. The {round_lc} dates in its earlier schedule no longer hold, and a new date is official only when it is in a notice on mcc.nic.in. The result follows once choice filling and locking have closed. MCC's new dates go on this page when it posts them.",
        long: true,
      },
      faq_h_choice_q: { label: "Question, after a hold: choice filling — {year}, {round_lc}", value: "Is NEET PG {year} {round_lc} choice filling open, and what is the last date?" },
      faq_h_choice_a: {
        label: "Answer — {resumed}",
        value: "{resumed}. Since no last date is posted, fill and lock your choices on mcc.nic.in early, and check MCC's site daily for a closing notice.",
        long: true,
      },
      faq_h_why_q: { label: "Question, after a hold: why — {year}, {round_lc}", value: "Why was NEET PG {year} {round_lc} put on hold?" },
      faq_h_why_a: { label: "Answer — {hold} (from the schedule row)", value: "MCC put the round on hold: {hold}.", long: true },
      // An awaited round's questions, as searched ("neet pg round 3 date", "… rules", "… registration", "… eligibility",
      // "can i resign round 3 seat", "… cut off 2025", "what is mop up round in neet pg"; 2026-11-20).
      faq_r_when_q: { label: "Question, awaited round: dates — {year}, {round_lc}", value: "When is NEET PG {year} {round_lc}?" },
      faq_r_when_a: {
        label: "Answer — {round_lc}, {window}, {join_by}, {state_window}, {state_join_by}",
        value:
          "As per MCC's schedule, the All India {round_lc} (with deemed and central universities) runs {window}, with joining by {join_by}. The states' {round_lc} runs {state_window}, with joining by {state_join_by}. MCC posts the step dates — registration, choice filling, result — in its notice for the round, and they appear on this page the same day.",
        long: true,
      },
      faq_r_who_q: { label: "Question, awaited round: who can take part — {round_lc}", value: "Who can take part in NEET PG {round_lc}?" },
      faq_r_who_a: { label: "Answer — {who_rule} (MCC's bulletin)", value: "{who_rule}", long: true },
      faq_r_register_q: { label: "Question, awaited round: registration — {round_lc}", value: "Do I need to register again for NEET PG {round_lc}?" },
      faq_r_register_a: { label: "Answer — {register_rule} (MCC's bulletin)", value: "{register_rule}", long: true },
      faq_r_seats_q: { label: "Question, awaited round: seats — {round_lc}", value: "Which seats are offered in NEET PG {round_lc}?" },
      faq_r_seats_a: { label: "Answer — {seats_rule} (MCC's bulletin)", value: "{seats_rule}", long: true },
      faq_r_leave_q: { label: "Question, awaited round: resigning — {round_lc}", value: "Can I resign a NEET PG {round_lc} seat?" },
      faq_r_leave_a: { label: "Answer — {leave_rule} (MCC's rule for the round)", value: "{leave_rule}", long: true },
      faq_r_upgrade_q: { label: "Question, awaited round: upgrading — {round_lc}", value: "Can I upgrade into NEET PG {round_lc}?" },
      faq_r_upgrade_a: { label: "Answer — {upgrade_rule} (MCC's rule for the round)", value: "{upgrade_rule}", long: true },
      faq_r_prev_q: { label: "Question, awaited round: last year's cut off — {prev_year}, {round_lc}", value: "What was the NEET PG {prev_year} {round_lc} cut off?" },
      faq_r_prev_a: {
        label: "Answer — {prev_year}, {round_lc}, {prev_aiq_open_last}, {prev_aiq_colleges}, {prev_total}",
        value:
          "In {prev_year}'s {round_lc}, the last All India Quota Open rank admitted was {prev_aiq_open_last}, across {prev_aiq_colleges} colleges, and the round allotted {prev_total} seats. The branch-wise cut off by category, for AIQ, deemed and DNB seats, is in the table on this page.",
        long: true,
      },
      faq_r_alias_q: { label: "Question, awaited round: its other name — {round_lc}", value: "Is NEET PG {round_lc} the mop-up round?" },
      faq_r_alias_a: {
        label: "Answer — {alias}, {round_lc}",
        value:
          "Yes. MCC's bulletin also calls it the {alias}. After it comes only the stray vacancy round, which is open only to candidates holding no seat.",
        long: true,
      },
      faq_dates_q:{ label: "Question: the round's dates — {year}, {round_lc}", value: "When is NEET PG {year} {round_lc} choice filling?" },
      faq_dates_a: {
        label: "Answer — {choice_filling}, {choice_locking}, {registration}, {result_date}, {reporting}",
        value:
          "As per MCC's latest schedule, choice filling runs {choice_filling} and choice locking {choice_locking}. Registration and fee payment: {registration}. The result is due on {result_date}, and reporting is {reporting}.",
        was: [
          "As per MCC's tentative schedule, choice filling runs {choice_filling} and choice locking {choice_locking}. Registration and fee payment: {registration}. The result is due on {result_date}, and reporting is {reporting}.",
        ],
        long: true,
      },
      fact_matrix: { label: "Card fact: seats in MCC's matrix — {year}", value: "Seats in MCC's {year} matrix" },
      fact_published: { label: "Card fact: published on MCC", value: "On MCC since" },
      fact_reading: { label: "Card fact: the analysis", value: "Seat-wise analysis", was: ["This page"] },
      fact_reading_now: { label: "Card fact value: analysis coming", value: "Coming up shortly", was: ["Reading MCC's PDF"] },
      fact_reading_failed: { label: "Card fact value: analysis not ready", value: "Open MCC's PDF below", was: ["PDF not readable — team informed"] },
      mcc_box_title: { label: "Box heading: MCC's PDF", value: "MCC's result PDF" },
      updating_note: {
        label: "Note while MCC's newer result is added",
        value: "MCC has posted an updated result; its PDF is linked on this page. The figures below are from MCC's earlier list.",
        long: true,
        was: [
          "MCC posted an updated result at {detected}. This page is reading it now; the figures below are from the earlier PDF until it finishes.",
          "MCC posted an updated result at {detected}. The figures below are from the earlier list and will be updated shortly.",
        ],
      },
      insight_total: { label: "Card: seats allotted", value: "Seats allotted" },
      insight_total_note: { label: "Card note: seats allotted", value: "All India Quota, deemed, central universities and DNB" },
      insight_fresh: { label: "Card: fresh allotments", value: "Fresh allotments" },
      insight_fresh_note: { label: "Card note: fresh allotments", value: "candidates with no seat before this round" },
      insight_upgraded: { label: "Card: upgrades", value: "Upgrades" },
      insight_upgraded_note: { label: "Card note: upgrades", value: "moved to a seat they ranked higher" },
      insight_aiq: { label: "Card: last AIQ open rank", value: "Last All India Open rank admitted" },
      insight_aiq_note: { label: "Card note: last AIQ open rank — {aiq_colleges}", value: "across {aiq_colleges} colleges" },
      insight_prev: { label: "Card: last year — {prev_year}", value: "Seats allotted in {prev_year}" },
      insight_prev_note: { label: "Card note: last year — {round_lc}", value: "same round, MCC" },
      cuts_title: { label: "Branch table heading — {round_lc}", value: "Branch-wise last rank admitted, {round_lc}" },
      cuts_intro: {
        label: "Branch table line",
        value:
          "The highest rank admitted in each branch, by seat type and category. A rank is shown only where three or more colleges admitted in that branch and category, so no single college's cut-off appears here.",
        long: true,
      },
      cuts_search: { label: "Branch search placeholder", value: "Search a branch, e.g. radiology" },
      cuts_none: { label: "Branch search, nothing found", value: "No branch matches that." },
      cuts_note: {
        label: "Note under the branch table",
        value: "– means fewer than three colleges admitted in that category, or none. Ranks are All India ranks from MCC's list.",
        long: true,
      },
      cuts_note_prev: {
        label: "Note under the branch table, when last year is shown — {prev_year}",
        value: "The smaller figure under a rank is the same round in {prev_year}.",
        long: true,
      },
      stat_colleges: { label: "Hero figure: colleges in the All India Quota", value: "AIQ colleges" },
      stat_aiq: { label: "Hero figure: last AIQ open rank", value: "Last AIQ Open rank" },
      stat_prev_total: { label: "Hero figure: last year's seats — {prev_year}", value: "Seats allotted, {prev_year}" },
      stat_prev_upgrades: { label: "Hero figure: last year's upgrades — {prev_year}", value: "Upgrades, {prev_year}" },
      stat_prev_aiq: { label: "Hero figure: last year's last AIQ open rank — {prev_year}", value: "Last AIQ Open rank, {prev_year}" },
      nav_all: { label: "Link: every round this year — {year}", value: "All {year} rounds" },
      process_link: { label: "Link: how counselling works", value: "How NEET PG counselling works, round by round" },
      quota_title: { label: "Quota heading", value: "Seats by quota" },
      quota_intro: { label: "Quota line", value: "Every quota in MCC's list, as MCC names it.", long: true },
      category_title: { label: "Category heading", value: "Seats by category" },
      category_intro: { label: "Category line", value: "By the category the seat was allotted in, which can differ from the candidate's own.", long: true },
      programme_title: { label: "Programme heading", value: "MD, MS, diploma and DNB" },
      state_title: { label: "State heading", value: "Seats by state" },
      state_intro: { label: "State line", value: "Where the allotted seats are. These are MCC's seats only; each state's own quota is counselled by the state.", long: true },
      prev_title: { label: "Last year heading — {prev_year}, {round_lc}", value: "How {round_lc} went in {prev_year}" },
      prev_intro: {
        label: "Last year line — {prev_year}",
        value: "From MCC's {prev_year} result PDF — the closest guide until this year's result is out.",
        long: true,
      },
      watch_reload: { label: "Pop-up when the result moves on", value: "MCC's result is in — loading it now" },
      // The result-day card, high on the page: the moment a counsellor is worth a call.
      decide_eyebrow: { label: "Result-day card: small heading — {round}", value: "{round} · what to do next" },
      decide_title_pending: { label: "Result-day card heading, before the result — {round_lc}", value: "Plan your {round_lc} move before the result is out" },
      decide_body_pending: {
        label: "Result-day card line, before the result",
        value:
          "Once the result is out you have days, not weeks, to report — and after rounds 1 and 2, to decide whether to keep your seat or try for a better one; a round 3 seat, once joined, can be neither resigned nor upgraded. A counsellor plans it with you before the result, not after.",
        long: true,
      },
      decide_title_live: { label: "Result-day card heading, after the result — {round_lc}", value: "Got a seat in {round_lc}? Decide before you report." },
      decide_body_live: {
        label: "Result-day card line, after the result — {next_round}",
        value:
          "Keep it, or try for a better one in {next_round}? No seat yet — what can your rank still reach? A counsellor goes through your allotment and your options with you.",
        long: true,
      },
      decide_fact: {
        label: "Result-day card fact — {prev_year}, {next_upgrades}, {next_round}",
        value: "In {prev_year}, {next_upgrades} candidates who already held a seat moved to a better one in {next_round}.",
        long: true,
      },
      decide_join: { label: "Result-day card: reporting date — {join_by}", value: "Reporting closes {join_by}, as MCC's schedule says." },
      // Once the round's reporting date has passed (2026-11-05: the Round 1 page still said "closes 2 Nov" on 5 Nov).
      decide_title_closed: { label: "Result-day card heading, reporting over — {round_lc}, {next_round}", value: "{round} reporting is over. Plan {next_round} now." },
      decide_body_closed: {
        label: "Result-day card line, reporting over — {next_round}",
        value:
          "Fresh seats and upgrades come in {next_round}. Whether you joined a seat or not, a counsellor plans your choices and whether to take part before MCC's dates open.",
        long: true,
      },
      decide_join_past: { label: "Result-day card: reporting date, passed — {join_by}, {round}", value: "{round} reporting closed on {join_by}." },
      decide_wa: { label: "Result-day card: WhatsApp button", value: "Talk to a counsellor on WhatsApp" },
      decide_wa_text: { label: "Result-day card: the WhatsApp message — {year}, {round}", value: "Hi Admission Hands, I need help with my NEET counselling {year} {round} result.", was: ["Hi Admission Hands, I need help with my NEET PG {year} {round} result."] },
      decide_call: { label: "Result-day card: call button", value: "Call a counsellor" },
      decide_predictor: { label: "Result-day card: predictor link", value: "Or check your chances with your rank" },
      cuts_more: { label: "Branch table: show every branch — {count}", value: "Show all {count} branches" },
      // The alerts bar on every page, while a round's result is new.
      alert_out: { label: "Alerts bar, result just out — {year}, {round}", value: "NEET PG {year} {round} result declared — check your seat allotment" },
      alert_live: {
        label: "Alerts bar, analysis up — {year}, {round}, {total}",
        value: "NEET PG {year} {round} result: {total} seats allotted — branch-wise cutoff & analysis",
      },
      next_title: { label: "Next steps heading — {round_lc}", value: "After the {round_lc} result" },
      next_items: {
        label: "Next steps, one per line — {join_by}",
        value:
          "Check your allotment in your MCC login: the allotment letter names the college, course, quota and category.\nReport to the allotted college with your original documents by {join_by}, as MCC's schedule says.\nDecide before reporting whether you will take part in the next round. What you can do with this round's seat is set by MCC's rules for the year; our counselling process page goes round by round.\nIf you are unsure, talk to a counsellor first. A seat given up cannot be taken back.",
        long: true,
      },
      next_items_closed: {
        label: "Next steps once the round's reporting date has passed, one per line — {round_lc}, {join_by}, {next_round}",
        value:
          "Reporting for {round_lc} closed on {join_by}.\nIf you joined a seat, what you can do with it in {next_round} is set by MCC's rules for the year; our counselling process page goes round by round.\nThe dates for {next_round} are on this site and MCC's the moment MCC announces them.",
        long: true,
      },
      next_items_nodate: {
        label: "Next steps when MCC has no joining date yet, one per line",
        value:
          "Check your allotment in your MCC login: the allotment letter names the college, course, quota and category.\nReport to the allotted college with your original documents within the dates MCC gives.\nDecide before reporting whether you will take part in the next round. What you can do with this round's seat is set by MCC's rules for the year; our counselling process page goes round by round.\nIf you are unsure, talk to a counsellor first. A seat given up cannot be taken back.",
        long: true,
      },
      faq1_q: { label: "Question 1 — {year}, {round_lc}", value: "How many seats were allotted in NEET PG {year} {round_lc}?" },
      faq1_a: {
        label: "Answer 1 — {total}, {split}, {aiq_colleges_all}, {round_lc}",
        value:
          "MCC's {round_lc} result allotted {total} seats{split}, across the All India Quota ({aiq_colleges_all} colleges), deemed universities, central universities' quotas and DNB.",
        long: true,
      },
      // As searched on result day (2026-11-20): "neet pg round 2 cut off 2026", "neet pg round 2 result date",
      // "neet pg 2nd round result … pdf".
      faq2_q: {
        label: "Question 2 — {year}, {round_lc}",
        value: "What is the NEET PG {year} {round_lc} cut off?",
        was: ["What was the last All India Open rank admitted in {round_lc}?"],
      },
      faq2_a: {
        label: "Answer 2 — {aiq_open_last}, {aiq_colleges}, {round_lc}",
        value:
          "In the All India Quota's Open category, the last rank admitted in {round_lc} was {aiq_open_last}, across {aiq_colleges} colleges. The branch-wise cut off by category, for AIQ, deemed and DNB seats, is in the table on this page.",
        long: true,
        was: ["{aiq_open_last}, in the All India Quota's Open category, across {aiq_colleges} colleges. The branch table on this page breaks it down by branch and category."],
      },
      faq3_q: { label: "Question 3 — {year}, {round_lc}", value: "When is the NEET PG {year} {round_lc} result?" },
      faq3_a: {
        label: "Answer 3 — {window}, {join_by}, {round_lc}",
        value:
          "MCC's schedule has {round_lc} running {window}, with joining by {join_by}. MCC revises its dates in most years; the result and its analysis will be on this page as soon as it is published.",
        long: true,
        was: [
          "MCC's schedule has {round_lc} running {window}, with joining by {join_by}. MCC revises its dates in most years; this page updates itself when the result is published.",
        ],
      },
      faq3_live_q: {
        label: "Question 3, result read — {year}, {round_lc}",
        value: "What is the NEET PG {year} {round_lc} result date?",
        was: ["When did MCC publish the {round_lc} result?"],
      },
      faq3_live_a: {
        label: "Answer 3, result read — {kind}, {detected_day}",
        value: "MCC published the {kind} result on {detected_day}. MCC's own PDF is linked at the top of this page.",
        long: true,
        was: ["This page was built from MCC's {kind} result on {published}, automatically, from MCC's own PDF."],
      },
      faq4_q: {
        label: "Question 4 — {round_nth} (\"2nd round\"), {year}",
        value: "How do I check the NEET PG {round_nth} result {year} and download the PDF?",
        was: ["How do I check my NEET PG {round_lc} allotment?"],
      },
      faq4_a: {
        label: "Answer 4 — {round_lc}",
        value:
          "MCC publishes the {round_lc} result PDF on mcc.nic.in under PG Medical Counselling; once it is out, it is linked at the top of this page too. It lists every allotted rank with the college, course, quota and category — search it for your rank. Your allotment letter is in your MCC login.",
        long: true,
        was: [
          "On MCC's website, mcc.nic.in, under PG Medical Counselling: the {round_lc} result PDF lists every allotted rank with the college, course, quota and category. Search the PDF for your rank. Your allotment letter is in your MCC login.",
        ],
      },
      faq_prov_q: { label: "Question, provisional result — {year}, {round_lc}", value: "Is the NEET PG {year} {round_lc} provisional result final?" },
      faq_prov_a: {
        label: "Answer, provisional result",
        value:
          "No. MCC says a provisional result is only indicative and subject to change, and that candidates should approach the allotted college only after the final result. A discrepancy is raised with MCC through the grievance system in the candidate login, within the time MCC's notice gives.",
        long: true,
      },
      faq_join_q: { label: "Question, last date to join — {year}, {round_lc}", value: "What is the last date to join a NEET PG {year} {round_lc} seat?" },
      faq_join_a: {
        label: "Answer, last date to join — {join_by}, {leave_rule} (MCC's rule for the round)",
        value:
          "MCC's schedule has {round_lc} joining by {join_by}, at the allotted college after the final result, with the allotment letter and original documents. {leave_rule}",
        long: true,
      },
      faq_upgrade_q: { label: "Question, upgrade — {round_lc}", value: "What happens if I got an upgrade in NEET PG {round_lc}?" },
      faq_upgrade_a: { label: "Answer, upgrade — {upgrade_rule} (MCC's rule for the round)", value: "{upgrade_rule}", long: true },
      faq_next_q: { label: "Question, the next round — {year}, {next_round}", value: "When is NEET PG {year} {next_round}?" },
      faq_next_a: {
        label: "Answer, the next round — {next_round}, {next_window}, {next_join_by}, {round_lc}",
        value:
          "MCC's schedule has {next_round} running {next_window}, with joining by {next_join_by}. Seats left after {round_lc}, and seats freed when candidates upgrade or do not join, go into {next_round}. MCC revises its dates in most years; its latest notice is the final word.",
        long: true,
      },
      faq5_q: { label: "Question 5 — {year}, {prev_year}, {round_lc}", value: "How did {round_lc} compare with {prev_year}?" },
      faq5_a: {
        label: "Answer 5 — {prev_year}, {prev_total}, {year}, {total}",
        value: "{prev_year}'s {round_lc} allotted {prev_total} seats; {year}'s allotted {total}.",
        long: true,
      },
      lead_title: { label: "Enquiry form heading", value: "Got a seat, or waiting for the next round?" },
      lead_body: {
        label: "Enquiry form line",
        value: "Tell us your rank. A counsellor will go through your allotment and the next round's options with you.",
        long: true,
      },
    },
  },
  // /neet-pg-counselling/<year> — the year's rounds, each linking to its own page.
  "page.pg_counselling.hero": {
    group: "Page: NEET PG counselling (year)",
    fields: hero({
      eyebrow: { label: "Hero eyebrow — {year}", value: "NEET PG {year} · MCC" },
      title: { label: "Hero title — {year}", value: "NEET PG counselling {year}:" },
      accent: { label: "Hero title, coloured part", value: "every round's result" },
      subtitle: {
        label: "Hero line — {year}",
        value:
          "Each round of MCC's {year} counselling as it is published: seats allotted, upgrades and branch-wise last ranks, from MCC's own result PDFs, with each new round added as soon as MCC publishes it.",
        long: true,
        was: [
          "Each round of MCC's {year} counselling as it is published: seats allotted, upgrades and branch-wise last ranks, read from MCC's own result PDFs. Round pages build themselves the moment MCC posts a result.",
        ],
      },
      cta: { label: "Hero button", value: "Enter your PG rank — see your chances" },
      source: {
        label: "Source line — {year}",
        value: "From MCC's {year} result PDFs and schedule. State-quota counselling is run by each state and is not part of MCC's lists.",
        long: true,
      },
      visual_title: { label: "Card title", value: "Round by round" },
      faq_title: { label: "FAQ heading — {year}", value: "NEET PG counselling {year}: common questions" },
    }),
  },
  "page.pg_counselling.body": {
    group: "Page: NEET PG counselling (year) — body",
    fields: {
      rounds_title: { label: "Rounds heading — {year}", value: "{year} rounds" },
      past_note: {
        label: "A finished year's page: the line under the hero — {year}, {current}",
        value: "This is MCC's {year} counselling, now complete. The NEET PG {current} counselling is under way.",
        long: true,
      },
      past_link: { label: "A finished year's page: the link to the running year — {current}", value: "NEET PG counselling {current}: round by round" },
      rounds_intro: {
        label: "Rounds line",
        value: "Open a round for its seats by branch, quota, category and state, and the last rank admitted in each branch.",
        long: true,
      },
      stat_allotted: { label: "Hero figure: allotments so far", value: "Allotments so far" },
      stat_allotted_done: { label: "Hero figure: allotments, a finished year", value: "Allotments, all rounds" },
      unit_seats: { label: "Under a figure: seats", value: "seats allotted" },
      unit_upgrades: { label: "Under a figure: upgrades", value: "upgrades" },
      unit_colleges: { label: "Under a figure: colleges in the All India Quota", value: "AIQ colleges" },
      other_years: { label: "Line before other years' links", value: "Other years:" },
      states_title: { label: "Heading: every state's own counselling — {year}", value: "NEET PG counselling {year} by state: notices, rounds and official sites" },
      process_link: { label: "Link: how the rounds work", value: "How the rounds work" },
      chip_live: { label: "Badge: result read", value: "Result out" },
      chip_out: { label: "Badge: result just out", value: "Out — analysis soon", was: ["Out — being read"] },
      chip_failed: { label: "Badge: PDF not readable", value: "Out — see MCC" },
      chip_pending: { label: "Badge: expected — {expected}", value: "Expected {expected}" },
      chip_pending_nodate: { label: "Badge: not out", value: "Not out yet" },
      chip_overdue: { label: "Badge: MCC's date passed, not out — {expected}", value: "Due {expected}, not out yet" },
      chip_hold: { label: "Badge: MCC has put the round on hold", value: "On hold" },
      schedule_title: { label: "Schedule heading — {year}", value: "MCC's schedule, {year}" },
      schedule_intro: {
        label: "Schedule line",
        value: "As MCC's notices give it. MCC revises the dates in most years.",
        long: true,
        was: ["As MCC's notices give it. MCC revises the dates in most years; round pages follow the latest copy here."],
      },
      faq1_q: { label: "Question 1 — {year}", value: "How many rounds are there in NEET PG counselling {year}?" },
      faq1_a: {
        label: "Answer 1 — {rounds_count}, {rounds_list}",
        value: "MCC's schedule lists {rounds_count} rounds: {rounds_list}. MCC can add a special stray round at the end when seats are still vacant.",
        long: true,
      },
      faq2_q: { label: "Question 2 — {year}", value: "How many seats have been allotted so far in NEET PG counselling {year}?" },
      faq2_a: {
        label: "Answer 2 — {allotted_so_far}, {live_rounds}",
        value: "{allotted_so_far} allotments across {live_rounds}, counting a candidate again each time they are upgraded.",
        long: true,
      },
      faq2_done_q: { label: "Question 2, a finished year — {year}", value: "How many seats were allotted in NEET PG counselling {year}?" },
      faq2_done_a: {
        label: "Answer 2, a finished year — {allotted_so_far}, {live_rounds}",
        value: "{allotted_so_far} allotments across {live_rounds}, counting a candidate again each time they were upgraded.",
        long: true,
      },
      lead_title: { label: "Enquiry form heading", value: "Plan your rounds with a counsellor" },
      lead_body: {
        label: "Enquiry form line",
        value: "Tell us your rank and what you are aiming for. A counsellor will help you decide what to fill, and when to keep or give up a seat.",
        long: true,
      },
    },
  },
  // The counsellor card after the main table of the data pages (2026-10-21) — components/lead/DataPageCounsel.
  // Google and AI assistants send people straight to these pages with one question; the card is where a
  // reader who has the answer can talk to a counsellor. Before it, the only block sat under the FAQs.
  // What the free rank check gives and what Expert Counselling adds (owner, 2026-11-05: no package fees on the site —
  // "Get Expert Counselling", the features, what a counsellor can get you). On the predictor after the tool and on /services.
  // Never a promise of a seat: counselling allots it (the note says so, as TrustShield does).
  // The refund promise and the {students} figure, made checkable (owner, 2026-11-27: "counselling service charges are
  // 100% refundable if admission not alloted karke dawa dena hai … 2100 students … bina student details die trustable").
  // The promise is the owner's policy, written into the payment & refund policy (/terms#payment) in the same words, so the
  // claim and the terms never disagree. No package or fee list on the site. No student is named, ranked or placed.
  "site.promise": {
    group: "Site: refund promise and our students",
    fields: {
      badge: { label: "Badge over the promise", value: "100% refund promise" },
      title: { label: "The promise, one line", value: "100% refund of our counselling charges if no seat is allotted" },
      text: {
        label: "Why we can make it",
        value:
          "We are admission-based counsellors: we take on a student when we see a clear route to a seat, then work it with them round by round until they join — which is why a refund is rarely needed. If no seat is allotted to you in the counsellings we handle, our counselling service charges come back to you in full.",
        long: true,
      },
      fine: { label: "Small print", value: "Fees paid to MCC, a state authority or a college follow their own refund rules." },
      terms_link: { label: "Link to the refund terms", value: "Read the refund terms" },
      count_title: { label: "Students heading — {students}, {years}", value: "{students} students in {years} years — and why their names are not here" },
      count_text: {
        label: "Students text — {students}, {years}",
        value:
          "{students} is the number of students our counsellors have personally guided through NEET counselling — MBBS, BDS and MD/MS — over {years} years. Every family trusted us with Aadhaar, scorecards and fee payments, so we never publish a student's name, rank or college, not even to prove a point. Here is what you can check for yourself instead.",
        long: true,
      },
      verify_items: {
        label: "What a family can check, one per line: title | text | link — {office}, {hours}",
        value: [
          "Our refund promise, in writing | It is in our payment and refund policy, not only on this page. | /terms#payment",
          "Counsellors with names and direct numbers | Speak to the counsellor who would handle your case before you pay anything. | /team",
          "An office you can walk into | {office} — open {hours}. | /contact",
          "Figures you can trace | Every number on this site comes from MCC, NMC, NBEMS or a state counselling authority. | /how-we-check-data",
        ].join("\n"),
        long: true,
      },
    },
  },
  "page.expert": {
    group: "Free check vs Expert Counselling",
    fields: {
      eyebrow: { label: "Small heading", value: "Free check · Expert Counselling" },
      title: { label: "Heading", value: "Your rank opens the door. Expert Counselling takes it to the best seat it can reach." },
      intro: {
        label: "Intro line",
        value:
          "The free check shows what your rank reached last year. Expert Counselling works out what you should do this year — which seats to fill, in what order, when to move — and stays with you until you join.",
        long: true,
      },
      free_badge: { label: "Free card — badge", value: "Free" },
      free_title: { label: "Free card — heading", value: "Rank check" },
      free_link: { label: "Free card — link to the predictor (services page)", value: "Check your chances free" },
      free_items: {
        label: "Free card — what it gives, one per line",
        value:
          "Your chances at colleges, in plain words — high, good, possible or reach\nCut-off bands, fees, seats and stipend on every college page\nRound results, seat matrices and dates as soon as they are out\nA short free call to see where you stand",
        long: true,
      },
      expert_badge: { label: "Expert card — badge", value: "Personal" },
      expert_title: { label: "Expert card — heading", value: "Expert Counselling" },
      expert_items: {
        label: "Expert card — what it adds, one per line",
        value:
          "A dedicated counsellor from registration to joining\nEvery route you qualify for — All India, state, deemed, management, NRI and in-service quotas — checked against your profile\nYour preference list — which colleges, in which order — built and reviewed before every round\nThe float, freeze or upgrade call in every round, made with you, on time\nFee, bond, stipend and seat-leaving terms checked before you lock a choice\nDocuments audited and every deadline tracked\nFee terms agreed with college offices in writing — instalments, hostel, deposits — where the college offers them\nReporting support until you have joined",
        long: true,
      },
      cta: { label: "Button — WhatsApp", value: "Get Expert Counselling" },
      wa_text: { label: "The WhatsApp message", value: "Hi Admission Hands, I want Expert Counselling for my NEET admission." },
      call: { label: "Button — call", value: "Talk to a counsellor" },
      note: {
        label: "Small print under the buttons",
        value:
          "Fees depend on your course and counselling — your counsellor tells you before anything starts. We make sure your rank goes as far as it can, round by round.",
        long: true,
        was: ["Fees depend on your course and counselling — your counsellor tells you before anything starts. No one can promise a seat: counselling allots it. We make sure your rank goes as far as it can."],
      },
    },
  },
  "page.counsel_card": {
    group: "Counsellor card on data pages",
    fields: {
      eyebrow: { label: "Small heading", value: "Talk to a counsellor" },
      branch_title: { label: "Heading on a branch page — {name}", value: "Aiming for {name}? Plan the rounds with a counsellor" },
      branch_body: {
        label: "Line on a branch page — {name}",
        value:
          "Which college to fill first, when to float for an upgrade, and which quota is yours — the calls that decide a {name} seat. Talk them through before you fill your choices.",
        long: true,
      },
      state_title: { label: "Heading on a PG state page — {name}", value: "PG in {name}? Plan both counsellings with a counsellor" },
      state_body: {
        label: "Line on a PG state page — {name}",
        value:
          "The All India Quota and {name}'s own counselling run side by side, each with its own rules, dates and quotas. A counsellor works out which seats are open to you and the order to fill them in.",
        long: true,
      },
      stipend_title: { label: "Heading on the stipend pages", value: "Weighing stipend against fee and bond?" },
      stipend_body: {
        label: "Line on the stipend pages",
        value:
          "A higher stipend can come with a longer bond or a costlier seat. A counsellor puts stipend, fee and bond side by side for the colleges your rank can reach.",
        long: true,
      },
      cutoff_title: { label: "Heading on the NEET PG cutoff page", value: "Where does your rank stand this year?" },
      cutoff_body: {
        label: "Line on the NEET PG cutoff page",
        value:
          "Last year's cutoffs are a guide, not this year's answer. A counsellor reads your rank against every quota and round open to you, and the order to fill your choices in.",
        long: true,
      },
      fact: {
        label: "Fact under the line — {moved_pct}",
        value: "After round 1, {moved_pct}% of PG seat options went to a later rank. Lock your seat too early and the upgrade goes to someone else.",
        was: ["{moved_pct}% of MD/MS seats went to a later rank after round 1. Lock your seat too early and the upgrade goes to someone else."],
        long: true,
      },
      wa: { label: "WhatsApp button", value: "Talk to a counsellor on WhatsApp" },
      wa_text: { label: "The WhatsApp message — {topic}", value: "Hi Admission Hands, I need help with NEET counselling ({topic}).", was: ["Hi Admission Hands, I need help with NEET PG counselling ({topic})."] },
      call: { label: "Call button", value: "Call a counsellor" },
      predictor: { label: "Predictor link", value: "Or check your chances with your rank" },
    },
  },
  // /llms.txt (2026-10-21) — the plain-text summary AI assistants and agents read (app/llms.txt). It must say
  // exactly what the site does and does not publish: an assistant repeats it to students.
  "site.llms": {
    group: "AI summary (llms.txt)",
    fields: {
      summary: {
        label: "One-line summary",
        value:
          "NEET counselling for India — MBBS, BDS, MD/MS, DNB, DM/MCh and MDS — by a team with 15+ years of counselling, on a site built from the counselling authorities' own published results.",
        long: true,
      },
      about: {
        label: "Who we are and what we do",
        value:
          "Admission Hands, Noida (Uttar Pradesh), counsels NEET UG and NEET PG candidates one to one: which colleges to fill and in what order, when to float or freeze between rounds, the All India Quota against a state's own quota, fees, bonds and documents for reporting. The website publishes the data behind that advice.",
        long: true,
      },
      publishes: {
        label: "What the site publishes, one per line — {matrix_year}, {matrix_total}, {round_years}, {stipend_colleges}",
        value:
          "MCC's NEET PG {matrix_year} seat matrix: {matrix_total} MD, MS, diploma and DNB seats, by branch, state and category.\nNEET PG round results ({round_years}) from MCC's own PDFs: seats allotted by quota, category, programme and state, and per branch the last rank admitted where three or more colleges admitted.\nCutoffs as group figures — by branch, category, quota and state, each over three or more colleges.\nFirst-year PG stipends published by {stipend_colleges} colleges and DNB hospitals, fees as the median and the 10th–90th percentile, and PG service-bond terms by state as listed for the counselling.\nA page for every MBBS, BDS and MD/MS college and DNB hospital, with seats from the National Medical Commission's register where NMC lists the college, fees and a general-category cutoff band.",
        was: [
          "MCC's NEET PG {matrix_year} seat matrix: {matrix_total} MD, MS, diploma and DNB seats, by branch, state and category.\nNEET PG round results ({round_years}) from MCC's own PDFs: seats allotted by quota, category, programme and state, and per branch the last rank admitted where three or more colleges admitted.\nCutoffs as group figures — by branch, category, quota and state, each over three or more colleges.\nFirst-year PG stipends published by {stipend_colleges} colleges, fees as the median and the 10th–90th percentile, and PG service-bond rules by state (a third-party compilation, marked as such on every page).\n{college_pages} college pages with seats from the National Medical Commission's register, fees and a general-category cutoff band.",
        ],
        long: true,
      },
      not_published: {
        label: "What the site does not publish",
        value:
          "A single college's exact closing rank is not published. College pages give a cutoff band; candidates who sign in see their colleges in chance words (high, good, possible, reach); exact options are discussed with a counsellor.",
        long: true,
      },
      how_to_read: {
        label: "How to read the numbers, one per line",
        value:
          "Every figure comes from a published counselling result, seat matrix or register; nothing is predicted.\nA seat is one institute, course, quota and category. Ranges are stated within one quota and one category, never across them.\nNEET UG ranks are All India Ranks for the All India Quota and state merit ranks for state quotas. NEET SS ranks are group ranks.\nA fee of 0 in a published list means not published, not free.",
        long: true,
      },
      contact: {
        label: "How to reach a counsellor — {phone}, {whatsapp}, {email}, {address}",
        value: "WhatsApp {whatsapp} or call {phone}, 10 AM to 10 PM IST, every day. Email {email}. Office: {address}.",
        long: true,
      },
      // 2026-11-27: what an assistant should say about fees, refunds and the team's figure — ChatGPT had read old copies.
      trust: {
        label: "Fees, the refund promise and the team's figures — {students}, {years}",
        value:
          "Counselling fees: there is no published package; a counsellor tells the family the fee for its course and counselling before anything starts. Refund promise: the counselling service charges are refunded in full (100%) if no seat is allotted in the counsellings Admission Hands handles for the student (payment and refund policy: https://www.admissionhands.com/terms#payment). {students} students have been guided over {years} years; the team never publishes a student's name, rank or college.",
        long: true,
      },
      sources: {
        label: "Where the figures come from, one per line",
        value:
          "Medical Counselling Committee (MCC): NEET PG seat matrices and every round's allotment result.\nNational Board of Examinations (NBEMS): the NEET PG result, for the rank each score held.\nNational Medical Commission (NMC): the register of colleges and courses — approved seats, ownership, founding year.\nState counselling authorities: their allotment lists, merit lists and selection lists, round by round.\nColleges and state authorities: their 2026-27 fee notices; fees are labelled tuition or as printed.",
        long: true,
      },
      cite: {
        label: "How to cite",
        value:
          "Name Admission Hands and link the page the figure appears on. The cutoff and rank tables in Open data (/data) are licensed CC BY 4.0.",
        long: true,
      },
    },
  },
} satisfies Record<string, CopyGroup>;

/** Site-wide Telegram settings, read by the root layout (see components/engage/TelegramLink). */
export const TELEGRAM_SETTINGS: { key: string; label: string; value: string; long?: boolean }[] = [
  { key: "social.telegram", label: "Telegram join link (the bot's request-to-join link, https://t.me/+…)", value: "https://t.me/+2oCwgUBSa6xjOGJl" },
  { key: "telegram.card.heading", label: "Telegram card heading", value: "Counselling updates on Telegram" },
  {
    key: "telegram.card.body",
    label: "Telegram card line",
    value: "Round dates, allotment results, cutoffs and choice-filling tips, as they come out.",
    long: true,
  },
  {
    key: "telegram.nudge.text",
    label: "Telegram pop-up text",
    value: "Round dates, results, cutoffs and choice-filling tips on the Admission Hands Telegram channel.",
    long: true,
  },
  // While a NEET PG round's result is next (2026-10-22): {round} = "Round 1" … "Stray round", {short} = "R1" …
  // "Stray", {year} = the counselling. Shown on the round pages, in the alerts bar and in the pop-up.
  { key: "telegram.round.eyebrow", label: "Result alert box: small line — {year}", value: "NEET PG {year} · result alert" },
  {
    key: "telegram.round.title",
    label: "Result alert box: heading — {round}",
    value: "Get the {round} result alert on Telegram, the moment it's out",
  },
  {
    key: "telegram.round.body",
    label: "Result alert box: text — {round}",
    value: "MCC's {round} result and allotment PDF on the Admission Hands Telegram channel as soon as MCC publishes it, and every counselling update and notice in between, so you stay up to date. Free to join.",
    long: true,
  },
  { key: "telegram.round.button", label: "Result alert box: button", value: "Join on Telegram" },
  { key: "telegram.round.bar", label: "Alerts bar button, laptop — {round}", value: "{round} result alert" },
  { key: "telegram.round.bar_short", label: "Alerts bar button, phone — {short}", value: "{short} alert" },
  {
    key: "telegram.round.nudge",
    label: "Pop-up text while a result is next — {round}, {year}",
    value: "NEET PG {year} {round} result: get the alert on Telegram the moment MCC publishes it, and stay up to date with every counselling update. Free to join.",
    long: true,
  },
];

/**
 * Profile links that join the other social.* settings ("Social links" in Admin → Content).
 * The Google Business Profile goes into the homepage's Organization `sameAs` and the
 * footer's address links to it.
 */
export const SOCIAL_SETTINGS: { key: string; label: string; value: string }[] = [
  {
    key: "social.google",
    label: "Google Business Profile link (https://www.google.com/maps?cid=…)",
    value: "https://www.google.com/maps?cid=15474144466729356168",
  },
  {
    key: "social.google_review",
    label: "Google review link (Business Profile → Ask for reviews; https://g.page/r/…/review). Blank uses the shipped link",
    value: "https://g.page/r/CYjLei5oNL_WEBM/review",
  },
];

/**
 * Codes a search engine gives to prove the site is ours (2026-10-21). Public by design — each sits in
 * the page source as a meta tag (app/layout.tsx) — so they live in the admin, not in code.
 */
export const VERIFY_SETTINGS: { key: string; label: string }[] = [
  { key: "seo.verify.bing", label: "Bing Webmaster Tools code (the content of the msvalidate.01 meta tag)" },
  { key: "seo.verify.ahrefs", label: "Ahrefs Webmaster Tools code (the content of the ahrefs-site-verification meta tag, 64 letters/digits)" },
  {
    key: "analytics.meta_pixel.id",
    label: "Meta pixel (dataset) ID, digits only (Events Manager → Datasets). Blank: the pixel is off.",
  },
  {
    key: "analytics.clarity.id",
    label: "Microsoft Clarity project ID (Clarity → Settings → Overview). Set Clarity's Masking to Strict first. Blank: Clarity is off.",
  },
];

export type CopyKey = keyof typeof PAGE_COPY;
export type CopyFields<K extends CopyKey> = { [F in keyof (typeof PAGE_COPY)[K]["fields"]]: string };

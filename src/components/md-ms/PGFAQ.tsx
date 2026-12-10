"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Search, SearchX } from "lucide-react";
import { useCTA } from "@/hooks/useCTA";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { pick } from "@/lib/copy";

export interface FaqItem {
  question: string;
  answer: string;
  /** Tab this question sits under. Blank items fall into the first tab. */
  category?: string;
}

const FALLBACK_ITEMS: FaqItem[] = [
  { category: "Eligibility & Basics", question: "What is the eligibility for NEET PG counselling?", answer: "An MBBS degree recognised by NMC, the internship complete by 30 September 2026 (MCC's cut-off this year), and permanent or provisional registration with NMC or a State Medical Council — provisional only while the internship is on. Your NEET PG score must clear the qualifying percentile NBEMS notifies each year: for 2026, the 50th for General and EWS, the 45th for General PwBD and the 40th for SC, ST and OBC." },
  { category: "Counselling & Process", question: "What is the difference between AIQ and State Quota?", answer: "All India Quota (AIQ) reserves 50% of government medical college PG seats for candidates from any state, managed by MCC. State Quota is the remaining 50%, reserved for domicile candidates and managed by respective state counselling authorities. We recommend registering for both to maximize options." },
  { category: "Counselling & Process", question: "How many counselling rounds are there?", answer: "Typically 4 rounds: Round 1, Round 2, Round 3 and the Stray Vacancy Round — MCC calls its third round Round 3; many states still call theirs mop-up. Each round has its own registration, choice filling, and allotment schedule. Seats vacated in earlier rounds become available in subsequent rounds, sometimes at lower cutoffs." },
  { category: "Eligibility & Basics", question: "Can I apply for both MD and MS programs?", answer: "Yes, absolutely. During choice filling, you can include both MD (Medicine) and MS (Surgery) programs in your preference list. Your allotment depends on your rank and the availability of seats in your chosen combinations." },
  { category: "Fees & Bonds", question: "What is the fee structure for PG medical seats?", answer: "It depends on the college and the quota. Government colleges are the least expensive, private colleges charge more on management and NRI seats than on state-quota seats, and deemed universities cost the most. The fees each college published are on our private-college and deemed-university fee pages. Many colleges also attach a service bond." },
  { category: "Fees & Bonds", question: "Do PG students receive a stipend?", answer: "Yes. Residents are paid a monthly stipend from the first year, set by the state or the college and rising in later years. Private and deemed colleges publish one too — the figures each college published are on our stipend page, state by state." },
  { category: "Fees & Bonds", question: "What are bond clauses in PG admissions?", answer: "Many states require PG graduates of their government colleges to serve in a government hospital for a set period after the course, or pay a penalty instead. The period and the penalty differ by state and change with each year's prospectus, so we check each college's bond terms with you before choice filling — no surprises after you join." },
  { category: "Counselling & Process", question: "Can I upgrade my seat in later rounds?", answer: "Yes. After the round 1 result you choose Freeze (join the seat in person, no upgrade) or Float (documents verified online, and you stay in for an upgrade in round 2). A round 1 seat can also be left without losing the security deposit. From round 2, a seat you do not join costs the deposit, and once you join a round 3 seat you can neither resign it nor upgrade from it. Our counsellors plan the call with you round by round." },
  { category: "Counselling & Process", question: "What happens if I miss a counselling deadline?", answer: "It depends on the step. Miss registration or choice filling and you sit that round out. Miss reporting and you lose the seat: in round 1 the security deposit is kept; from round 2 an unjoined seat also costs the deposit, and not joining a round 3 seat takes you out of every further MCC round. Plan for MCC's joining date as printed — MCC changes it only by a notice — which is why we track every deadline with you." },
  { category: "Eligibility & Basics", question: "How is Admission Hands different from other counselling services?", answer: "We are data-first: our recommendations are backed by the authorities’ own published closing ranks, not opinions. You get a single named expert counsellor from Day 1 through college reporting. We manage AIQ + State + Deemed quotas in parallel. And we have a documentation handled end to end for 2100+ students." },
];

export interface FaqCopy {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
}

const FAQ_DEFAULTS: Required<FaqCopy> = {
  eyebrow: 'Got Questions? We Have Answers',
  title: 'NEET PG Counselling FAQs',
  subtitle:
    'Quickly find answers to essential questions regarding eligibility, rounds, seat upgrades, stipends, and quotas.',
};

export const PGFAQ = ({ items: fromCms, copy }: { items?: FaqItem[]; copy?: FaqCopy }) => {
  const text = { ...FAQ_DEFAULTS, ...pick(copy) };
  const faqItems = fromCms?.length ? fromCms : FALLBACK_ITEMS;

  // Tabs are whatever categories the content actually uses, in the order the
  // editor arranged them — adding a category is content, not a code change.
  const categories = Array.from(
    new Set(faqItems.map((i) => i.category?.trim()).filter(Boolean) as string[]),
  );

  const [mounted, setMounted] = useState(false);
  const [activeCategory, setActiveCategory] = useState(categories[0] ?? "");
  const [searchQuery, setSearchQuery] = useState("");
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const CTA = useCTA();

  useEffect(() => setMounted(true), []);

  // Filter FAQs based on active category and search query
  const filteredFaqs = faqItems.filter((item) => {
    const matchesCategory =
      categories.length === 0 || (item.category?.trim() || categories[0]) === activeCategory;
    const matchesSearch =
      item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.answer.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Reset expanded index when category or search changes
  useEffect(() => {
    setOpenIndex(null);
  }, [activeCategory, searchQuery]);

  return (
    <section className="py-10 bg-gradient-to-b from-white to-slate-50 dark:from-slate-950 dark:to-slate-900 border-t border-slate-100 dark:border-slate-800/40">
      <div className="container-custom max-w-4xl">
        {/* Header */}
        <div className="text-center mb-6">
          <span className="inline-block px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-widest bg-cyan-50 text-primary-strong dark:bg-cyan-950/40 dark:text-cyan-400 mb-2">
            {text.eyebrow}
          </span>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">
            {text.title}
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-xs font-bold max-w-xl mx-auto leading-relaxed">
            {text.subtitle}
          </p>
        </div>

        {/* Search and Tabs Row */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 mb-6 bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/60 shadow-xs">
          {/* Tabs */}
          <div className="flex flex-wrap gap-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`min-h-11 md:min-h-0 px-3 py-1.5 rounded-lg text-[11.5px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                  activeCategory === cat
                    ? "bg-primary-strong text-primary-foreground shadow-sm"
                    : "bg-slate-50 text-slate-500 hover:bg-slate-100 dark:bg-slate-950 dark:text-slate-400 dark:hover:bg-slate-800"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative md:w-64">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 dark:text-slate-500 pointer-events-none" />
            <input
              type="text"
              placeholder="Search answers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search questions"
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-lg text-xs font-bold outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-400 dark:text-slate-200"
            />
          </div>
        </div>

        {/* FAQs Accordion Block */}
        <div className="bg-white dark:bg-slate-900/60 rounded-xl border border-slate-100 dark:border-slate-800/80 p-1.5 md:p-3 shadow-xs">
          <AnimatePresence mode="wait">
            {filteredFaqs.length > 0 ? (
              <motion.div
                key={activeCategory + searchQuery}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.2 }}
                className="divide-y divide-slate-100 dark:divide-slate-800/50"
              >
                {filteredFaqs.map((item, idx) => {
                  const isOpen = openIndex === idx;
                  return (
                    <div key={idx} className="first:pt-0 last:pb-0 py-2">
                      <button
                        onClick={() => setOpenIndex(isOpen ? null : idx)}
                        className="w-full min-h-11 text-left py-2 flex justify-between items-center gap-4 group focus:outline-none"
                        aria-expanded={isOpen}
                      >
                        <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white group-hover:text-primary-strong dark:group-hover:text-cyan-400 transition-colors leading-snug">
                          {item.question}
                        </span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 text-slate-400 dark:text-slate-500 flex-shrink-0 transition-transform duration-200 ${
                            isOpen ? "rotate-180 text-primary-strong" : ""
                          }`}
                        />
                      </button>
                      
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: "easeInOut" }}
                            className="overflow-hidden"
                          >
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed pb-2 font-medium">
                              {item.answer}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="py-10 text-center flex flex-col items-center justify-center"
              >
                <SearchX className="w-10 h-10 text-slate-305 dark:text-slate-700 mb-3" />
                <h3 className="text-sm font-black text-slate-800 dark:text-white">No matches found</h3>
                <p className="text-slate-500 dark:text-slate-400 text-[11px] font-bold mt-1">Try a different search query or select another category tab.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom WhatsApp Contact Banner */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/80 shadow-xs">
          <div className="text-center sm:text-left">
            <p className="text-xs text-slate-800 dark:text-slate-300 font-black leading-snug">Still have unanswered questions?</p>
            <p className="text-[11.5px] text-slate-500 dark:text-slate-400 font-bold mt-0.5">Connect instantly with our senior advisors for 1-on-1 support.</p>
          </div>
          <button
            onClick={() =>
              CTA.whatsapp("Hi, I have a question about NEET counselling.")
            }
            className="w-full sm:w-auto inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-accent hover:bg-accent/90 text-accent-foreground text-xs font-black uppercase tracking-wider transition-all shadow-xs cursor-pointer active:scale-95 shrink-0"
          >
            <WhatsAppIcon className="w-3.5 h-3.5" />
            Chat on WhatsApp
          </button>
        </div>
      </div>
    </section>
  );
};

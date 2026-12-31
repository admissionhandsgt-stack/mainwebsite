"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { trackEvent } from "@/lib/analytics";
import { ordinal } from "@/lib/percentileMarks";

/**
 * "Am I eligible?" on the cut off reduction page (2026-12-02, owner: "marketing magnet … dependency dikhe … expert
 * counsellors"). Score + category → against the cut off NBEMS declared with the result: eligible (then the choice order is
 * what matters) or N marks below (then a reduction is the way in, and the window is short) — with the rank that score held
 * in NBEMS's result and a WhatsApp button that carries the student's own situation. Nothing is forecast; the score never
 * goes to analytics (only "eligible" / "below").
 */

type Row = [score: number, rankMin: number, rankMax: number];
export interface CheckCopy {
  title: string;
  intro: string;
  score: string;
  category: string;
  button: string;
  eligible: string;
  below: string;
  rank: string;
  cta_eligible: string;
  cta_below: string;
  wa_eligible: string;
  wa_below: string;
  note: string;
  /** The score's percentile in NBEMS's result — {pct}, {share}, {score}, {year}. Optional. */
  pct?: string;
  /** Below the cut off: the lowest percentile that would include the score — {need}. Optional. */
  pct_below?: string;
  /** Eligible only since the cut off was lowered (needs `before`) — {score}, {cat}, {was}, {cut}. Optional. */
  newly?: string;
  wa_newly?: string;
}

const fill = (t: string, v: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m)).replace(/\b1 marks\b/g, "1 mark");
const n = (v: number) => v.toLocaleString("en-IN");

export default function EligibilityCheck({
  year,
  outOf,
  cutoffs,
  rows,
  waNumber,
  copy,
  before,
}: {
  year: number;
  outOf: number;
  cutoffs: { label: string; score: number }[];
  rows: Row[];
  waNumber: string;
  copy: CheckCopy;
  /** The marks declared with the result, category by category, once `cutoffs` are the lowered ones. */
  before?: number[];
}) {
  const [score, setScore] = useState("");
  const [cat, setCat] = useState(0);
  const [shown, setShown] = useState<{ score: number; cat: number } | null>(null);
  const [error, setError] = useState("");
  const byScore = useMemo(() => new Map(rows.map((r) => [r[0], r])), [rows]);
  const min = rows.length ? rows[rows.length - 1][0] : -180;
  // Every ranked candidate is in the list, so the largest rank is how many were ranked.
  const ranked = useMemo(() => rows.reduce((m, r) => Math.max(m, r[2]), 0), [rows]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const s = score.trim();
    if (!/^-?\d+$/.test(s)) return setError("Enter your marks as a whole number, like 240.");
    const v = Number(s);
    if (v > outOf) return setError(`NEET PG ${year} is out of ${outOf} marks.`);
    if (v < Math.min(min, -180)) return setError(`The lowest possible score is ${Math.min(min, -180)}.`);
    setError("");
    setShown({ score: v, cat });
    trackEvent("reduction_check", { result: v >= cutoffs[cat].score ? "eligible" : "below" });
  };

  const res = shown ? (() => {
    const c = cutoffs[shown.cat];
    const r = byScore.get(shown.score) ?? null;
    const rank = r ? (r[1] === r[2] ? n(r[1]) : `${n(r[1])} – ${n(r[2])}`) : "";
    const v = { score: shown.score, cat: c.label, cut: c.score, gap: c.score - shown.score, rank, year, was: before?.[shown.cat] ?? "" };
    const ok = shown.score >= c.score;
    const newly = ok && !!copy.newly && before?.[shown.cat] != null && shown.score < before[shown.cat];
    // Percentile = share who scored the same or less (the rule that gives back NBEMS's own cut offs; lib/percentileMarks.ts).
    const sharePct = r && ranked ? (100 * (ranked - r[1] + 1)) / ranked : null;
    const pv = sharePct == null ? null : { pct: ordinal(Math.floor(sharePct)), share: sharePct.toFixed(2), need: ordinal(Math.floor(sharePct)) };
    const wa = `https://wa.me/${waNumber}?text=${encodeURIComponent(fill(newly && copy.wa_newly ? copy.wa_newly : ok ? copy.wa_eligible : copy.wa_below, v))}`;
    return { ok, newly, v, wa, rank, pv };
  })() : null;

  return (
    <div className="rounded-3xl border border-border bg-card p-5 shadow-sm md:p-7">
      <h2 className="font-heading text-[clamp(1.3rem,2.3vw,1.75rem)] font-extrabold leading-tight text-foreground">{copy.title}</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{copy.intro}</p>
      <form onSubmit={submit} className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end" noValidate>
        <label className="block">
          <span className="text-[13px] font-semibold text-foreground">{copy.score}</span>
          <input
            inputMode="numeric"
            value={score}
            onChange={(e) => setScore(e.target.value)}
            className="mt-1 h-12 w-full rounded-xl border border-border bg-background px-3 text-[16px] text-foreground focus:border-primary focus:outline-none"
            aria-describedby="elig-error"
            data-aa-mask=""
          />
        </label>
        <label className="block">
          <span className="text-[13px] font-semibold text-foreground">{copy.category}</span>
          <select
            value={cat}
            onChange={(e) => setCat(Number(e.target.value))}
            className="mt-1 h-12 w-full rounded-xl border border-border bg-background px-3 text-[15px] text-foreground focus:border-primary focus:outline-none"
          >
            {cutoffs.map((c, i) => (
              <option key={c.label} value={i}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="h-12 rounded-xl bg-primary-strong px-5 text-[15px] font-bold text-primary-foreground hover:opacity-95">
          {copy.button}
        </button>
      </form>
      <p id="elig-error" role="alert" className="mt-2 min-h-[1.25rem] text-[13px] font-semibold text-destructive">
        {error}
      </p>
      {res && (
        <div
          className={`mt-1 rounded-2xl border p-4 md:p-5 ${res.ok ? "border-accent/30 bg-accent-soft" : "border-amber-300 bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/20"}`}
          aria-live="polite"
          data-aa-mask=""
        >
          <p className="flex gap-2 text-[15.5px] font-semibold leading-relaxed text-foreground">
            {res.ok ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
            ) : (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
            )}
            <span>{fill(res.newly ? copy.newly! : res.ok ? copy.eligible : copy.below, res.v)}</span>
          </p>
          {res.rank && <p className="mt-2 pl-7 text-[14px] text-muted-foreground">{fill(copy.rank, res.v)}</p>}
          {res.pv && copy.pct && <p className="mt-1 pl-7 text-[14px] text-muted-foreground">{fill(copy.pct, { ...res.v, ...res.pv })}</p>}
          {res.pv && !res.ok && copy.pct_below && (
            <p className="mt-1 pl-7 text-[14px] font-medium text-foreground">{fill(copy.pct_below, { ...res.v, ...res.pv })}</p>
          )}
          <a
            href={res.wa}
            target="_blank"
            rel="noopener noreferrer"
            data-placement={res.ok ? "cut_reduction_check_eligible" : "cut_reduction_check_below"}
            className="ml-7 mt-4 inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-5 text-[15px] font-bold text-accent-foreground hover:bg-accent/90"
          >
            <WhatsAppIcon size={18} aria-hidden="true" /> {res.ok ? copy.cta_eligible : copy.cta_below}
          </a>
        </div>
      )}
      <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground">{copy.note}</p>
    </div>
  );
}

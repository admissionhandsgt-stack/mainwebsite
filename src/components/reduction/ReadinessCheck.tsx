"use client";

import { useState } from "react";
import { Check, ShieldCheck } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { trackEvent } from "@/lib/analytics";

/**
 * Reduction-day readiness (2026-12-02): six things a newly eligible candidate needs sorted before the notice. The student
 * ticks what they have; every item left open shows what our counsellors do about it, and the WhatsApp button carries the
 * open items. The tally is the student's own answers, never a claim of ours. Words: Admin → Content → the page's group.
 */

export interface ReadyCopy {
  title: string;
  intro: string;
  result: string;
  gaps: string;
  all: string;
  cta: string;
  wa: string;
}

export default function ReadinessCheck({ items, waNumber, copy }: { items: { q: string; fix: string }[]; waNumber: string; copy: ReadyCopy }) {
  const [done, setDone] = useState<boolean[]>(() => items.map(() => false));
  const [touched, setTouched] = useState(false);
  const yes = done.filter(Boolean).length;
  const open = items.filter((_, i) => !done[i]);
  const toggle = (i: number) => {
    setDone((d) => d.map((x, j) => (j === i ? !x : x)));
    if (!touched) {
      setTouched(true);
      trackEvent("reduction_readiness", { action: "started" });
    }
  };
  const wa = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    copy.wa.replace("{gaps}", open.length ? open.map((x) => x.q.toLowerCase()).join("; ") : "a second check on my choice order"),
  )}`;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-start">
      <div>
        <h2 className="font-heading text-[clamp(1.3rem,2.3vw,1.75rem)] font-extrabold leading-tight text-foreground">{copy.title}</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{copy.intro}</p>
        <ul className="mt-5 space-y-2.5">
          {items.map((x, i) => (
            <li key={x.q}>
              <button
                type="button"
                onClick={() => toggle(i)}
                aria-pressed={done[i]}
                className={`flex min-h-12 w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-[15px] transition-colors ${
                  done[i] ? "border-accent/40 bg-accent-soft text-foreground" : "border-border bg-card text-foreground hover:border-primary/40"
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${done[i] ? "border-accent bg-accent text-accent-foreground" : "border-border bg-background"}`}
                  aria-hidden="true"
                >
                  {done[i] && <Check className="h-4 w-4" />}
                </span>
                <span className="font-medium">{x.q}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-3xl border border-primary/20 bg-primary-soft/40 p-5 md:p-6 lg:sticky lg:top-[calc(var(--site-top,112px)_+_1rem)] lg:self-start" aria-live="polite">
        <p className="font-heading text-[18px] font-bold text-foreground">{copy.result.replace("{yes}", String(yes)).replace("{total}", String(items.length))}</p>
        {open.length > 0 ? (
          <>
            <p className="mt-3 text-[13px] font-bold uppercase tracking-wide text-primary-strong dark:text-primary">{copy.gaps}</p>
            <ul className="mt-2 space-y-3">
              {open.map((x) => (
                <li key={x.q} className="flex gap-2.5">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                  <div>
                    <p className="text-[14.5px] font-semibold text-foreground">{x.q}</p>
                    <p className="mt-0.5 text-[14px] leading-relaxed text-muted-foreground">{x.fix}</p>
                  </div>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{copy.all}</p>
        )}
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          data-placement="cut_reduction_readiness"
          className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-5 text-[15px] font-bold text-accent-foreground hover:bg-accent/90"
        >
          <WhatsAppIcon size={18} aria-hidden="true" /> {copy.cta}
        </a>
      </div>
    </div>
  );
}

import type { ReactNode } from "react";
import SectionHead from "@/components/ui/SectionHead";
import type { Faq } from "@/lib/hinglishFaq";

export default function TopFaq({ title, faqs, children }: { title: string; faqs: Faq[]; children?: ReactNode }) {
  return (
    <section className="border-t border-border bg-surface-1 py-10 md:py-14">
      <div className="container-custom">
        {faqs.length > 0 && (
          <>
            <SectionHead icon="help" eyebrow="FAQ" title={title} />
            <div className="mt-6 space-y-3">
              {faqs.map((f) => (
                <details key={f.question} className="rounded-2xl border border-border bg-card p-5">
                  <summary className="cursor-pointer font-semibold text-foreground">{f.question}</summary>
                  <p className="mt-3 leading-relaxed text-muted-foreground">{f.answer}</p>
                </details>
              ))}
            </div>
          </>
        )}
        {children}
      </div>
    </section>
  );
}

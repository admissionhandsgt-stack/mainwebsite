import SectionHead from "@/components/ui/SectionHead";
import type { Faq } from "@/lib/hinglishFaq";

/** The visible half of a fee page's FAQPage markup. */
export default function FeeFaq({ title, faqs }: { title: string; faqs: Faq[] }) {
  if (!faqs.length) return null;
  return (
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
  );
}

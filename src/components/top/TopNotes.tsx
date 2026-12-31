import SectionHead, { type SectionIcon } from "@/components/ui/SectionHead";

/** "Heading | text" lines, two blocks side by side: how the list is ordered, and what to check before choosing. */
export default function TopNotes({ blocks }: { blocks: { icon: SectionIcon; title: string; lines: string }[] }) {
  return (
    <section className="border-t border-border bg-surface-1 py-10 md:py-14">
      <div className={`container-custom grid gap-10 ${blocks.length > 1 ? "lg:grid-cols-2" : ""}`}>
        {blocks.map((b) => (
          <div key={b.title}>
            <SectionHead icon={b.icon} title={b.title} />
            <dl className="mt-5 space-y-4">
              {b.lines
                .split("\n")
                .map((l) => l.split("|").map((x) => x.trim()))
                .filter((l) => l[0] && l[1])
                .map(([head, text]) => (
                  <div key={head}>
                    <dt className="font-semibold text-foreground">{head}</dt>
                    <dd className="mt-0.5 text-[15px] leading-relaxed text-muted-foreground">{text}</dd>
                  </div>
                ))}
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}

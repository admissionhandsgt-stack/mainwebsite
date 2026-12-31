import Link from "@/components/ui/Link";

/** The hero's right side: the first five, so the answer is on the first screen. */
export default function TopCard({ title, rows, note }: { title: string; rows: { mark: string; name: string; sub?: string | null; href: string | null }[]; note?: string }) {
  if (!rows.length) return null;
  return (
    <section aria-label={title} className="rounded-3xl border border-border bg-card p-4 shadow-lift md:p-5">
      <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-primary-strong">{title}</p>
      <ol className="mt-3 divide-y divide-border">
        {rows.map((r) => (
          <li key={`${r.mark}-${r.name}`} className="flex items-baseline gap-3 py-2.5">
            <span className="tnum font-heading min-w-[2.6rem] text-[1.05rem] font-extrabold text-primary-strong dark:text-primary">{r.mark}</span>
            <span className="min-w-0 text-[14.5px] leading-snug">
              {r.href ? (
                <Link href={r.href} className="font-semibold text-foreground hover:text-primary hover:underline">
                  {r.name}
                </Link>
              ) : (
                <span className="font-semibold text-foreground">{r.name}</span>
              )}
              {r.sub && <span className="block text-[12.5px] text-muted-foreground">{r.sub}</span>}
            </span>
          </li>
        ))}
      </ol>
      {note && <p className="mt-2 border-t border-border pt-2.5 text-[12px] leading-relaxed text-muted-foreground">{note}</p>}
    </section>
  );
}

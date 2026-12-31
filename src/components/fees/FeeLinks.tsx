import Link from "@/components/ui/Link";

/** The links under a fee page's FAQ: a heading and the pages, running on. */
export default function FeeLinks({ groups }: { groups: { title: string; links: { href: string; label: string }[] }[] }) {
  return (
    <div className="mt-8 space-y-6 border-t border-border pt-8">
      {groups
        .filter((g) => g.links.length)
        .map((g) => (
          <div key={g.title}>
            <h2 className="font-heading text-lg font-bold text-foreground">{g.title}</h2>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[14.5px]">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex min-h-9 items-center font-medium text-primary-strong hover:underline dark:text-primary">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
    </div>
  );
}

import { Fragment } from "react";
import Link from "@/components/ui/Link";

/** Running links with "·" between them: a phone reads twenty of these in the height of four pills. */
export default function TopLinks({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  if (!links.length) return null;
  return (
    <div className="mt-8">
      <h2 className="font-heading text-[17px] font-bold text-foreground">{title}</h2>
      <p className="mt-2 text-[14.5px] leading-[2] text-muted-foreground">
        {links.map((l, i) => (
          <Fragment key={l.href}>
            {i > 0 && " · "}
            <Link href={l.href} className="font-medium text-primary-strong hover:underline dark:text-primary">
              {l.label}
            </Link>
          </Fragment>
        ))}
      </p>
    </div>
  );
}

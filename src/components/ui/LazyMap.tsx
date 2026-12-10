"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";

/**
 * A Google Maps embed that loads only when the reader is about to see it (2026-12-10).
 *
 * The plain `<iframe loading="lazy">` still fetched Maps' scripts on a phone that never scrolled to it: about 500 KB of
 * the Noida & Delhi counsellor page's 1 MB (PageSpeed, 10 Dec 2026). Until the box is within 300px of the screen it is a
 * link to the same place on Google Maps, which is also what a crawler reads.
 */
export function LazyMap({
  src,
  title,
  href,
  label = "Open in Google Maps",
  className = "",
}: {
  src: string;
  title: string;
  /** The place on Google Maps — shown as a link until the map loads. */
  href: string;
  label?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || show) return;
    if (!("IntersectionObserver" in window)) {
      setShow(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShow(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [show]);

  return (
    <div ref={ref} className={className}>
      {show ? (
        <iframe
          title={title}
          src={src}
          className="h-full w-full"
          style={{ border: 0 }}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      ) : (
        <a
          href={href}
          target="_blank"
          rel="noopener"
          className="flex h-full min-h-[inherit] w-full items-center justify-center gap-2 bg-surface-2 text-sm font-semibold text-primary-strong"
        >
          <MapPin className="h-4 w-4" aria-hidden="true" />
          {label}
        </a>
      )}
    </div>
  );
}

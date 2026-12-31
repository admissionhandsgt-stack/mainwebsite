/** The counsellor band of the "top colleges" pages, with the short call-back form that asks NEET UG or NEET PG. Server only. */
import { pageCopy } from "@/lib/pageCopy";

export async function topBand(name: string, band: { title: string; body: string }) {
  const q = await pageCopy("site.quick_form", { college: name, topic: name }).catch(() => null);
  return {
    source: `Top colleges — ${name}`,
    level: "ug" as const,
    title: band.title,
    body: band.body,
    quick: q?.home_heading
      ? {
          heading: q.home_heading,
          copy: { name: q.name, phone: q.phone, rank: q.rank, rank_hint: q.rank_hint, button: q.button, done: q.done, privacy: q.privacy, level_ug: q.level_ug, level_pg: q.level_pg, rank_ug: q.rank_ug },
        }
      : undefined,
  };
}

import type { NavItem } from "@/lib/content";

/**
 * Menu items that follow the running NEET PG round (Admin → Navigation): a URL of `{round_page}` is the page of the round
 * whose result is next or just out (lib/mccResults.ts getNavRound), and `{round}` / `{year}` in the label or the line under
 * it are that round's. Between counsellings such an item is left out rather than shown with an empty link.
 */
export function fillRoundNav(items: NavItem[], round: { year: number; label: string; path: string } | null): NavItem[] {
  const words = (s: string) => (round ? s.replace(/\{round\}/g, round.label).replace(/\{year\}/g, String(round.year)) : s);
  return items
    .filter((i) => round || !/\{round/.test(`${i.url} ${i.label}`))
    .map((i) => ({
      ...i,
      url: round ? i.url.replace("{round_page}", round.path) : i.url,
      label: words(i.label),
      description: i.description ? words(i.description) : i.description,
      children: fillRoundNav(i.children, round),
    }));
}

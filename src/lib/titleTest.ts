/**
 * The title test on MD/MS college pages (2026-11-11, the competitive review's top lever: CTR at page-1 positions).
 * Half the pages — chosen by a hash of the slug, so a page is always in the same half — lead their <title> with the
 * figure people search for (the stipend a month, the 2026-27 fee, the NIRF rank or the seat count); the other half
 * keep the title they had, unchanged, as the control. Search Console then compares the halves over the same weeks
 * (lib/titleTestReport.ts, Admin → Search research), so a change in CTR that both halves share — a Google update, the
 * season — cancels out.
 *
 * Import-free: the page's title code and the report both read it. Ending the test: set `on` false (every page goes
 * back to the control title), or adopt the winner in collegeTitle and delete this file.
 */
export const TITLE_TEST = {
  id: "pg-college-figures",
  on: true,
  /** The day the test titles went live; the report's "after" window starts a week later, once Google has recrawled. */
  started: "2026-11-11",
  /** Search Console's data before this day is the "before" window, the same length as the after one (max 28 days). */
  settleDays: 7,
  /**
   * Decided 2026-12-11 on 21 days of after-data (18 Nov – 8 Dec against 21 Oct – 10 Nov): CTR lift +3.4% for the figures
   * half (difference in differences); per page, the median figures page's CTR rose 12% while the median control page's
   * fell 14%; the figures half lost less position (7.01 → 7.19 against 6.93 → 7.56). Within position bands neither was
   * clearly better. Nothing said the figure-first titles hurt, so every MD/MS page takes them (collegeSnippet.ts
   * figureTails) — from the day below, not at once: Google's December 2026 core update began about 10 Dec and runs two to
   * three weeks, and switching 275 titles inside it would mix our change with Google's. Until then the halves stay as
   * they are. If the update is still rolling out on that day (status.search.google.com), move the date.
   */
  adoptFrom: "2026-12-29",
} as const;

/** True once the figure-first titles apply to every MD/MS page. */
export const titleTestAdopted = (now = Date.now()) => now >= Date.parse(`${TITLE_TEST.adoptFrom}T00:00:00+05:30`);

/** FNV-1a over the test id and the slug: a stable half for every page, independent of any other test. */
export function titleGroup(slug: string): "control" | "figures" {
  let h = 0x811c9dc5;
  const key = `${TITLE_TEST.id}|${slug}`;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h & 1 ? "figures" : "control";
}

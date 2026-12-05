import { cache } from "react";
import { getMediaAsset, getSettings } from "@/lib/content";
import { PAGE_COPY, type CopyFields, type CopyKey } from "@/lib/pageCopyDefaults";

/**
 * Words and pictures for a page, driven from the admin (owner's rule,
 * 2026-10-18: "sab admin dashboard se drive ho").
 *
 * - **Copy** lives in `site_settings` as `<key>.<field>`, edited in Admin →
 *   Content → Text & numbers, one group per page. The registry and the shipped
 *   defaults are lib/pageCopyDefaults.ts; `scripts/seed_page_copy.mjs` creates
 *   the rows. A blank value falls back to the default, so a page always reads
 *   properly. Template pages (state, branch, college) take `{tokens}` such as
 *   `{state}` or `{year}`, filled with the page's live figures, so one row
 *   serves every state.
 * - **Hero photographs** are `media_assets` rows (Admin → Media), looked up by
 *   key, most specific first — e.g. `page.pg_state.kerala.hero`, then
 *   `page.pg_state.hero`. No row, or no image, and the hero is composed from
 *   light and line instead: never a stock picture standing in for a real place.
 *
 * Server only.
 */

/** One settings read per request, however many components ask. */
export const settingsForRequest = cache(getSettings);

export type CopyTokens = Record<string, string | number | null | undefined>;

// Line breaks survive (a "one per line" field is split on them); spaces around one, a Windows "\r\n" and
// runs of blank lines do not. Collapsing every run of whitespace used to turn "item \nitem" into one item.
const fill = (text: string, tokens: CopyTokens) =>
  text
    .replace(/\{(\w+)\}/g, (whole, key: string) => (key in tokens ? String(tokens[key] ?? "") : whole))
    .replace(/[^\S\n]*\n[^\S\n]*/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .replace(/[^\S\n]{2,}/g, " ")
    .trim();

const squash = (t: string) => t.replace(/\s+/g, " ").trim();

export async function pageCopy<K extends CopyKey>(key: K, tokens: CopyTokens = {}): Promise<CopyFields<K>> {
  const s = await settingsForRequest();
  const fields = PAGE_COPY[key].fields as Record<string, { value: string; was?: string[] }>;
  const out: Record<string, string> = {};
  for (const [field, def] of Object.entries(fields)) {
    const fromAdmin = (s[`${key}.${field}`] ?? "").trim();
    // A row still holding an earlier default word for word (the field's `was`) is the old default, not an admin's edit:
    // the code's current default wins at once, before seed_page_copy.mjs rewrites the row (2026-12-05) — so a deploy
    // that changes a default never serves the old wording until the seed runs.
    const stale = !!fromAdmin && !!def.was?.some((w) => squash(w) === squash(fromAdmin));
    out[field] = fill(fromAdmin && !stale ? fromAdmin : def.value, tokens);
  }
  return out as CopyFields<K>;
}

export interface HeroImage {
  url: string;
  alt: string;
  subject: string | null;
  attribution: string | null;
  license: string | null;
}

/** The first of these media keys that has an active image. */
export async function pageHeroImage(...keys: string[]): Promise<HeroImage | undefined> {
  for (const key of keys) {
    const a = await getMediaAsset(key);
    if (a?.imageUrl && a.imageUrl !== "none") {
      return {
        url: a.imageUrl,
        alt: a.altText ?? "",
        subject: a.subject ?? null,
        attribution: a.attribution ?? null,
        license: a.license ?? null,
      };
    }
  }
  return undefined;
}

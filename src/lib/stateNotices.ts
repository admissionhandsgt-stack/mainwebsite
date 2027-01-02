import { unstable_cache } from "next/cache";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { logError } from "@/lib/logger";

/**
 * A state's latest counselling notices, for its MBBS and MD/MS pages (owner, 2026-11-09: "states ka bhi ho aise jisse
 * hume acha traffic milega"). Every notice is one the alerts bar already carried: the owner-approved Zyn notices
 * (zyn_notices.state) and the site's own feed of the state boards (live_alerts.source, `FEED_STATE`). Newest first, the
 * last 75 days, each linked to the authority's own notice. A notice an admin switched off stays off; one that simply
 * expired from the bar is still history and is listed. Server only.
 */

/** The site's own feed sources (lib/alertFeed.ts ALERT_SOURCES) that belong to one state. */
export const FEED_STATE: Record<string, string> = {
  kea: "Karnataka",
  "mh-cet": "Maharashtra",
  tn: "Tamil Nadu",
  "kl-cee": "Kerala",
  "mh-pg": "Maharashtra",
  "mp-pg": "Madhya Pradesh",
  goa: "Goa",
  gj: "Gujarat",
  "gj-pg": "Gujarat",
  "gj-ug": "Gujarat",
  wb: "West Bengal",
  "wb-pg": "West Bengal",
  br: "Bihar",
  jh: "Jharkhand",
  pb: "Punjab",
  as: "Assam",
  cg: "Chhattisgarh",
  "cg-dme": "Chhattisgarh",
  uk: "Uttarakhand",
  hp: "Himachal Pradesh",
  py: "Puducherry",
};

const ALIAS: Record<string, string> = { pondicherry: "puducherry", orissa: "odisha", chattisgarh: "chhattisgarh", jammukashmir: "jammuandkashmir" };
export const stateKey = (s: string) => {
  const k = s.toLowerCase().replace(/&/g, "and").replace(/[^a-z]/g, "");
  return ALIAS[k] ?? k;
};

// What a notice is about, from its own words. A notice that names neither level (a board's "Seat matrix 2026") shows
// on both pages; one that names only the other level does not.
export const PG_WORDS = /\b(pg|p\.\s?g\.?|md|ms|m\.d\.|m\.s\.|mds|dnb|post[\s-]?grad\w*|pgmac|pgdac|pget|pgmcc|neet[\s-]*pg|super[\s-]?speciality|broad[\s-]?speciality)\b/i;
export const UG_WORDS = /\b(mbbs|bds|ug|u\.g\.|ugmac|under[\s-]?graduate|neet[\s-]*ug)\b/i;
/** Dental PG is NEET MDS, not MD/MS: off the MD/MS page (and, being PG, off the MBBS page). */
export const DENTAL_PG = /\b(m\.?d\.?s|pgdac)\b|\b(pg|post[\s-]?grad\w*)\s+(neet\s+)?dental|dental\s+(pg|post[\s-]?grad)/i;
/** A state board's other courses — occupational therapy, optometry, nursing, AYUSH… — are not this site's. */
export const OTHER_COURSES =
  /occupational\s+therapy|optometry|physiotherap|nursing|pharm|para[\s-]?medical|allied\s+health|\bb\.?\s?sc\b|\bm\.?\s?sc\b|ayush|\bbams\b|\bbhms\b|\bbums\b|\bbsms\b|homoeopath|ayurved|\bayu\b|unani|siddha|veterinary|\bbvsc\b/i;
/** "Tamil Nadu: Click here to download allotment order …" — the board's link text, not the notice's name. */
const tidy = (t: string) =>
  t
    .replace(/^([^:]{2,60}:\s*)?(?:[A-Z]{2,5}\s*-\s*)?click\s+here\s+to\s+(?:download|apply\s+for|view|see)\s+/i, "$1")
    .replace(/^([^:]{2,60}:\s*)([a-z])/, (_, a: string, c: string) => a + c.toUpperCase());

export interface StateNotice {
  title: string;
  url: string | null;
  /** ISO date the notice was published (or first seen). */
  on: string;
  authority: string | null;
  /** The approved summary and points (Zyn's public_brief / public_points), when the notice carries them. */
  brief: string | null;
  points: string[];
}

type Row = {
  title: string;
  url: string | null;
  on: string | Date;
  authority: string | null;
  state: string | null;
  level: string | null;
  source: string | null;
  brief: string | null;
  points: unknown;
};

/** Zyn's public summary, tidied: an empty brief is none; points are the non-empty strings, at most eight. */
function summary(r: Row): { brief: string | null; points: string[] } {
  const raw = typeof r.points === "string" ? (() => { try { return JSON.parse(r.points as string); } catch { return []; } })() : r.points;
  const points = Array.isArray(raw) ? raw.filter((p): p is string => typeof p === "string" && !!p.trim()).map((p) => p.trim()).slice(0, 8) : [];
  return { brief: r.brief?.trim() || null, points };
}

const loadAll = unstable_cache(
  async (): Promise<Row[]> =>
    (await db.execute(sql`
      SELECT a.title, a.link AS url, COALESCE(a.published_at, a.created_at) AS on, z.authority, z.state,
             z.payload->>'level' AS level, a.source,
             z.payload->>'public_brief' AS brief, z.payload->'public_points' AS points
        FROM live_alerts a
        LEFT JOIN zyn_notices z ON z.alert_id = a.id AND z.status = 'published'
       WHERE (z.id IS NOT NULL OR a.source IN (${sql.join(Object.keys(FEED_STATE).map((k) => sql`${k}`), sql`, `)}))
         AND (a.is_active OR (a.expires_at IS NOT NULL AND a.expires_at < now()))
         AND COALESCE(a.published_at, a.created_at) > now() - interval '75 days'
       ORDER BY COALESCE(a.published_at, a.created_at) DESC
       LIMIT 600`)) as unknown as Row[],
  ["state-notices-v2"],
  { revalidate: 900, tags: ["alerts"] },
);

export async function getStateNotices(state: string, level: "pg" | "ug", limit = 6): Promise<StateNotice[]> {
  try {
    const want = stateKey(state);
    const seen = new Set<string>();
    const out: StateNotice[] = [];
    for (const r of await loadAll()) {
      const where = r.state ?? (r.source ? FEED_STATE[r.source] : null);
      if (!where || stateKey(where) !== want) continue;
      if (OTHER_COURSES.test(r.title)) continue;
      // "Post MBBS" DNB and diploma seats are PG: read as such before looking for UG words.
      const words = r.title.replace(/post[\s-]*mbbs/gi, "PG");
      const pg = r.level === "pg" || PG_WORDS.test(words);
      const ug = r.level === "ug" || UG_WORDS.test(words);
      if (level === "pg" ? (ug && !pg) || DENTAL_PG.test(words) : pg && !ug) continue;
      const key = r.url ?? r.title;
      if (seen.has(key)) continue;
      seen.add(key);
      const on = r.on instanceof Date ? r.on.toISOString() : String(r.on);
      out.push({ title: tidy(r.title), url: r.url, on, authority: r.authority, ...summary(r) });
      if (out.length >= limit) break;
    }
    return out;
  } catch (error) {
    logError(error, { route: "stateNotices" });
    return [];
  }
}

/**
 * The counselling round a notice's title is about ("PUBLIC NOTICE FOR ROUND – 3 SCHEDULE", "3rd round", "Round-III"), 1 to 4;
 * null when it names none, or more than one (a notice on "Round 1 & 2 seats" is no news of a round).
 */
export function noticeRound(title: string): number | null {
  const found = new Set<number>();
  const words: Record<string, number> = { first: 1, second: 2, third: 3, i: 1, ii: 2, iii: 3 };
  for (const m of title.matchAll(/\bround\s*[-–—:.]?\s*(?:no\.?\s*)?([1-4]|iii|ii|i)\b/gi)) found.add(words[m[1].toLowerCase()] ?? Number(m[1]));
  for (const m of title.matchAll(/\b(?:([1-4])\s*(?:st|nd|rd|th)|(first|second|third))\s+(?:round|phase)\b/gi)) found.add(m[1] ? Number(m[1]) : words[m[2].toLowerCase()]);
  if (/\b(?:round|r)\s*[-–]?\s*[1-4]\s*(?:&|and|,|\/)\s*(?:round\s*[-–]?\s*)?[1-4]\b/i.test(title)) return null;
  return found.size === 1 ? [...found][0] : null;
}

/* ------------------------------------------------ every notice, for /neet-counselling-updates */

/** The national bodies' feed sources (lib/alertFeed.ts) and what to call them. */
const NATIONAL: Record<string, { who: string; level: "pg" | "ug" | null }> = {
  "mcc-pg": { who: "MCC", level: "pg" },
  "mcc-pg-notice": { who: "MCC", level: "pg" },
  "mcc-round": { who: "MCC", level: "pg" },
  "mcc-ss": { who: "MCC", level: "pg" },
  "mcc-ug": { who: "MCC", level: "ug" },
  nbems: { who: "NBEMS", level: "pg" },
  "nta-neet": { who: "NTA", level: "ug" },
};

export interface HubNotice extends StateNotice {
  /** The state, or the national body ("MCC", "NBEMS", "NMC"). */
  where: string;
  state: string | null;
}

const loadHub = unstable_cache(
  async (): Promise<Row[]> =>
    (await db.execute(sql`
      SELECT a.title, a.link AS url, COALESCE(a.published_at, a.created_at) AS on, z.authority, z.state,
             z.payload->>'level' AS level, a.source,
             z.payload->>'public_brief' AS brief, z.payload->'public_points' AS points
        FROM live_alerts a
        LEFT JOIN zyn_notices z ON z.alert_id = a.id AND z.status = 'published'
       WHERE (z.id IS NOT NULL
              OR a.source IN (${sql.join([...Object.keys(FEED_STATE), ...Object.keys(NATIONAL)].map((k) => sql`${k}`), sql`, `)}))
         AND (a.is_active OR (a.expires_at IS NOT NULL AND a.expires_at < now()))
         AND COALESCE(a.published_at, a.created_at) > now() - interval '75 days'
       ORDER BY COALESCE(a.published_at, a.created_at) DESC
       LIMIT 800`)) as unknown as Row[],
  ["hub-notices-v2"],
  { revalidate: 900, tags: ["alerts"] },
);

/**
 * MCC's own NEET PG notices that name one round, newest first, for that round's page ("neet pg round 3 latest news",
 * 2027-01-02). Our own pages in the alerts bar are not MCC's notices, so a link of ours is left out.
 */
export async function getMccRoundNotices(order: number, limit = 8): Promise<StateNotice[]> {
  const all = await getHubNotices("pg", 800);
  return all
    .filter((x) => x.where === "MCC" && !x.state && !x.url?.startsWith("/") && !/\bUG\b/.test(x.title) && noticeRound(x.title) === order)
    .slice(0, limit)
    .map((x) => ({ ...x, title: x.title.replace(/^MCC(?:\s*\((?:PG|UG)\))?\s*:\s*/i, "").replace(/\.pdf$/i, "") }));
}

/**
 * The newest NEET PG or NEET UG notices from MCC, NBEMS, NMC and every state authority we follow — the same notices
 * the alerts bar and the state pages carry, by the same rules (other courses and dental PG left out).
 */
export async function getHubNotices(level: "pg" | "ug", limit = 30): Promise<HubNotice[]> {
  try {
    const seen = new Set<string>();
    const out: HubNotice[] = [];
    for (const r of await loadHub()) {
      if (OTHER_COURSES.test(r.title)) continue;
      const nat = r.source ? NATIONAL[r.source] : undefined;
      const state = r.state ?? (r.source ? FEED_STATE[r.source] ?? null : null);
      const zynNational = !state && r.authority ? r.authority.split(/[\s(·,]/)[0] : null;
      const where = state ?? nat?.who ?? zynNational;
      if (!where) continue;
      const words = r.title.replace(/post[\s-]*mbbs/gi, "PG");
      const pg = r.level === "pg" || nat?.level === "pg" || PG_WORDS.test(words);
      const ug = r.level === "ug" || nat?.level === "ug" || UG_WORDS.test(words);
      if (level === "pg" ? (ug && !pg) || DENTAL_PG.test(words) : pg && !ug) continue;
      // One notice reaches us twice (the board's own feed and Zyn), under one link or one wording.
      const words2 = r.title.replace(/^[^:]{2,60}:\s*/, "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const key = r.url ?? r.title;
      if (seen.has(key) || seen.has(words2)) continue;
      seen.add(key);
      seen.add(words2);
      const on = r.on instanceof Date ? r.on.toISOString() : String(r.on);
      out.push({ title: tidy(r.title), url: r.url, on, authority: r.authority, where, state, ...summary(r) });
      if (out.length >= limit) break;
    }
    return out;
  } catch (error) {
    logError(error, { route: "hubNotices" });
    return [];
  }
}

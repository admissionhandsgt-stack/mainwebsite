/**
 * NEET PG percentile ↔ marks ↔ rank, from NBEMS's own result (score_ranks) — 2026-12-05.
 *
 * NBEMS declares the qualifying cut off as a percentile and prints it as marks. The rule that turns one into the other,
 * checked against all nine of NBEMS's figures for 2025 and 2026 (262/244/226 of 720; 276/255/235 of 800 and the
 * lowered 103/90/−40): a score's percentile is the share of ranked candidates who scored the same or less, and the cut
 * off at the Pth percentile is the lowest score whose share reaches P. So a table of every percentile in marks and AIR
 * is arithmetic on the result — never a forecast of where any reduction will land. No imports: safe in client code too.
 */

export const PERCENTILES = [50, 45, 40, 35, 30, 25, 20, 15, 10, 7, 5, 3, 1, 0];

/** One score row of the result, highest score first or in any order. */
export interface ScoreRow {
  score: number;
  rankMin: number;
  rankMax: number;
}

export interface PercentileRow {
  percentile: number;
  /** The lowest score at that percentile. */
  score: number;
  /** The last All India Rank at that score (every candidate at it or above). */
  lastRank: number;
  /** Candidates who scored at or above it. */
  atOrAbove: number;
}

/** The share (in %) of `ranked` candidates who scored `row.score` or less. */
export function atOrBelowPct(row: ScoreRow, ranked: number): number {
  return ranked > 0 ? (100 * (ranked - row.rankMin + 1)) / ranked : 0;
}

/** The lowest score at each percentile. Integer comparison, so 50.002% counts as the 50th and 49.99% does not. */
export function percentileRows(rows: ScoreRow[], ranked: number, list: number[] = PERCENTILES): PercentileRow[] {
  const asc = [...rows].sort((a, b) => a.score - b.score);
  const out: PercentileRow[] = [];
  for (const p of list) {
    const r = asc.find((x) => (ranked - x.rankMin + 1) * 100 >= p * ranked);
    if (r) out.push({ percentile: p, score: r.score, lastRank: r.rankMax, atOrAbove: r.rankMax });
  }
  return out;
}

/** "50th", "1st", "3rd", "0th". */
export function ordinal(n: number): string {
  const s = n % 100;
  if (s >= 11 && s <= 13) return `${n}th`;
  return `${n}${n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th"}`;
}

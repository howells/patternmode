/**
 * Shared logic for rendering weighted color segments — the one place that owns
 * how a raw distribution value is sanitized, totalled, and turned into a
 * percentage or a cumulative edge, plus the single contrast decision for
 * whether a color reads as light. Swatch's Distribution Segments, its weighted
 * `colors` fill and Parquet's Tiles all derive through here instead of
 * re-implementing the math, so the same input reads the same way in one and
 * two dimensions. What to do with an all-zero distribution stays each caller's
 * policy.
 */

/**
 * Treats a single distribution weight as a non-negative number: non-finite or
 * negative values become `0`. A `0` stays `0` — dropping zero-weight entries is
 * the caller's policy (Parquet filters them out; Distribution Bar keeps them as
 * identity-bearing zero-width segments).
 */
export const sanitizeWeight = (value: number): number =>
  Number.isFinite(value) && value > 0 ? value : 0;

/** The sanitized weights, their total, each weight's share, and the cumulative edges. */
export interface DerivedDistribution {
  /** Input values with non-finite or negative entries coerced to `0`. */
  sanitized: number[];
  /** Sum of the sanitized weights. */
  total: number;
  /**
   * Each sanitized weight as an unrounded percentage (0–100) of the total.
   * When the total is `0`, every percentage is `0` — any equal-weight fallback
   * for an all-zero distribution is the caller's policy.
   */
  percentages: number[];
  /**
   * Cumulative edges as percentages (0–100), one more than there are weights:
   * entry `i` is where weight `i` starts and entry `i + 1` where it ends. Each
   * edge is the running weight over the total, so the last is exactly `100`.
   * When the total is `0`, every edge is `0`.
   */
  edges: number[];
}

/**
 * Derives the sanitized weights, total, and unrounded percentages for one
 * weighted distribution. Pure: callers round percentages for display and decide
 * whether to drop or keep zero-weight entries.
 */
export const deriveDistribution = (values: number[]): DerivedDistribution => {
  const sanitized = values.map(sanitizeWeight);
  const total = sanitized.reduce((sum, weight) => sum + weight, 0);

  const toPercent = (weight: number) => (total > 0 ? (weight / total) * 100 : 0);

  const percentages = sanitized.map(toPercent);
  let running = 0;

  const edges = [0, ...sanitized.map((weight) => toPercent((running += weight)))];

  return { edges, percentages, sanitized, total };
};

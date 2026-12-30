import { clamp, deriveDistribution, sanitizeWeight } from "@patternmode/system";
import type { WeightedColorSegment } from "@patternmode/system";

/**
 * Weighted segment used by DistributionBar and DistributionDisplay. Extends the
 * shared {@link WeightedColorSegment} with a required stable `id` for editing.
 *
 * Named for the shape rather than for either consumer. It used to be
 * `DistributionBarSegment`, which typed the read-only `DistributionDisplay` on
 * the *editor's* segment type — one of four independent signals telling readers
 * that the read-only component was the editor, and part of why two consumers
 * concluded the catalog had no read-only distribution at all.
 */
export interface DistributionSegment extends WeightedColorSegment {
  id: string;
}

/** Segment metadata update; weight changes happen through boundary movement. */
export type DistributionSegmentUpdate = Partial<Omit<DistributionSegment, "value">> & {
  value?: never;
};

const roundValue = (value: number): number => Number(value.toFixed(1));

/** Derives the shared distribution (sanitized weights, percentages, edges) for segments. */
export const deriveSegmentDistribution = (segments: DistributionSegment[]) =>
  deriveDistribution(segments.map((segment) => segment.value));

/** Round each boundary once so the legend adds to 100, including any unassigned share. */
export const wholeShares = (edges: number[]) =>
  edges.slice(1).map((end, index) => Math.round(end) - Math.round(edges[index] ?? 0));

/** Sums sanitized segment weights, treating invalid or negative values as 0. */
export const getDistributionTotal = (segments: DistributionSegment[]): number =>
  deriveSegmentDistribution(segments).total;

/**
 * Returns the percentage position of the boundary after `boundaryIndex`,
 * rounded to one decimal. An index past the last segment reads as the end.
 */
export const getDistributionBoundaryPercent = (
  segments: DistributionSegment[],
  boundaryIndex: number,
): number => {
  const { edges } = deriveSegmentDistribution(segments);

  return roundValue(edges[Math.min(boundaryIndex + 1, segments.length)] ?? 0);
};

/** Work in tenths. Round one side only, leaving the exact balance on the other. */
export const moveWeights = (
  weights: readonly number[],
  index: number,
  delta: number,
  minimum: number,
): number[] => {
  const result = [...weights];
  const left = weights[index];
  const right = weights[index + 1];

  if (left === undefined || right === undefined || delta === 0) {
    return result;
  }

  const total = sanitizeWeight(left) * 10 + sanitizeWeight(right) * 10;
  const floor = clamp(minimum * 10, 0, total / 2);

  const next = clamp(Math.round((sanitizeWeight(left) + delta) * 10), floor, total - floor);

  result[index] = next / 10;
  result[index + 1] = (total - next) / 10;

  return result;
};

export const withWeights = (segments: DistributionSegment[], weights: readonly number[]) =>
  segments.map((segment, index) => {
    const value = weights[index];

    return value === undefined || value === segment.value ? segment : { ...segment, value };
  });

/** Transfer weight between neighbours without changing the sum or crossing the minimum. */
export const moveDistributionBoundary = (
  segments: DistributionSegment[],
  boundaryIndex: number,
  deltaValue: number,
  minValue: number,
): DistributionSegment[] =>
  withWeights(
    segments,
    moveWeights(
      segments.map(({ value }) => value),
      boundaryIndex,
      deltaValue,
      minValue,
    ),
  );

/** Removes a segment and redistributes its weight proportionally to the rest. */
export const removeDistributionSegment = (
  segments: DistributionSegment[],
  segmentId: string,
): DistributionSegment[] => {
  if (segments.length <= 1) {
    return segments;
  }

  const removed = segments.find((segment) => segment.id === segmentId);

  if (!removed) {
    return segments;
  }

  const remaining = segments.filter((segment) => segment.id !== segmentId);
  const total = getDistributionTotal(segments);
  const remainingTotal = getDistributionTotal(remaining);
  // Round cumulative boundaries, including equal shares when all the
  // remaining weights are zero. No last segment has to absorb a deficit.
  let running = 0;
  let assigned = 0;

  return remaining.map((segment, index) => {
    running += sanitizeWeight(segment.value);

    const share = remainingTotal > 0 ? running / remainingTotal : (index + 1) / remaining.length;

    const end = Math.round(share * total * 10);
    const value = (end - assigned) / 10;
    assigned = end;

    return { ...segment, value };
  });
};

/** Updates non-weight segment metadata such as label or color. */
export const updateDistributionSegment = (
  segments: DistributionSegment[],
  segmentId: string,
  update: DistributionSegmentUpdate,
): DistributionSegment[] =>
  segments.map((segment) => (segment.id === segmentId ? { ...segment, ...update } : segment));

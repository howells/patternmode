import type { AdvanceDirection, DeckItem, DeckMode } from "./types";

export interface AdvanceDecisionInput {
  allowedDirections: AdvanceDirection[];
  /** Pixel threshold, or width ratio when <= 1. */
  distanceThreshold: number;
  offsetX: number;
  /** Horizontal velocity threshold in px/s. */
  velocityThreshold: number;
  velocityX: number;
  width: number;
}

/** Result of evaluating a drag or keyboard advance gesture. */
export interface AdvanceDecision {
  accepted: boolean;
  direction: AdvanceDirection;
}

const normalizeIndex = (index: number, length: number): number =>
  ((index % length) + length) % length;

const UINT32_RANGE = 4_294_967_296;

const toUint32 = (value: number): number => ((value % UINT32_RANGE) + UINT32_RANGE) % UINT32_RANGE;

/** Folds the high half of a 32-bit value into the low half so every character reaches every bit. */
const fold = (value: number): number => toUint32(value + Math.floor(value / 65_536));

/**
 * Unsigned multiplicative hash over the id with a final mix. The earlier form
 * took `Math.abs` of a signed product, which capped the result at 2^31, so
 * every id landed in the lower half of the range and every card tilted the
 * same way; it also left ids that differ only in their last characters nearly
 * identical. Arithmetic only: the lint config forbids bitwise operators.
 */
const hashString = (value: string): number => {
  let hash = 2_166_136_261;

  for (let index = 0; index < value.length; index += 1) {
    hash = toUint32(Math.imul(fold(hash + (value.codePointAt(index) ?? 0)), 16_777_619));
  }

  hash = toUint32(Math.imul(fold(hash), 2_654_435_761));
  hash = toUint32(Math.imul(fold(hash), 2_246_822_507));

  return fold(hash);
};

/** Returns the visible stack slice, wrapping repeated items only in cycle mode. */
export const getVisibleDeckItems = (
  items: DeckItem[],
  index: number,
  visibleCount: number,
  mode: DeckMode,
): DeckItem[] => {
  if (items.length === 0 || visibleCount <= 0) {
    return [];
  }

  if (mode === "finite") {
    const start = Math.max(0, index);

    return items.slice(start, start + visibleCount);
  }

  const start = normalizeIndex(index, items.length);

  return Array.from({ length: Math.min(visibleCount, items.length) }, (_, depth) => {
    const itemIndex = (start + depth) % items.length;
    const item = items[itemIndex];

    if (item === undefined) {
      throw new Error("Expected visible deck item to exist.");
    }

    return item;
  });
};

/** Returns the next index, wrapping only in cycle mode. */
export const getNextDeckIndex = (index: number, length: number, mode: DeckMode): number => {
  if (length <= 0) {
    return 0;
  }

  const next = index + 1;

  return mode === "cycle" ? normalizeIndex(next, length) : Math.min(Math.max(next, 0), length);
};

/** Builds a stable React key that changes each cycle pass for repeated items. */
export const getDeckRenderKey = (
  itemId: string,
  absoluteIndex: number,
  length: number,
  mode: DeckMode,
): string => {
  if (mode !== "cycle" || length <= 0) {
    return itemId;
  }

  return `${itemId}:${Math.floor(absoluteIndex / length)}`;
};

/**
 * Evaluates whether drag distance or velocity should advance a card.
 *
 * Direction is inferred from the dominant horizontal movement, then checked
 * against `allowedDirections`.
 */
export const getAdvanceDecision = (input: AdvanceDecisionInput): AdvanceDecision => {
  const width = Math.max(input.width, 1);

  const distanceThreshold =
    input.distanceThreshold <= 1 ? width * input.distanceThreshold : input.distanceThreshold;

  const distanceAccepted = Math.abs(input.offsetX) >= distanceThreshold;
  const velocityAccepted = Math.abs(input.velocityX) >= input.velocityThreshold;

  const primaryMovement =
    Math.abs(input.offsetX) >= Math.abs(input.velocityX) / 4 ? input.offsetX : input.velocityX;

  const direction: AdvanceDirection = primaryMovement < 0 ? "left" : "right";
  const directionAllowed = input.allowedDirections.includes(direction);

  return {
    accepted: directionAllowed && (distanceAccepted || velocityAccepted),
    direction,
  };
};

/** Resolves deterministic per-card rotation from an item id and spread. */
export const resolveCardRotation = (id: string, spread: number): number => {
  if (spread <= 0) {
    return 0;
  }

  const hash = hashString(id);
  const normalized = hash / 0xff_ff_ff_ff;

  return Number(((normalized * 2 - 1) * spread).toFixed(3));
};

import { useMotionValue } from "motion/react";
import type { MotionValue, PanInfo } from "motion/react";
import { useLayoutEffect, useRef } from "react";
import type { KeyboardEvent } from "react";
// oxlint-disable-next-line react-doctor/no-flush-sync -- Motion calls onDragEnd after rendering. Commit only a qualifying swipe before the browser paints the release frame.
import { flushSync } from "react-dom";

import { getAdvanceDecision, getNextDeckIndex } from "../logic";
import type {
  AdvanceDirection,
  DeckAdvanceEvent,
  DeckItem,
  DeckMode,
  DeckRootProps,
} from "../types";
import { getReleasePosition } from "./deck-motion";
import type { CardRelease } from "./deck-motion";

const RANGE_NAVIGATION_KEYS = new Set([
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "End",
  "Home",
  "PageDown",
  "PageUp",
]);

interface DragRelease extends CardRelease {
  x: MotionValue<number> | null;
}

export interface DeckAdvance {
  event: DeckAdvanceEvent;
  release: DragRelease | undefined;
}

/** Drag, keyboard, and advance-lifecycle handlers shared by the deck's cards. */
export const useDeckInteractions = ({
  accepted,
  activeCard,
  activeIndex,
  allowedDirections,
  cards,
  disabled,
  dispatch,
  distanceThreshold,
  mode,
  onAdvance,
  onAdvanceEnd,
  onExhausted,
  onIndexChange,
  onKeyDown,
  velocityThreshold,
}: {
  accepted: DeckAdvance | null;
  activeCard: DeckItem | undefined;
  activeIndex: number;
  allowedDirections: AdvanceDirection[];
  cards: DeckItem[];
  disabled: boolean;
  dispatch: (advance: DeckAdvance) => void;
  distanceThreshold: number;
  mode: DeckMode;
  onAdvance: DeckRootProps["onAdvance"];
  onAdvanceEnd: DeckRootProps["onAdvanceEnd"];
  onExhausted: DeckRootProps["onExhausted"];
  onIndexChange: DeckRootProps["onIndexChange"];
  onKeyDown: DeckRootProps["onKeyDown"];
  velocityThreshold: number;
}) => {
  /** The active card's horizontal drag offset, shared by the stack without re-rendering it. */
  const dragOffset = useMotionValue(0);
  // AnimatePresence reports all overlapping exits together. Retain only
  // gestures which actually changed the deck, in the order they were accepted.
  const exiting = useRef<DeckAdvanceEvent[]>([]);
  useLayoutEffect(() => {
    if (accepted !== null) {
      exiting.current.push(accepted.event);
      // Only a committed exit gets the first spring sample. A controlled
      // parent can decline the swipe and let Motion return the card instead.
      const { event, release } = accepted;
      if (release?.x) {
        release.x.set(getReleasePosition(event.direction, release));
      }
    }
  }, [accepted]);

  const handleExitComplete = () => {
    const completed = exiting.current;
    exiting.current = [];
    for (const event of completed) {
      onAdvanceEnd?.(event);
    }
  };

  const commitAdvance = (direction: AdvanceDirection, release?: DragRelease) => {
    if (disabled || activeCard === undefined) {
      return;
    }

    const nextIndex = getNextDeckIndex(activeIndex, cards.length, mode);
    const event: DeckAdvanceEvent = {
      direction,
      index: activeIndex,
      itemId: activeCard.id,
      mode,
      nextIndex,
    };

    dispatch({ event, release });
    onAdvance?.(event);
    onIndexChange?.(nextIndex);

    if (mode === "finite" && nextIndex >= cards.length) {
      onExhausted?.();
    }
  };

  const handleDrag = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    dragOffset.set(info.offset.x);
  };

  const handleDragEnd = (offsetX: number, release: DragRelease) => {
    const { velocity, width } = release;
    dragOffset.set(0);

    // A drag can only start on a card the pointer hit, so a laid-out card
    // always has a width. Zero means the card was never measured.
    if (width <= 0) {
      throw new Error("Deck could not measure the active card's width at drag start.");
    }

    const decision = getAdvanceDecision({
      allowedDirections,
      distanceThreshold,
      offsetX,
      velocityThreshold,
      velocityX: velocity,
      width,
    });

    if (decision.accepted) {
      flushSync(() => {
        commitAdvance(decision.direction, release);
      });
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);

    if (event.defaultPrevented || disabled) {
      return;
    }

    if (RANGE_NAVIGATION_KEYS.has(event.key)) {
      event.preventDefault();
    }

    if (event.key === "ArrowLeft" && allowedDirections.includes("left")) {
      commitAdvance("left");
    }

    if (event.key === "ArrowRight" && allowedDirections.includes("right")) {
      commitAdvance("right");
    }
  };

  return {
    dragOffset,
    handleDrag,
    handleDragEnd,
    handleExitComplete,
    handleKeyDown,
  };
};

export type DeckInteractions = ReturnType<typeof useDeckInteractions>;

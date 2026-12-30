"use client";

import { joinClassNames } from "@patternmode/system";
import { useReducedMotion } from "motion/react";
import { useId, useState } from "react";
import type { CSSProperties } from "react";

import { getVisibleDeckItems } from "../logic";
import type { DeckItem, DeckRootProps } from "../types";
import { getDeckControlProps } from "./deck-a11y";
import { DeckCard } from "./deck-card";
import {
  DEFAULT_DIRECTIONS,
  DEFAULT_DISTANCE_THRESHOLD,
  DEFAULT_DRAG_ELASTIC,
  DEFAULT_ENTER,
  DEFAULT_PEEK_OFFSET,
  DEFAULT_PERSPECTIVE,
  DEFAULT_ROTATION,
  DEFAULT_SCALE_STEP,
  DEFAULT_VELOCITY_THRESHOLD,
  DEFAULT_VISIBLE_COUNT,
} from "./deck-constants";
import { DeckEmpty } from "./deck-empty";
import { DeckStack } from "./deck-stack";
import { useDeckChildren } from "./use-deck-children";
import { useDeckInteractions } from "./use-deck-interactions";
import type { DeckAdvance } from "./use-deck-interactions";

/** Track the pass through a cyclic deck so a repeated card mounts under a new key.
 * Only a gesture which the parent accepted on this update has an exit direction.
 * An external index change or replacement of the current card has none. */
const useDeckPosition = (
  activeIndex: number,
  activeCard: DeckItem | undefined,
  count: number,
  request: DeckAdvance | null,
  controlled: boolean,
) => {
  const activeId = activeCard?.id;

  const [position, setPosition] = useState({
    accepted: request,
    activeId,
    base: activeIndex,
    index: activeIndex,
    request,
  });

  if (
    position.index !== activeIndex ||
    position.activeId !== activeId ||
    position.request !== request
  ) {
    const accepted =
      request !== position.request &&
      request?.event.nextIndex === activeIndex &&
      (!controlled || activeIndex !== position.index)
        ? request
        : null;

    const delta = count > 0 ? (((activeIndex - position.index) % count) + count) % count : 0;

    const base = position.base + (accepted === null ? delta : 1);
    setPosition({ accepted, activeId, base, index: activeIndex, request });
  }

  const { accepted, base } = position;

  const exitCustom = {
    direction: accepted?.event.direction ?? null,
    release: accepted?.release,
  };

  return { accepted, base, exitCustom };
};

export const DeckRoot = ({
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  allowedDirections = DEFAULT_DIRECTIONS,
  children,
  className,
  defaultIndex = 0,
  disabled = false,
  distanceThreshold = DEFAULT_DISTANCE_THRESHOLD,
  dragElastic = DEFAULT_DRAG_ELASTIC,
  enter = DEFAULT_ENTER,
  index,
  mode = "cycle",
  onAdvance,
  onAdvanceEnd,
  onExhausted,
  onIndexChange,
  onKeyDown,
  peekOffset = DEFAULT_PEEK_OFFSET,
  perspective = DEFAULT_PERSPECTIVE,
  renderOverlay,
  rotation = DEFAULT_ROTATION,
  scaleStep = DEFAULT_SCALE_STEP,
  style,
  velocityThreshold = DEFAULT_VELOCITY_THRESHOLD,
  visibleCount = DEFAULT_VISIBLE_COUNT,
  ...props
}: DeckRootProps) => {
  const generatedId = useId();

  const [request, setRequest] = useState<{
    advance: DeckAdvance | null;
    index: number;
  }>({
    advance: null,
    index: defaultIndex,
  });

  const reduceMotion = useReducedMotion() === true;
  const activeIndex = index ?? request.index;
  const { cards, empty } = useDeckChildren(children, generatedId);

  const visibleCards = getVisibleDeckItems(cards, activeIndex, visibleCount, mode);

  const [activeCard] = visibleCards;

  const { accepted, base, exitCustom } = useDeckPosition(
    activeIndex,
    activeCard,
    cards.length,
    request.advance,
    index !== undefined,
  );

  const exhausted = mode === "finite" && visibleCards.length === 0;

  const interactions = useDeckInteractions({
    accepted,
    activeCard,
    activeIndex,
    allowedDirections,
    cards,
    disabled,
    dispatch: (advance) => {
      setRequest({ advance, index: advance.event.nextIndex });
    },
    distanceThreshold,
    mode,
    onAdvance,
    onAdvanceEnd,
    onExhausted,
    onIndexChange,
    onKeyDown,
    velocityThreshold,
  });

  const perspectiveVariable = { "--deck-perspective": `${perspective}px` };
  const rootStyle: CSSProperties = { ...style, ...perspectiveVariable };

  return (
    <div
      {...props}
      className={joinClassNames("patternmode-deck", className)}
      data-disabled={disabled ? "true" : undefined}
      data-empty={exhausted ? "true" : undefined}
      style={rootStyle}
    >
      <input
        {...getDeckControlProps({
          activeCard,
          activeIndex,
          ariaLabel,
          ariaLabelledBy,
          cards,
        })}
        className="patternmode-deck__control"
        disabled={disabled}
        onKeyDown={interactions.handleKeyDown}
      />
      <DeckStack
        cardsLength={cards.length}
        enter={enter}
        mode={mode}
        stack={{
          activeIndex,
          disabled,
          dragElastic,
          exitCustom,
          interactions,
          peekOffset,
          reduceMotion,
          renderOverlay,
          rotation,
          scaleStep,
          visibleCount,
        }}
        visibleCards={visibleCards}
        visualBaseIndex={base}
      />
      {exhausted && empty !== null ? empty : null}
    </div>
  );
};

DeckRoot.displayName = "Deck";

const Deck = Object.assign(DeckRoot, {
  Card: DeckCard,
  Empty: DeckEmpty,
});

export { Deck };

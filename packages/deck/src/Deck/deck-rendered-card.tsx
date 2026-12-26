"use client";

import { assignRef, joinClassNames } from "@patternmode/system";
import {
  animate,
  frameData,
  m,
  useIsPresent,
  useMotionValue,
  useMotionValueEvent,
  usePresenceData,
  useSpring,
  useTransform,
} from "motion/react";
import type { MotionStyle, MotionValue, PanInfo } from "motion/react";
import { useCallback, useRef, useState } from "react";

import { resolveCardRotation } from "../logic";
import type { AdvanceDirection, DeckCardProps, DeckItem, DeckRootProps } from "../types";
import { getCardRole } from "./deck-a11y";
import {
  BG_RESPONSE_FACTOR,
  BG_RESPONSE_RAMP,
  CARD_DEFAULT_SPRING,
  CARD_ENTER_OFFSET,
  CARD_ENTER_SCALE,
  CARD_ROTATE_SPRING,
  CARD_SCALE_SPRING,
  CARD_Y_SPRING,
  DRAG_INFLUENCE_RAMP,
  DRAG_TILT_MAX,
  DRAG_TILT_RAMP,
} from "./deck-constants";
import { cardExitVariants } from "./deck-motion";
import type { CardExit } from "./deck-motion";
import type { DeckInteractions } from "./use-deck-interactions";

/** Everything a rendered card shares with the rest of the stack. */
export interface DeckStackState {
  activeIndex: number;
  disabled: boolean;
  dragElastic: number;
  exitCustom: CardExit;
  interactions: DeckInteractions;
  peekOffset: number;
  reduceMotion: boolean;
  renderOverlay: DeckRootProps["renderOverlay"];
  rotation: number;
  scaleStep: number;
  visibleCount: number;
}

type PointerLikeEvent = MouseEvent | TouchEvent | PointerEvent;

// A departing card keeps its old React props. Capture the direction that
// actually dismissed it before a subsequent gesture changes the presence data.
const useCardDirection = (present: boolean, current: AdvanceDirection | null) => {
  const latest: unknown = usePresenceData();
  const [departure, setDeparture] = useState<AdvanceDirection | null>();
  if (!present && departure === undefined) {
    if (
      // oxlint-disable-next-line anti-slop/no-runtime-typeof -- Motion returns untyped presence data. Guard the record before validating the direction.
      typeof latest !== "object" ||
      latest === null ||
      !("direction" in latest) ||
      (latest.direction !== null && latest.direction !== "left" && latest.direction !== "right")
    ) {
      throw new Error("Deck exit is missing its direction.");
    }
    setDeparture(latest.direction);
  }
  if (present && departure !== undefined) {
    setDeparture(undefined);
  }
  return departure === undefined ? current : departure;
};

const MIN_CARD_SCALE = 0.7;

/** Where a card settles at a given depth when nothing is being dragged. */
const getRestPose = (depth: number, { peekOffset, scaleStep }: DeckStackState) => ({
  scale: Math.max(MIN_CARD_SCALE, 1 - depth * scaleStep),
  y: depth * peekOffset,
});

/**
 * How far the active card's tilt departs from its idle rotation at a drag
 * offset: the idle rotation fades out over the first pixels of the drag while
 * a tilt in the drag direction grows.
 */
const getDragTilt = (offset: number, idleRotate: number) => {
  const influence = Math.min(1, Math.abs(offset) / DRAG_INFLUENCE_RAMP);

  return (offset / DRAG_TILT_RAMP) * DRAG_TILT_MAX - idleRotate * influence;
};

/**
 * A background card's response to the active card being dragged: it moves
 * part of the way toward the slot in front of it. Derived from the stack's
 * drag offset Motion value and composed onto the rest pose through separate
 * transform channels (`scaleX`/`scaleY`, `translateY`), so dragging never
 * re-renders React.
 */
const useDragResponse = (dragOffset: MotionValue<number>, depth: number, stack: DeckStackState) => {
  const rest = getRestPose(depth, stack);
  const promoted = getRestPose(depth - 1, stack);
  const responds = depth > 0 && !stack.reduceMotion;
  const progress = useTransform(dragOffset, (offset) =>
    responds ? Math.min(1, Math.abs(offset) / BG_RESPONSE_RAMP) * BG_RESPONSE_FACTOR : 0,
  );
  const scale = useSpring(
    useTransform(progress, (value) => 1 + ((promoted.scale - rest.scale) * value) / rest.scale),
    CARD_SCALE_SPRING,
  );
  const lift = useSpring(
    useTransform(progress, (value) => (promoted.y - rest.y) * value),
    CARD_Y_SPRING,
  );

  return { lift, rest, scale };
};

/** Only late arrivals behind the current card rise from below the stack. */
const getCardAnimation = (
  reduceMotion: boolean,
  front: boolean,
  entering: boolean,
  idleRotate: number,
  rest: { scale: number; y: number },
) => {
  if (reduceMotion) {
    return { animate: false, initial: false };
  }

  return {
    animate: { opacity: 1, rotate: idleRotate, ...rest },
    exit: front ? "exit" : "fade",
    initial:
      entering && !front
        ? {
            opacity: 0,
            rotate: idleRotate,
            scale: rest.scale * CARD_ENTER_SCALE,
            y: rest.y + CARD_ENTER_OFFSET,
          }
        : false,
  };
};

const useCardDrag = (consumerRef: DeckCardProps["ref"], active: boolean, reduceMotion: boolean) => {
  // Motion keeps the same node when a background card becomes the front card.
  // Measure the card being dragged, even when it mounted several turns ago.
  const cardRef = useRef<HTMLDivElement | null>(null);
  const dragWidth = useRef(0);
  const dragX = useMotionValue(0);
  const x = useMotionValue(0);

  // Motion starts the return spring before calling onDragEnd. Hold the
  // release position until we know whether this card stays or exits.
  useMotionValueEvent(dragX, "change", (offset) => {
    const releasing = dragWidth.current > 0 && dragX.isAnimating();
    if (active && !releasing) {
      x.set(offset);
    }
  });

  // oxlint-disable-next-line react-doctor/react-compiler-no-manual-memoization -- an inline ref callback makes React 19 call ref(null) then ref(node) on every render; the library build does not run React Compiler.
  const attachCardRef = useCallback(
    (node: HTMLDivElement | null) => {
      cardRef.current = node;
      assignRef(consumerRef, node);
    },
    [consumerRef],
  );

  const handleDragStart = () => {
    dragWidth.current = cardRef.current?.getBoundingClientRect().width ?? 0;
  };

  const takeRelease = (velocity: number) => {
    const release = {
      // Continue from the last rendered drag frame. Pointer-up can land
      // just before a refresh, leaving almost no time on the event clock.
      elapsed: frameData.delta,
      position: x.get(),
      velocity,
      width: dragWidth.current,
      x: reduceMotion ? null : x,
    };
    dragWidth.current = 0;
    return release;
  };

  return { attachCardRef, dragX, handleDragStart, takeRelease, x };
};

export const DeckRenderedCard = ({
  depth,
  entering,
  item,
  stack,
}: {
  depth: number;
  /** True when this card joined the visible stack after the deck first rendered. */
  entering: boolean;
  item: DeckItem;
  stack: DeckStackState;
}) => {
  const { disabled, exitCustom, interactions, reduceMotion } = stack;
  // AnimatePresence retains the departing card at its old depth until its exit ends.
  const present = useIsPresent();
  const direction = useCardDirection(present, exitCustom.direction);
  const front = depth === 0;
  const active = present && front;
  const cardProps = item.element.props;
  const idleRotate = reduceMotion ? 0 : resolveCardRotation(item.id, stack.rotation);
  const tilt = useMotionValue(0);
  const { attachCardRef, dragX, handleDragStart, takeRelease, x } = useCardDrag(
    cardProps.ref,
    active,
    reduceMotion,
  );
  const response = useDragResponse(interactions.dragOffset, depth, stack);
  const depthVariable = { "--deck-depth": depth };
  const style: MotionStyle = {
    ...cardProps.style,
    ...depthVariable,
    rotateZ: tilt,
    scaleX: response.scale,
    scaleY: response.scale,
    translateY: response.lift,
    x,
    zIndex: front && !present ? stack.visibleCount + 1 : stack.visibleCount - depth,
  };
  if (reduceMotion) {
    style.scale = response.rest.scale;
    style.y = response.rest.y;
  }

  const handleDrag = (event: PointerLikeEvent, info: PanInfo) => {
    interactions.handleDrag(event, info);

    if (!reduceMotion) {
      tilt.jump(getDragTilt(info.offset.x, idleRotate));
    }
  };

  const handleDragEnd = (_event: PointerLikeEvent, info: PanInfo) => {
    animate(tilt, 0, CARD_ROTATE_SPRING);
    interactions.handleDragEnd(info.offset.x, takeRelease(info.velocity.x));
  };

  const dragProps =
    front && !disabled
      ? {
          drag: "x" as const,
          onDrag: handleDrag,
          onDragEnd: handleDragEnd,
          onDragStart: handleDragStart,
          whileDrag: { cursor: "grabbing", scale: reduceMotion ? 1 : 1.02 },
        }
      : { drag: false as const };

  return (
    <m.div
      {...cardProps}
      {...dragProps}
      {...getCardAnimation(reduceMotion, front, entering, idleRotate, response.rest)}
      _dragX={dragX}
      aria-hidden={active ? undefined : true}
      className={joinClassNames("patternmode-deck-card", cardProps.className)}
      custom={exitCustom}
      data-active={active}
      data-depth={depth}
      data-direction={direction ?? undefined}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={stack.dragElastic}
      dragMomentum={!reduceMotion}
      dragTransition={{
        bounceDamping: reduceMotion ? 35 : 22,
        bounceStiffness: 300,
        power: 0.3,
        timeConstant: 350,
      }}
      inert={active ? undefined : true}
      ref={attachCardRef}
      role={getCardRole(item)}
      style={style}
      transition={{
        default: CARD_DEFAULT_SPRING,
        opacity: { duration: 0.2, ease: "easeOut" },
        rotate: CARD_ROTATE_SPRING,
        scale: CARD_SCALE_SPRING,
        y: CARD_Y_SPRING,
      }}
      variants={cardExitVariants}
    >
      {cardProps.children}
      {stack.renderOverlay?.({
        active: front,
        depth,
        direction,
        index: stack.activeIndex + depth,
        itemId: item.id,
      })}
    </m.div>
  );
};

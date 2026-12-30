import { spring } from "motion/react";

import type { AdvanceDirection } from "../types";
import {
  CARD_EXIT_FAST_SPRING,
  CARD_EXIT_SLOW_SPRING,
  EXIT_DISTANCE,
  EXIT_ROTATION,
} from "./deck-constants";

const opacity = { duration: 0.15, ease: "linear" } as const;
const fade = { opacity: 0, transition: { opacity } };

export interface CardRelease {
  elapsed: number;
  position: number;
  velocity: number;
  width: number;
}

export interface CardExit {
  direction: AdvanceDirection | null;
  release: CardRelease | undefined;
}

const getSwipeExit = (direction: AdvanceDirection, release: CardRelease) => {
  const sign = direction === "left" ? -1 : 1;
  const speed = Math.max(0, sign * release.velocity);
  const settings = speed > 600 ? CARD_EXIT_FAST_SPRING : CARD_EXIT_SLOW_SPRING;
  // A long drag may already be past the usual destination. Leave room for
  // the outward velocity, but don't let closely spaced events send a card
  // more than one exit distance past the point where it was released.
  const distance = release.width * EXIT_DISTANCE;
  const rate = Math.sqrt(settings.stiffness);
  const launch = Math.min(speed, distance * rate);

  const target = sign * Math.max(distance, sign * release.position + launch / rate);

  const keyframes: [number, number] = [release.position, target];
  const velocity = sign * launch;

  return { keyframes, settings, velocity };
};

export const getReleasePosition = (direction: AdvanceDirection, release: CardRelease) => {
  const { keyframes, settings, velocity } = getSwipeExit(direction, release);

  return spring({ ...settings, keyframes, velocity }).next(release.elapsed).value;
};

export const cardExitVariants = {
  exit: ({ direction, release }: CardExit) => {
    if (direction === null) {
      return fade;
    }

    const sign = direction === "left" ? -1 : 1;
    const swipe = release && getSwipeExit(direction, release);
    const settings = swipe?.settings ?? CARD_EXIT_SLOW_SPRING;

    return {
      opacity: 0,
      rotate: sign * EXIT_ROTATION,
      // Settle the drag tilt on the same spring as the exit rotation.
      rotateZ: 0,
      scale: 0.96,
      transition: {
        ...settings,
        // Keep text opaque while it passes over the next card.
        opacity: { delay: 0.24, duration: 0.16, ease: "linear" },
        velocity: 0,
        // Continue the same spring from the sample already painted on release.
        x: {
          ...settings,
          delay: -(release?.elapsed ?? 0) / 1000,
          velocity: swipe?.velocity ?? 0,
        },
      },
      x: swipe?.keyframes ?? `${sign * EXIT_DISTANCE * 100}%`,
    };
  },
  fade,
};

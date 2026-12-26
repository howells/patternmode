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
  position: number;
  velocity: number;
  width: number;
}

export interface CardExit {
  direction: AdvanceDirection | null;
  release: CardRelease | undefined;
}

export const cardExitVariants = {
  exit: ({ direction, release }: CardExit) => {
    if (direction === null) {
      return fade;
    }
    const sign = direction === "left" ? -1 : 1;
    const speed = Math.max(0, sign * (release?.velocity ?? 0));
    const spring = speed > 600 ? CARD_EXIT_FAST_SPRING : CARD_EXIT_SLOW_SPRING;
    // A long drag may already be past the usual destination. Leave room for
    // the outward velocity, but don't let closely spaced events send a card
    // more than one exit distance past the point where it was released.
    const distance = (release?.width ?? 0) * EXIT_DISTANCE;
    const rate = Math.sqrt(spring.stiffness);
    const launch = Math.min(speed, distance * rate);
    const x = release
      ? sign * Math.max(distance, sign * release.position + launch / rate)
      : `${sign * EXIT_DISTANCE * 100}%`;
    return {
      opacity: 0,
      rotate: sign * EXIT_ROTATION,
      // Settle the drag tilt on the same spring as the exit rotation.
      rotateZ: 0,
      scale: 0.96,
      transition: {
        ...spring,
        // Keep text opaque while it passes over the next card.
        opacity: { delay: 0.24, duration: 0.16, ease: "linear" },
        velocity: 0,
        x: { ...spring, velocity: sign * launch },
      },
      x,
    };
  },
  fade,
};

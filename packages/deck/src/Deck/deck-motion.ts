import type { AdvanceDirection } from "../types";
import { CARD_EXIT_FAST_SPRING, CARD_EXIT_SLOW_SPRING, EXIT_ROTATION } from "./deck-constants";

const opacity = { duration: 0.15, ease: "linear" } as const;
const fade = { opacity: 0, transition: { opacity } };

export const cardExitVariants = {
  exit: ({ direction, velocity }: { velocity: number; direction: AdvanceDirection | null }) => {
    if (direction === null) {
      return fade;
    }
    return {
      opacity: 0,
      rotate: direction === "left" ? -EXIT_ROTATION : EXIT_ROTATION,
      scale: 0.96,
      transition: {
        ...(Math.abs(velocity) > 600 ? CARD_EXIT_FAST_SPRING : CARD_EXIT_SLOW_SPRING),
        // Keep text opaque while it passes over the next card.
        opacity: { delay: 0.24, duration: 0.16, ease: "linear" },
      },
      x: direction === "left" ? "-120%" : "120%",
    };
  },
  fade,
};

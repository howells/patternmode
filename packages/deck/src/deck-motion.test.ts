import { describe, expect, it } from "vitest";

import { CARD_EXIT_FAST_SPRING } from "./Deck/deck-constants";
import { cardExitVariants } from "./Deck/deck-motion";

describe("Deck release", () => {
  it.each(["left", "right"] as const)("continues a swipe to the %s", (direction) => {
    const sign = direction === "left" ? -1 : 1;
    const destination = (position: number, velocity = 0) => {
      const exit = cardExitVariants.exit({
        direction,
        release: { position: position * sign, velocity: velocity * sign, width: 300 },
      });
      if (!("x" in exit)) {
        throw new Error("A swipe must have an exit destination");
      }
      return exit.x;
    };

    expect(destination(140)).toBe(sign * 360);
    expect(destination(360)).toBe(sign * 360);
    expect(destination(437)).toBe(sign * 437);
    expect(destination(437, -100)).toBe(sign * 437);
    expect(Number(destination(437, 800)) * sign).toBeGreaterThan(437);
  });

  it.each(["left", "right"] as const)("bounds a fast flick to the %s", (direction) => {
    const sign = direction === "left" ? -1 : 1;
    const flick = (position: number, velocity: number) => {
      const exit = cardExitVariants.exit({
        direction,
        release: { position: sign * position, velocity: sign * velocity, width: 240 },
      });
      if (!("x" in exit)) {
        throw new Error("A flick must have an exit destination");
      }
      return { speed: sign * exit.transition.x.velocity, target: sign * Number(exit.x) };
    };

    const rate = Math.sqrt(CARD_EXIT_FAST_SPRING.stiffness);
    const long = flick(365.4, 101_500);
    expect(long.target).toBeCloseTo(653.4);
    expect(long.speed).toBeCloseTo(288 * rate);
    expect(flick(100, 101_500).target).toBeCloseTo(388);
    expect(flick(100, 2000)).toStrictEqual({ speed: 2000, target: 288 });
    expect(flick(365.4, 2000).target).toBeCloseTo(365.4 + 2000 / rate);
  });
});

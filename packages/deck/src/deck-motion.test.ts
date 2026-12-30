import { spring } from "motion/react";
import { describe, expect, it } from "vitest";

import { CARD_EXIT_FAST_SPRING } from "./Deck/deck-constants";
import { cardExitVariants, getReleasePosition } from "./Deck/deck-motion";

describe("Deck release", () => {
  it.each(["left", "right"] as const)("continues a swipe to the %s", (direction) => {
    const sign = direction === "left" ? -1 : 1;

    const destination = (position: number, velocity = 0) => {
      const exit = cardExitVariants.exit({
        direction,
        release: {
          elapsed: 0,
          position: position * sign,
          velocity: velocity * sign,
          width: 300,
        },
      });

      if (!("x" in exit) || !Array.isArray(exit.x)) {
        throw new Error("A swipe must have an exit destination");
      }

      expect(exit.x[0]).toBe(position * sign);

      return exit.x[1];
    };

    expect(destination(140)).toBe(sign * 360);
    expect(destination(360)).toBe(sign * 360);
    expect(destination(437)).toBe(sign * 437);
    expect(destination(437, -100)).toBe(sign * 437);
    expect(destination(437, 800) * sign).toBeGreaterThan(437);
  });

  it.each([8, 16, 25])("paints the same spring the exit continues after %i ms", (elapsed) => {
    const release = { elapsed, position: -132, velocity: -1200, width: 300 };
    const exit = cardExitVariants.exit({ direction: "left", release });

    if (!("x" in exit) || !Array.isArray(exit.x)) {
      throw new Error("A swipe must have an exit destination");
    }

    const { damping, delay, stiffness, velocity } = exit.transition.x;
    const path = spring({ damping, keyframes: exit.x, stiffness, velocity });
    const first = getReleasePosition("left", release);

    expect(first).toBeLessThan(release.position);
    expect(first).toBeCloseTo(path.next(elapsed).value);
    expect(delay).toBe(-elapsed / 1000);
    expect(path.next(16 - delay * 1000).value).toBeLessThan(first);
  });

  it("leaves a stationary card beyond its destination in place", () => {
    const release = { elapsed: 16, position: 437, velocity: 0, width: 300 };

    expect(getReleasePosition("right", release)).toBe(437);
  });

  it.each(["left", "right"] as const)("bounds a fast flick to the %s", (direction) => {
    const sign = direction === "left" ? -1 : 1;

    const flick = (position: number, velocity: number) => {
      const exit = cardExitVariants.exit({
        direction,
        release: {
          elapsed: 0,
          position: sign * position,
          velocity: sign * velocity,
          width: 240,
        },
      });

      if (!("x" in exit) || !Array.isArray(exit.x)) {
        throw new Error("A flick must have an exit destination");
      }

      return {
        speed: sign * exit.transition.x.velocity,
        target: sign * exit.x[1],
      };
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

import { spring } from "motion/react";
import { describe, expect, it } from "vitest";

import { createCurve, SPRING_REST } from "./spring-curve";
import { springs } from "./springs";

const { stiff } = springs;

/** First ms at which `predicate` holds. */
const firstAt = (predicate: (t: number) => boolean, limit = 3000): number => {
  for (let t = 0; t <= limit; t += 1) {
    if (predicate(t)) {
      return t;
    }
  }

  return Number.POSITIVE_INFINITY;
};

describe(createCurve, () => {
  it("follows Motion's own spring", () => {
    const curve = createCurve({
      firm: false,
      from: 776,
      spring: stiff,
      to: 0,
      velocity: 0,
    });

    const motion = spring({
      ...stiff,
      keyframes: [776, 0],
      velocity: 0,
      ...SPRING_REST,
    });

    for (const t of [0, 16, 50, 120, 250, 400]) {
      expect(curve.value(t)).toBeCloseTo(motion.next(t).value, 6);
    }

    expect(curve.value(curve.duration)).toBe(0);
  });

  it("lands a programmatic move firmly instead of creeping to rest", () => {
    const plain = createCurve({
      firm: false,
      from: 776,
      spring: stiff,
      to: 0,
      velocity: 0,
    });

    const firm = createCurve({
      firm: true,
      from: 776,
      spring: stiff,
      to: 0,
      velocity: 0,
    });

    // The stiff spring creeps: within 2px only after 400ms, at rest after 480ms.
    expect(firstAt((t) => plain.value(t) <= 2)).toBeGreaterThan(400);
    expect(plain.duration).toBeGreaterThan(470);
    // Firm, it is at rest inside the 320–360ms window.
    expect(firm.duration).toBeGreaterThanOrEqual(320);
    expect(firm.duration).toBeLessThanOrEqual(360);
    expect(firm.value(firm.duration)).toBe(0);
  });

  it("finishes firmly without a jump, moving as the spring until 90% of the way", () => {
    const plain = createCurve({
      firm: false,
      from: 776,
      spring: stiff,
      to: 0,
      velocity: 0,
    });

    const firm = createCurve({
      firm: true,
      from: 776,
      spring: stiff,
      to: 0,
      velocity: 0,
    });

    // It moves exactly as the spring until 90% of the way…
    const ninety = firstAt((t) => plain.value(t) <= 776 * 0.1);

    for (let t = 0; t <= ninety; t += 10) {
      expect(firm.value(t)).toBeCloseTo(plain.value(t), 6);
    }

    // …and arrives with no jump: never faster than the spring's peak, stopping smoothly.
    let peak = 0;

    for (let t = 0; t <= plain.duration; t += 1) {
      peak = Math.max(peak, Math.abs(plain.velocity(t)));
    }

    for (let t = ninety; t < firm.duration; t += 1) {
      expect(Math.abs(firm.value(t + 1) - firm.value(t))).toBeLessThan(peak / 1000);
    }

    expect(Math.abs(firm.velocity(firm.duration - 1))).toBeLessThan(20);
  });

  it("ends an exit as it passes out of sight", () => {
    const exit = createCurve({
      firm: false,
      from: 0,
      spring: stiff,
      stopAt: 717,
      to: 765,
      velocity: 0,
    });

    expect(exit.end).toBeGreaterThanOrEqual(717);
    expect(exit.end).toBeLessThan(765);
    expect(exit.value(exit.duration - 1)).toBeLessThan(717);
    expect(exit.duration).toBeLessThan(260);
  });

  it("ends an exit at once when the Panel is already out of sight", () => {
    const exit = createCurve({
      firm: false,
      // Dragged past where the exit aims, so the spring heads back towards hidden.
      from: 790,
      spring: stiff,
      stopAt: 717,
      to: 765,
      velocity: 0,
    });

    expect([exit.duration, exit.end]).toStrictEqual([0, 790]);
  });

  it("starts at the velocity it is given", () => {
    const curve = createCurve({
      firm: false,
      from: 300,
      spring: stiff,
      to: 765,
      velocity: -2000,
    });

    expect(curve.velocity(0)).toBeCloseTo(-2000, -2);
    // Still moving the way it was thrown for a moment before the spring turns it round.
    expect(curve.value(4)).toBeLessThan(300);
  });
});

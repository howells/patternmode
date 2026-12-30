import { spring } from "motion/react";

import type { SpringConfig } from "./types";

/** Motion's own rest thresholds for a Panel's travel: px and px/s. */
export const SPRING_REST = { restDelta: 0.5, restSpeed: 10 } as const;

/** Longest a curve may run. A spring that hasn't rested by then is cut off. */
const MAX_DURATION_MS = 3000;

/**
 * A firm finish starts easing out the spring's tail once the spring has
 * covered this much of the distance, and lands on the target where the
 * spring would be within `FIRM_END` of it.
 */
const FIRM_START = 0.9;
const FIRM_END = 0.99;

export interface CurveSpec {
  from: number;
  /**
   * Programmatic open, close and Snap changes finish firmly: the spring's slow
   * crawl through its last pixel is folded into a short ease, so the Panel
   * lands instead of creeping. A curve that carries velocity (a drag release,
   * an interruption) is the plain spring.
   */
  firm: boolean;
  spring: SpringConfig;
  /** End the curve the moment it passes this value (an exit, once out of sight). */
  stopAt?: number;
  to: number;
  /** px/s at the start */
  velocity: number;
}

/** A travel curve sampled in ms from its start. */
export interface Curve {
  /** ms until the curve stops changing */
  duration: number;
  /** The value where the curve ends */
  end: number;
  value: (t: number) => number;
  /** px/s */
  velocity: (t: number) => number;
}

const smoothstep = (x: number): number => {
  const c = Math.min(1, Math.max(0, x));

  return c * c * (3 - 2 * c);
};

/** Coarse step for scanning a curve, refined to 1ms. */
const SCAN_MS = 8;

/** The first ms from which `within` holds for the rest of the curve. */
const settleTime = (
  value: (t: number) => number,
  duration: number,
  within: (v: number) => boolean,
) => {
  let t = duration;

  while (t > 0 && within(value(Math.max(0, t - SCAN_MS)))) {
    t -= SCAN_MS;
  }

  t = Math.max(0, t);

  while (t > 0 && within(value(t - 1))) {
    t -= 1;
  }

  return t;
};

interface Path {
  duration: number;
  value: (t: number) => number;
}

/** Motion's spring from `from` to `to`, at rest at `to` once Motion would stop it. */
const springPath = ({ from, spring: config, to, velocity }: CurveSpec): Path => {
  const generator = spring({
    damping: config.damping,
    keyframes: [from, to],
    mass: config.mass,
    stiffness: config.stiffness,
    velocity,
    ...SPRING_REST,
  });

  let duration = 0;

  while (duration < MAX_DURATION_MS && !generator.next(duration).done) {
    duration += SCAN_MS;
  }

  while (duration > 0 && generator.next(duration - 1).done) {
    duration -= 1;
  }

  return {
    duration,
    value: (t) => (t >= duration ? to : generator.next(t).value),
  };
};

/**
 * Close the spring's remaining gap with an ease that starts and ends at zero
 * speed: identical to the spring until it has covered `FIRM_START` of the
 * distance, and at rest where the spring would be within `FIRM_END`.
 */
const firmPath = (path: Path, from: number, to: number): Path => {
  const distance = Math.abs(to - from);

  const within = (share: number) => (v: number) => Math.abs(to - v) <= distance * (1 - share);

  const blendStart = settleTime(path.value, path.duration, within(FIRM_START));
  const blendEnd = settleTime(path.value, path.duration, within(FIRM_END));

  if (distance === 0 || blendEnd <= blendStart) {
    return path;
  }

  return {
    duration: blendEnd,
    value: (t) => {
      if (t >= blendEnd) {
        return to;
      }

      const weight = smoothstep((t - blendStart) / (blendEnd - blendStart));

      return to + (path.value(t) - to) * (1 - weight);
    },
  };
};

/**
 * Where the path first passes `stopAt` on its way to `to`, if it does. Already
 * past it (a Panel dragged beyond hidden), that is at once.
 */
const cutAt = (path: Path, from: number, to: number, stopAt: number): number => {
  const direction = Math.sign(to - stopAt) || Math.sign(to - from) || 1;
  const passed = (t: number) => (path.value(t) - stopAt) * direction >= 0;
  let t = 0;

  while (t < path.duration && !passed(t)) {
    t += SCAN_MS;
  }

  t = Math.min(t, path.duration);

  while (t > 0 && passed(t - 1)) {
    t -= 1;
  }

  return passed(t) ? t : path.duration;
};

/**
 * The travel a spring draws from `from` to `to`, using Motion's own spring
 * physics, so a natively played curve and a Motion value animated with the
 * same spring move identically.
 */
export const createCurve = (spec: CurveSpec): Curve => {
  const { firm, from, stopAt, to } = spec;
  const plain = springPath(spec);
  const path = firm ? firmPath(plain, from, to) : plain;

  const duration = stopAt === undefined ? path.duration : cutAt(path, from, to, stopAt);

  const end = path.value(duration);

  return {
    duration,
    end,
    value: (t) => (t >= duration ? end : path.value(Math.max(0, t))),
    velocity: (t) => {
      if (t <= 0) {
        return spec.velocity;
      }

      if (t >= duration) {
        return 0;
      }

      const before = Math.max(0, t - 0.5);
      const after = Math.min(duration, t + 0.5);

      return ((path.value(after) - path.value(before)) / (after - before)) * 1000;
    },
  };
};

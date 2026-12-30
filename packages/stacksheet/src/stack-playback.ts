import { animate } from "motion/react";
import type { AnimationPlaybackControls } from "motion/react";

import { createCurve } from "./spring-curve";
import type { Curve } from "./spring-curve";
import type { PanelFrame, StackLayout, StackMotionEntry } from "./stack-motion";
import type { SpringConfig } from "./types";

/** A spring for one Panel's travel. */
export interface Glide {
  /** A programmatic move: finish firmly instead of creeping through the spring's tail. */
  firm: boolean;
  /** The glide reached its end. Not called for a glide that was replaced or held. */
  onComplete: () => void;
  spring: SpringConfig;
  /** End the glide as the travel passes this value (an exit, once out of sight). */
  stopAt?: number;
  to: number;
  /** px/s at the start. Omitted, the Panel carries the velocity it is moving at. */
  velocity?: number;
}

/** What playback needs from the Sheet Stack. */
export interface StackView {
  backdropElement: () => HTMLElement | null;
  /** Bottom first */
  entries: () => readonly StackMotionEntry[];
  layout: (presences: number[]) => StackLayout;
  /**
   * Reduced motion: Panels fade on Motion values, which native samples can't
   * follow, so glides play on the frame loop instead.
   */
  stepped: () => boolean;
  /** Bring depths and backdrop in line with the travel values. */
  update: () => void;
}

interface Active {
  completed: boolean;
  curve: Curve;
  glide: Glide;
  /** Curve time (ms) the current run started from */
  offset: number;
  /** Curve time the frame loop has reached */
  time: number;
}

/**
 * One playing of every active glide. Native: Web Animations on the Panels
 * and the backdrop, started together, so they share one timeline. Frame
 * loop: Motion animations writing the travel values, for while a Panel is
 * held by a drag (or where Web Animations are missing).
 */
type Run =
  | { kind: "native"; tracks: Track[] }
  | { controls: AnimationPlaybackControls[]; kind: "frameloop" };

/** One element's native animation in a run. */
interface Track {
  animation: Animation;
  /** ms of keyframes, from the run's start */
  duration: number;
  element: HTMLElement;
}

/**
 * Keyframe spacing. The compositor interpolates linearly between samples;
 * at this spacing a Panel strays from the spring by under 2px, where it
 * accelerates hardest, and far less elsewhere.
 */
const SAMPLE_MS = 8;

/**
 * A native animation starts on the first frame the compositor draws it, but
 * the frame before already shows where it starts (the travel values' inline
 * style). Starting one frame in keeps that frame from showing twice, which
 * would hold an entering Panel still for a frame and stall a moving one.
 */
const LEAD_MS = 1000 / 60;

const round = (value: number): number => Math.round(value * 1000) / 1000;

/**
 * Native playback needs `animate` and, to hand a moving Panel back to the
 * Motion values without a flash, `commitStyles`.
 */
const canAnimate = (element: HTMLElement | null): element is HTMLElement =>
  element !== null &&
  typeof element.animate === "function" &&
  typeof Animation === "function" &&
  "commitStyles" in Animation.prototype;

/**
 * How far into the run the compositor is drawing, in ms since the run's
 * animations started; null while they haven't. `currentTime` is the main
 * thread's last frame, which a long task leaves behind the screen.
 */
const elapsedOf = (animation: Animation): number | null => {
  if (animation.pending || animation.startTime === null) {
    return null;
  }

  return Math.max(
    Number(animation.currentTime ?? 0),
    performance.now() - Number(animation.startTime),
  );
};

/**
 * Freeze a track at `elapsed` into inline style, so cancelling it never
 * flashes. An element that isn't rendered (`display: none` above it) can't
 * commit and has nothing on screen to flash, so it only cancels.
 */
const commitAndCancel = ({ animation, element }: Track, elapsed: number) => {
  try {
    if (element.isConnected) {
      animation.currentTime = elapsed;
      animation.commitStyles();
    }
  } catch (error) {
    if (!(error instanceof DOMException && error.name === "InvalidStateError")) {
      throw error;
    }
  } finally {
    animation.cancel();
  }
};

const sameFrame = (a: Keyframe | undefined, b: Keyframe | undefined) =>
  a?.transform === b?.transform && a?.opacity === b?.opacity;

/**
 * Keyframes for one element, trimmed after its last change. Returns null for
 * an element that doesn't change.
 */
const toKeyframes = (times: number[], frames: Keyframe[]) => {
  let last = 0;

  for (let index = 1; index < frames.length; index += 1) {
    if (!sameFrame(frames[index], frames[last])) {
      last = index;
    }
  }

  const duration = times[last] ?? 0;

  if (last === 0 || duration <= 0) {
    return null;
  }

  const keyframes = frames.slice(0, last + 1).map((frame, index) => ({
    ...frame,
    offset: (times[index] ?? 0) / duration,
  }));

  return { duration, keyframes };
};

const panelKeyframes = (frames: PanelFrame[]): Keyframe[] => {
  const fades = frames.some((frame) => frame.opacity !== frames[0]?.opacity);

  return frames.map((frame) =>
    fades
      ? { opacity: round(frame.opacity), transform: frame.transform }
      : { transform: frame.transform },
  );
};

const complete = (glide: Active) => {
  if (!glide.completed) {
    glide.completed = true;
    glide.glide.onComplete();
  }
};

interface Samples {
  backdrop: Keyframe[];
  /** One list of frames per entry, in the entries' order */
  panels: PanelFrame[][];
  /** ms from the run's start */
  times: number[];
}

/** Sample every Panel and the backdrop on one clock, until the longest glide ends. */
const sampleStack = (
  active: ReadonlyMap<StackMotionEntry, Active>,
  entries: readonly StackMotionEntry[],
  view: StackView,
): Samples => {
  // Every glide's end is a sample, so a track that stops there stops exactly on it.
  const ends = [...active.values()].map((glide) => glide.curve.duration - glide.offset);

  const length = Math.max(0, ...ends);
  const grid: number[] = [];

  for (let time = 0; time < length; time += SAMPLE_MS) {
    grid.push(time);
  }

  const times = [...new Set([...grid, ...ends, length])]
    .filter((time) => time >= 0)
    .toSorted((a, b) => a - b);

  const panels: PanelFrame[][] = entries.map(() => []);
  const backdrop: Keyframe[] = [];

  for (const time of times) {
    const travels = entries.map((entry) => {
      const glide = active.get(entry);

      return glide === undefined ? entry.travel.get() : glide.curve.value(glide.offset + time);
    });

    const layout = view.layout(
      entries.map((entry, index) => entry.presenceAt(travels[index] ?? 0)),
    );

    for (const [index, entry] of entries.entries()) {
      panels[index]?.push(entry.frameAt(travels[index] ?? 0, layout.depths[index] ?? 0));
    }

    backdrop.push({ opacity: round(layout.backdrop) });
  }

  return { backdrop, panels, times };
};

/**
 * Start one element's native animation in a run. Tracks stay sorted longest
 * last, so `stopRun` reads the run's clock from the one still playing.
 */
const addTrack = (
  tracks: Track[],
  element: HTMLElement,
  { duration, keyframes }: { duration: number; keyframes: Keyframe[] },
): Animation => {
  const animation = element.animate(keyframes, {
    delay: -LEAD_MS,
    duration,
    easing: "linear",
    fill: "forwards",
  });

  const longer = tracks.findIndex((track) => track.duration > duration);
  tracks.splice(longer === -1 ? tracks.length : longer, 0, {
    animation,
    duration,
    element,
  });

  return animation;
};

/**
 * An exit reached the point where its Panel is out of sight, while the rest
 * of the run plays on. The Panel goes back to its Motion values there (its
 * track, if any, ends), so neither the track's last frame nor the run's end
 * holds it after that.
 */
const handBack = (tracks: Track[], active: Map<StackMotionEntry, Active>, glide: Active) => {
  const entry = [...active].find(([, candidate]) => candidate === glide)?.[0];

  if (entry === undefined) {
    return;
  }

  const index = tracks.findIndex((track) => track.element === entry.element());
  const [track] = index === -1 ? [] : tracks.splice(index, 1);

  if (track !== undefined) {
    commitAndCancel(track, track.duration);
  }

  entry.travel.jump(glide.curve.end);
  active.delete(entry);
};

/** A glide reached its end in a run that is still the current one. */
const finish = (tracks: Track[], active: Map<StackMotionEntry, Active>, glide: Active) => {
  if (glide.glide.stopAt !== undefined) {
    handBack(tracks, active, glide);
  }

  complete(glide);
};

/** Stop a native run where the compositor has drawn it, and move each glide's offset there. */
const stopNative = (tracks: Track[], glides: Iterable<Active>) => {
  // The longest track's clock: a finished one holds at its own end.
  const clock = tracks.at(-1);
  const elapsed = clock === undefined ? null : elapsedOf(clock.animation);

  // Not started yet: the screen still shows where the run starts.
  if (elapsed === null) {
    for (const track of tracks) {
      track.animation.cancel();
    }

    return;
  }

  for (const glide of glides) {
    glide.offset = Math.min(glide.curve.duration, glide.offset + elapsed + LEAD_MS);
  }

  for (const track of tracks) {
    commitAndCancel(track, elapsed);
  }
};

/** Play each glide on Motion's frame loop, writing its travel value every frame. */
const startFrameloop = (
  active: ReadonlyMap<StackMotionEntry, Active>,
  done: (glide: Active) => void,
): AnimationPlaybackControls[] =>
  [...active].map(([entry, glide]) => {
    glide.time = glide.offset;

    return animate(glide.offset, glide.curve.duration, {
      duration: Math.max(0, glide.curve.duration - glide.offset) / 1000,
      ease: "linear",
      onComplete: () => {
        glide.time = glide.curve.duration;
        done(glide);
      },
      onUpdate: (time) => {
        glide.time = time;
        entry.travel.set(glide.curve.value(time));
      },
    });
  });

/**
 * Start a native run: every Panel that moves and the backdrop, sampled on one
 * clock. `track` is told of each animation started (with the glide it plays,
 * for a Panel) and returns what to do when that animation finishes.
 */
const startNative = (
  tracks: Track[],
  stack: {
    active: ReadonlyMap<StackMotionEntry, Active>;
    entries: readonly StackMotionEntry[];
    view: StackView;
  },
  track: (glide: Active | undefined) => () => void,
) => {
  const { active, entries, view } = stack;
  const samples = sampleStack(active, entries, view);

  const play = (element: HTMLElement, frames: Keyframe[], glide?: Active) => {
    // An exit ends once the Panel is out of sight, however the Panels around
    // it are still moving: its track stops there and it can be removed.
    const until =
      glide?.glide.stopAt === undefined ? Infinity : glide.curve.duration - glide.offset;

    const count = samples.times.filter((time) => time <= until).length;

    const keyframes = toKeyframes(samples.times.slice(0, count), frames.slice(0, count));

    if (keyframes !== null) {
      addTrack(tracks, element, keyframes).addEventListener("finish", track(glide));
    } else if (glide !== undefined) {
      // A glide with nothing left to draw is already at its end.
      queueMicrotask(track(glide));
    }
  };

  for (const [index, entry] of entries.entries()) {
    const element = entry.element();
    const glide = active.get(entry);

    // Out of sight and not moving (it has left): its travel value keeps it there.
    const gone = glide === undefined && entry.presenceAt(entry.travel.get()) === 0;

    if (canAnimate(element) && !gone) {
      play(element, panelKeyframes(samples.panels[index] ?? []), glide);
    }
  }

  const backdrop = view.backdropElement();

  if (canAnimate(backdrop)) {
    play(backdrop, samples.backdrop);
  }
};

/**
 * Stop a run where it is on screen and write that into the travel values.
 * Glides that already reached their end leave.
 */
const stopAt = (current: Run, active: Map<StackMotionEntry, Active>) => {
  if (current.kind === "native") {
    stopNative(current.tracks, active.values());
  } else {
    for (const controls of current.controls) {
      controls.stop();
    }

    for (const glide of active.values()) {
      glide.offset = glide.time;
    }
  }

  for (const [entry, glide] of active) {
    entry.travel.jump(glide.curve.value(glide.offset));

    if (glide.completed) {
      active.delete(entry);
    }
  }
};

/** Every glide reached its end: settle the travel values on their targets. Returns the glides. */
const endAll = (current: Run, active: Map<StackMotionEntry, Active>): Active[] => {
  if (current.kind === "native") {
    for (const track of current.tracks) {
      // At or past its end, `fill: "forwards"` holds the last keyframe.
      commitAndCancel(track, track.duration);
    }
  }

  const ended = [...active.values()];

  for (const [entry, glide] of active) {
    entry.travel.jump(glide.curve.end);
  }

  active.clear();

  return ended;
};

/**
 * A glide from where the Panel's travel is now. Without a velocity it carries
 * the one the Panel's previous glide had reached, and finishes firmly only
 * from rest.
 */
const begin = (entry: StackMotionEntry, glide: Glide, previous: Active | undefined): Active => {
  const velocity =
    glide.velocity ?? (previous === undefined ? 0 : previous.curve.velocity(previous.offset));

  return {
    completed: false,
    curve: createCurve({
      firm: glide.firm && velocity === 0,
      from: entry.travel.get(),
      spring: glide.spring,
      stopAt: glide.stopAt,
      to: glide.to,
      velocity,
    }),
    glide,
    offset: 0,
    time: 0,
  };
};

/**
 * Plays the Sheet Stack's glides. Uninterrupted glides run as native
 * animations: the Panel's transform, the transforms and opacity of the
 * Panels beneath and the backdrop's opacity, all sampled from the same
 * springs, so the compositor keeps them moving and in step while the main
 * thread is busy. The travel values stay where the run started until
 * something needs them: an interruption or a drag reads the run's position
 * and velocity, writes them back, and carries on from there.
 */
export const createStackPlayback = (view: StackView) => {
  const active = new Map<StackMotionEntry, Active>();
  const held = new Set<StackMotionEntry>();
  let run: Run | null = null;

  /** Stop the run and write what is on screen into the travel values. */
  const stopRun = () => {
    const current = run;

    if (current === null) {
      return;
    }

    run = null;
    stopAt(current, active);
    view.update();
  };

  /** Every glide reached its end: settle the travel values on their targets. */
  const finishRun = (current: Run) => {
    if (run !== current) {
      return;
    }

    run = null;
    const ended = endAll(current, active);
    view.update();

    for (const glide of ended) {
      complete(glide);
    }
  };

  const playNative = (entries: readonly StackMotionEntry[]): Run => {
    const current: Run = { kind: "native", tracks: [] };
    let playing = 0;
    startNative(current.tracks, { active, entries, view }, (glide) => {
      playing += 1;

      return () => {
        if (run !== current) {
          return;
        }

        if (glide !== undefined) {
          finish(current.tracks, active, glide);
        }

        playing -= 1;

        if (playing === 0) {
          finishRun(current);
        }
      };
    });

    if (playing === 0) {
      // Nothing on screen changes: the glides are already where they end.
      queueMicrotask(() => {
        finishRun(current);
      });
    }

    return current;
  };

  const playFrameloop = (): Run => {
    let playing = active.size;

    const current: Run = {
      controls: startFrameloop(active, (glide) => {
        if (run !== current) {
          return;
        }

        finish([], active, glide);
        playing -= 1;

        if (playing === 0) {
          finishRun(current);
        }
      }),
      kind: "frameloop",
    };

    return current;
  };

  const start = () => {
    if (active.size === 0) {
      return;
    }

    const entries = view.entries();

    const native =
      !view.stepped() &&
      held.size === 0 &&
      entries.every((entry) => canAnimate(entry.element())) &&
      (view.backdropElement() === null || canAnimate(view.backdropElement()));

    run = native ? playNative(entries) : playFrameloop();
  };

  return {
    /** The Panel is leaving the stack: drop its glide without completing it. */
    forget: (entry: StackMotionEntry) => {
      held.delete(entry);

      if (run === null) {
        active.delete(entry);

        return;
      }

      // The run was sampled with this Panel in the stack: play the rest without it.
      stopRun();
      active.delete(entry);
      start();
    },
    glide: (entry: StackMotionEntry, glide: Glide) => {
      held.delete(entry);
      stopRun();
      active.set(entry, begin(entry, glide, active.get(entry)));
      start();
    },
    hold: (entry: StackMotionEntry) => {
      stopRun();
      active.delete(entry);
      held.add(entry);
      start();
    },
    isGliding: (entry: StackMotionEntry): boolean => {
      const glide = active.get(entry);

      return glide !== undefined && !glide.completed;
    },
    /** What a run sampled changed (a Panel's side, rest or size): play the rest from fresh samples. */
    refresh: () => {
      if (run !== null) {
        stopRun();
        start();
      }
    },
    release: (entry: StackMotionEntry) => {
      if (!held.delete(entry)) {
        return;
      }

      stopRun();
      start();
    },
  };
};

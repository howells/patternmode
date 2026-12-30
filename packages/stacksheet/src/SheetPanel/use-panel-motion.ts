import { easings } from "@howells/motion";
import { animate, useMotionValue, useTransform } from "motion/react";
import type { MotionValue, ValueAnimationTransition } from "motion/react";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import { getDismissAxis, getPanelDimension } from "../Drag/drag-geometry";
import type { DragAxis, DragOutcome, DragTarget } from "../Drag/drag-types";
import { clampUnit } from "../stack-motion";
import type { PanelFrame, StackMotion, StackMotionEntry } from "../stack-motion";
import { getStackTransform } from "../stacking";
import type { Side, SpringConfig, StackingConfig } from "../types";

/** Reduced motion: a short crossfade replaces travel and scale. */
export const REDUCED_FADE_IN: ValueAnimationTransition<number> = {
  duration: 0.2,
  ease: easings.snappy,
};

export const REDUCED_FADE_OUT: ValueAnimationTransition<number> = {
  duration: 0.15,
  ease: easings.snappy,
};

/**
 * An exiting Panel springs toward a point this far past fully hidden and is
 * removed the moment it is out of sight, so a leaving Sheet never crawls
 * through the spring's slow tail at the screen edge.
 */
const EXIT_OVERSHOOT_PX = 48;

/**
 * Before the first measurement: far enough to be off screen for any panel
 * size. Panels only ever render on the client, inside the portal.
 */
const guessHiddenTravel = (axis: DragAxis): number =>
  axis === "x" ? window.innerWidth : window.innerHeight;

/** `--ease-sheet`: the iOS sheet curve, for a fitted Sheet changing height. */
const EASE_SHEET = "cubic-bezier(0.32, 0.72, 0, 1)";
const HEIGHT_CHANGE_MS = 300;

/** The vertical offset an in-flight height change is drawing right now. */
const readTranslateY = (panel: HTMLElement): number => {
  const [, y] = getComputedStyle(panel).translate.split(" ");
  // `translate` computes to px ("0px 12.5px"); Number() rejects the unit.
  const value = y === undefined ? 0 : Number(y.replace("px", ""));

  return Number.isFinite(value) ? value : 0;
};

/**
 * A fitted bottom Sheet changed height (a row was added, the keyboard
 * padded it). It is anchored at the bottom, so its top edge has already
 * jumped by `delta`. Offset it back with the independent `translate`
 * property and ease that to zero: only the top edge travels, composited, and
 * a second change mid-flight continues from the offset on screen.
 *
 * Runs from a ResizeObserver callback, after layout and before paint, so the
 * jump never reaches the screen. WAAPI applies a new animation's first frame
 * immediately; a Motion value would only render on the next frame.
 */
const animateHeightChange = (
  panel: HTMLElement,
  delta: number,
  runtime: RefObject<{ heightChange: Animation | null }>,
) => {
  if (!("animate" in panel)) {
    return;
  }

  let from = delta;
  const running = runtime.current.heightChange;

  if (running !== null) {
    from += readTranslateY(panel);
    running.cancel();
  }

  const animation = panel.animate([{ translate: `0 ${from}px` }, { translate: "0 0" }], {
    duration: HEIGHT_CHANGE_MS,
    easing: EASE_SHEET,
  });

  runtime.current.heightChange = animation;
  animation.addEventListener("finish", () => {
    if (runtime.current.heightChange === animation) {
      runtime.current.heightChange = null;
    }
  });
};

/** Fold an in-flight height change into the travel, so a drag starts from what is on screen. */
const takeHeightChange = (
  panel: HTMLElement | null,
  runtime: RefObject<{ heightChange: Animation | null }>,
): number => {
  const animation = runtime.current.heightChange;

  if (panel === null || animation === null) {
    return 0;
  }

  const offset = readTranslateY(panel);
  animation.cancel();
  runtime.current.heightChange = null;

  return offset;
};

export interface PanelMotionOptions {
  /** Whether a drag can start on this panel right now */
  dragEnabled: boolean;
  /** A bottom Sheet sized to its content: animate its height changes. */
  fitted: boolean;
  isPresent: boolean;
  /** The drag dismissed the Sheet: pop or close the stack. */
  onDismiss: () => void;
  /** The entrance finished while the panel is present. */
  onEntered: () => void;
  /** The drag settled on a Snap Point. */
  onSnap: (index: number) => void;
  panelRef: RefObject<HTMLDivElement | null>;
  reduced: boolean;
  /** Resting travel: px from fully open toward dismissal (the active Snap Point's offset, or 0) */
  rest: number;
  safeToRemove: (() => void) | null | undefined;
  side: Side;
  /** Resting travel for a given Snap Point index */
  snapTravel: (index: number) => number;
  spring: SpringConfig;
  stack: StackMotion;
  stacking: StackingConfig;
}

export interface PanelMotion {
  dragTarget: DragTarget;
  style: {
    opacity: MotionValue<number>;
    transform: MotionValue<string>;
  };
}

/** The panel's mutable motion bookkeeping. One ref, read only from effects and callbacks. */
interface MotionRuntime {
  dragging: boolean;
  entered: boolean;
  /** This Panel as the Sheet Stack sees it, from its first layout effect on */
  entry: StackMotionEntry | null;
  exiting: boolean;
  /** Target of the fade animation (0 or 1), so an interrupted fade-out reverses cleanly */
  fadeTarget: number | null;
  /** A fitted Sheet's height change in flight */
  heightChange: Animation | null;
  latest: PanelMotionOptions;
  /** `onEntered` has fired */
  opened: boolean;
  /** Velocity (px/s) a Swipe hands to the exit */
  releaseVelocity: number;
  /** Lets the Panel go once its exit ends; set while it is leaving */
  remove: (() => void) | null;
  /** The frame that returns a Swipe nothing removed to rest */
  settleFrame: number | null;
  /** Distance (px) from rest to fully hidden: the panel's size on the dismiss axis */
  size: number;
  /** Target of the travel spring that is running, if any */
  target: number | null;
}

interface MotionState {
  depth: MotionValue<number>;
  fade: MotionValue<number>;
  runtime: RefObject<MotionRuntime>;
  travel: MotionValue<number>;
}

const entryOf = ({ runtime }: MotionState): StackMotionEntry => {
  const { entry } = runtime.current;

  if (entry === null) {
    throw new Error("Stacksheet: a Panel moved before it joined its Sheet Stack.");
  }

  return entry;
};

/** The first time the Sheet comes to rest after opening, however it got there. */
const markOpened = ({ runtime }: MotionState) => {
  const { current } = runtime;

  if (!current.opened && current.latest.isPresent) {
    current.opened = true;
    current.latest.onEntered();
  }
};

/**
 * Native playback samples each Panel's side, rest and size when a run starts.
 * After one changes mid-run, the rest of the run plays from fresh samples.
 */
const resample = ({ runtime }: MotionState) => {
  runtime.current.latest.stack.refresh();
};

/**
 * Spring the travel to `to`. Without a velocity the move is programmatic
 * (an entrance, a new Snap Point): it carries any velocity the Panel already
 * has and, from rest, finishes firmly instead of creeping to a stop.
 */
const springTravel = (state: MotionState, to: number, velocity?: number) => {
  const { runtime } = state;
  const entry = entryOf(state);
  const { stack } = runtime.current.latest;

  if (runtime.current.target === to && stack.isGliding(entry) && velocity === undefined) {
    // Already heading there (a Snap Point that became the rest, a new side).
    resample(state);

    return;
  }

  runtime.current.target = to;
  stack.glide(entry, {
    firm: velocity === undefined,
    onComplete: () => {
      if (runtime.current.target === to) {
        runtime.current.target = null;
        markOpened(state);
      }
    },
    spring: runtime.current.latest.spring,
    to,
    velocity,
  });
};

/** Reduced motion's way in. */
const fadeIn = async (state: MotionState) => {
  await animate(state.fade, 1, REDUCED_FADE_IN).finished;
  markOpened(state);
};

/** Bring a present panel to rest: back from a drag, an interrupted exit, or a new Snap Point. */
const settle = (state: MotionState, to: number, velocity?: number) => {
  const { fade, runtime, travel } = state;
  runtime.current.exiting = false;
  runtime.current.remove = null;

  // Any fade out, even one that hasn't drawn a frame yet.
  if (runtime.current.fadeTarget === 0 || (fade.get() < 1 && runtime.current.fadeTarget !== 1)) {
    runtime.current.fadeTarget = 1;
    // Also an entrance's fade that stopped off screen, so it still reports opening.
    void fadeIn(state);
  }

  if (
    runtime.current.latest.reduced &&
    velocity === undefined &&
    !runtime.current.latest.stack.isGliding(entryOf(state))
  ) {
    // Reduced motion: a programmatic change of position doesn't travel.
    runtime.current.target = null;
    runtime.current.latest.stack.release(entryOf(state));
    travel.jump(to);

    return;
  }

  springTravel(state, to, velocity);
};

const enter = async (state: MotionState): Promise<void> => {
  const { fade, runtime, travel } = state;
  const { reduced, rest } = runtime.current.latest;
  runtime.current.exiting = false;
  runtime.current.fadeTarget = 1;

  if (reduced) {
    travel.jump(rest);
    await fadeIn(state);

    return;
  }

  fade.jump(1);
  travel.jump(runtime.current.size);
  springTravel(state, rest);
};

/** Spring out to just past fully hidden, ending the moment the Panel is out of sight. */
const glideOut = (state: MotionState, velocity?: number) => {
  const { current } = state.runtime;
  const { remove } = current;

  if (remove === null) {
    throw new Error("Stacksheet: a Panel glided out before it started leaving.");
  }

  const hidden = current.size;
  const to = hidden + EXIT_OVERSHOOT_PX;
  current.target = to;
  current.latest.stack.glide(entryOf(state), {
    firm: false,
    onComplete: remove,
    spring: current.latest.spring,
    stopAt: hidden,
    to,
    velocity,
  });
};

/**
 * What a glide depends on changed (the Panel's size, rest or side). An exit
 * aims again at where the Panel is now hidden, keeping its position and
 * speed, and a finished one (still mounted while another Panel leaves) stays
 * out of sight; any other run plays on from fresh samples.
 */
const reaim = (state: MotionState) => {
  const { current } = state.runtime;

  // A reduced-motion exit fades where it is, even if the setting changes meanwhile.
  if (current.exiting && current.fadeTarget !== 0) {
    if (current.latest.stack.isGliding(entryOf(state))) {
      glideOut(state);
    } else {
      state.travel.jump(Math.max(state.travel.get(), current.size));
    }

    return;
  }

  resample(state);
};

/**
 * Leave the way it came. A Swipe hands its release velocity to the spring,
 * so a flick leaves at the speed it was thrown; a close that interrupts a
 * moving Panel carries on from its velocity; Done, Escape and the backdrop
 * leave from rest on the same spring the Sheet arrived on.
 */
const exit = async (state: MotionState) => {
  const { fade, runtime } = state;

  if (runtime.current.exiting) {
    // Already leaving, and its size, rest or side changed.
    reaim(state);

    return;
  }

  runtime.current.exiting = true;
  runtime.current.heightChange?.cancel();
  runtime.current.heightChange = null;
  const swipe = runtime.current.releaseVelocity;
  runtime.current.releaseVelocity = 0;
  runtime.current.dragging = false;

  const remove = () => {
    // Only this exit, still under way: not one a re-present or an off-screen
    // stop replaced (a stopped fade can still resolve after a long frame).
    if (runtime.current.remove !== remove || runtime.current.latest.isPresent) {
      return;
    }

    runtime.current.remove = null;
    runtime.current.latest.safeToRemove?.();
  };

  runtime.current.remove = remove;

  if (runtime.current.latest.reduced) {
    // Stop any rebound here. Keep the backdrop following the live fade even
    // if reduced motion switches off before this Panel leaves the stack.
    runtime.current.latest.stack.hold(entryOf(state));
    runtime.current.target = null;
    runtime.current.fadeTarget = 0;
    await animate(fade, 0, REDUCED_FADE_OUT).finished;
    remove();

    return;
  }

  glideOut(state, swipe === 0 ? undefined : swipe);
};

const createDragTarget = (state: MotionState): DragTarget => ({
  begin: () => {
    const { runtime, travel } = state;
    runtime.current.dragging = true;
    runtime.current.target = null;
    // Catch the Panel where it is on screen, mid-glide or not.
    runtime.current.latest.stack.hold(entryOf(state));

    const caught =
      travel.get() + takeHeightChange(runtime.current.latest.panelRef.current, runtime);

    travel.jump(caught);

    return caught;
  },
  end: (outcome: DragOutcome, velocity: number) => {
    const { runtime } = state;
    runtime.current.dragging = false;
    const { latest } = runtime.current;

    if (outcome.kind === "dismiss") {
      runtime.current.releaseVelocity = velocity;
      latest.onDismiss();
      // If nothing removed the Sheet, it goes back to rest.
      runtime.current.settleFrame = requestAnimationFrame(() => {
        const { current } = runtime;
        current.settleFrame = null;

        if (
          current.latest.isPresent &&
          !current.dragging &&
          !current.latest.stack.isGliding(entryOf(state))
        ) {
          current.releaseVelocity = 0;
          settle(state, current.latest.rest, velocity);
        }
      });

      return;
    }

    if (outcome.kind === "snap") {
      springTravel(state, latest.snapTravel(outcome.index), velocity);
      latest.onSnap(outcome.index);

      return;
    }

    springTravel(state, latest.rest, velocity);
  },
  move: (travel: number) => {
    state.travel.set(travel);
  },
  size: () => state.runtime.current.size,
});

const round = (value: number): number => Math.round(value * 1000) / 1000;

/**
 * Forget a move the Panel can't finish off screen, so it starts again if the
 * Panel comes back: the stack drops its glide, Motion stops a fade nothing on
 * screen watches, and the drag's gesture ends.
 */
const dropUnfinished = (current: MotionRuntime, fade: MotionValue<number>) => {
  // Motion would stop it a frame later; a reveal before then must not inherit it.
  fade.stop();

  if (current.settleFrame !== null) {
    cancelAnimationFrame(current.settleFrame);
    current.settleFrame = null;
    current.releaseVelocity = 0;
  }

  current.dragging = false;
  current.exiting = false;
  current.remove = null;
  current.fadeTarget = null;
  current.target = null;
};

/** The one place a Panel's transform is built, for the Motion values and native playback alike. */
const panelFrame = (
  travel: number,
  depth: number,
  fade: number,
  { side, stacking }: { side: Side; stacking: StackingConfig },
): PanelFrame => {
  const { axis, sign } = getDismissAxis(side);
  const stacked = getStackTransform(depth, stacking);
  const along = round(sign * (travel - stacked.offset));
  const translate = axis === "x" ? "translateX" : "translateY";

  return {
    opacity: fade * stacked.opacity,
    transform: `${translate}(${along}px) scale(${round(stacked.scale)})`,
  };
};

/** This Panel as the Sheet Stack sees it. */
const createStackEntry = ({ depth, fade, runtime, travel }: MotionState): StackMotionEntry => ({
  depth,
  element: () => runtime.current.latest.panelRef.current,
  frameAt: (at, atDepth) => panelFrame(at, atDepth, fade.get(), runtime.current.latest),
  presenceAt: (at) => {
    const { latest, size } = runtime.current;
    const span = Math.max(1, size - latest.rest);

    return fade.get() * (1 - clampUnit((at - latest.rest) / span));
  },
  travel,
});

/** Report presence to the Sheet Stack, which turns it into depth and backdrop. */
const useStackPresence = (state: MotionState, stack: StackMotion) => {
  const { depth, fade, runtime, travel } = state;
  useLayoutEffect(() => {
    const unregister = stack.register(entryOf({ depth, fade, runtime, travel }));

    const unsubscribeTravel = travel.on("change", stack.update);
    const unsubscribeFade = fade.on("change", stack.update);

    return () => {
      unsubscribeTravel();
      unsubscribeFade();
      unregister();
    };
  }, [stack, depth, fade, runtime, travel]);
};

/**
 * Everything that moves a Panel, on Motion values rather than React state:
 * its travel along the dismiss axis (entrance, drag, Snap, exit), its fade
 * (reduced motion only), and its depth in the Sheet Stack (scale and offset
 * beneath the Panels above it). A drag writes the travel directly from
 * pointer events, so it never re-renders React.
 */
export const usePanelMotion = (options: PanelMotionOptions): PanelMotion => {
  const { dragEnabled, isPresent, panelRef, reduced, rest, side, stack, stacking } = options;

  const { axis } = getDismissAxis(side);
  // Off screen until the first measurement, so the first frame never flashes the Sheet at rest.
  const travel = useMotionValue(reduced ? rest : guessHiddenTravel(axis));
  const fade = useMotionValue(reduced ? 0 : 1);
  const depth = useMotionValue(0);

  const runtime = useRef<MotionRuntime>({
    dragging: false,
    entered: false,
    entry: null,
    exiting: false,
    fadeTarget: null,
    heightChange: null,
    latest: options,
    opened: false,
    releaseVelocity: 0,
    remove: null,
    settleFrame: null,
    size: 0,
    target: null,
  });

  useLayoutEffect(() => {
    runtime.current.latest = options;

    const entry = runtime.current.entry ?? createStackEntry({ depth, fade, runtime, travel });

    runtime.current.entry = entry;
  });

  // Measure the distance to fully hidden and keep it current, animating a
  // fitted Sheet's height changes.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    const currentRuntime = runtime.current;

    const measure = (): boolean => {
      const measured = getPanelDimension(panel, axis);

      if (panel === null || measured <= 0) {
        return false;
      }

      const delta = measured - currentRuntime.size;
      const { dragging, entered, latest } = currentRuntime;
      const settled = entered && latest.isPresent && !dragging;

      if (latest.fitted && settled && !latest.reduced && delta !== 0) {
        animateHeightChange(panel, delta, runtime);
      }

      currentRuntime.size = measured;

      return delta !== 0;
    };

    measure();

    const onResize = () => {
      if (measure()) {
        reaim({ depth, fade, runtime, travel });
      }
    };

    const canObserve = panel !== null && "ResizeObserver" in globalThis;
    const observer = canObserve ? new ResizeObserver(onResize) : undefined;

    if (panel !== null) {
      // The border box, which is what `offsetWidth` and `offsetHeight` measure.
      observer?.observe(panel, { box: "border-box" });
    }

    return () => {
      observer?.disconnect();
      currentRuntime.heightChange?.cancel();
      currentRuntime.heightChange = null;
    };
  }, [panelRef, axis, depth, fade, travel]);
  // Leaving the screen with a move unfinished: unmounted, or hidden behind a
  // Suspense fallback, which keeps Motion's exit waiting while the Sheet Stack
  // drops the glide with the Panel. The move starts again if the Panel comes
  // back.
  useLayoutEffect(
    () => () => {
      dropUnfinished(runtime.current, fade);
    },
    [fade],
  );
  useStackPresence({ depth, fade, runtime, travel }, stack);

  // Enter, settle on a new rest, leave, or come back when re-presented mid-exit.
  useLayoutEffect(() => {
    const state = { depth, fade, runtime, travel };
    const { current } = runtime;

    if (current.size <= 0) {
      current.size = guessHiddenTravel(getDismissAxis(side).axis);
    }

    if (!isPresent) {
      void exit(state);
    } else if (current.entered) {
      if (!current.dragging) {
        settle(state, rest);
      }
    } else {
      current.entered = true;
      void enter(state);
    }
  }, [isPresent, rest, side, depth, fade, travel]);

  // Covered by a push mid-drag: let go of the gesture and rest.
  useEffect(() => {
    const { current } = runtime;

    if (!dragEnabled && current.dragging) {
      current.dragging = false;

      if (current.latest.isPresent) {
        settle({ depth, fade, runtime, travel }, current.latest.rest);
      }
    }
  }, [dragEnabled, depth, fade, travel]);

  const frame = { side, stacking };

  const transform = useTransform(
    () => panelFrame(travel.get(), depth.get(), fade.get(), frame).transform,
  );

  const opacity = useTransform(
    () => panelFrame(travel.get(), depth.get(), fade.get(), frame).opacity,
  );

  // Methods, not a snapshot: the motion runtime is only read when the drag calls them.
  const dragTarget: DragTarget = {
    begin: () => createDragTarget({ depth, fade, runtime, travel }).begin(),
    end: (outcome, velocity) => {
      createDragTarget({ depth, fade, runtime, travel }).end(outcome, velocity);
    },
    move: (value) => {
      travel.set(value);
    },
    size: () => runtime.current.size,
  };

  return {
    dragTarget,
    style: { opacity, transform },
  };
};

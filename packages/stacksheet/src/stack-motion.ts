import { motionValue } from "motion/react";
import type { MotionValue } from "motion/react";

import { createStackPlayback } from "./stack-playback";
import type { Glide } from "./stack-playback";

/** What a Panel looks like at one moment: its transform and opacity. */
export interface PanelFrame {
  opacity: number;
  transform: string;
}

/** One rendered Panel, present or leaving, as the Sheet Stack's motion sees it. */
export interface StackMotionEntry {
  /** Written by the stack: how many Panels sit above this one, fractionally while they move. */
  depth: MotionValue<number>;
  /** The Panel's element, which native playback animates */
  element: () => HTMLElement | null;
  /** The Panel's transform and opacity at a given travel and depth */
  frameAt: (travel: number, depth: number) => PanelFrame;
  /** How present the Panel is at a given travel: 1 at rest, 0 fully gone. */
  presenceAt: (travel: number) => number;
  /** px from fully open toward dismissal */
  travel: MotionValue<number>;
}

/**
 * Motion shared by the Panels of one Sheet Stack.
 *
 * Every Panel reports how present it is (from its own travel and fade), and
 * the stack turns that into each Panel's depth: the sum of the presence of
 * the Panels above it. Depth drives the scale and offset of the Panels
 * beneath, so they recede exactly in step with an incoming Panel, come
 * forward as the top one is dragged away, and retarget from wherever they are
 * when a push, pop or close interrupts another. The backdrop is the presence
 * of the most present Panel, so it fades with the first Sheet's entrance, its
 * drag and its exit.
 *
 * Springs run through `glide`, which plays them as native animations on the
 * Panels and the backdrop together (see `stack-playback`), so a busy main
 * thread can't stall them. A drag holds its Panel on Motion values instead.
 */
export interface StackMotion {
  /** Overlay opacity, 0 to 1 */
  backdrop: MotionValue<number>;
  /** Spring a Panel's travel to a target. Replaces any glide it has. */
  glide: (entry: StackMotionEntry, glide: Glide) => void;
  /**
   * Take direct control of a Panel's travel (a drag). Its glide stops where
   * it is on screen, and its travel value is current from then on.
   */
  hold: (entry: StackMotionEntry) => void;
  /** Whether a Panel's travel is moving under a glide */
  isGliding: (entry: StackMotionEntry) => boolean;
  /**
   * Add a Panel. Registration order is stacking order: a Panel registered
   * later is drawn above one registered earlier, which holds because Sheets
   * are only ever added on top.
   */
  register: (entry: StackMotionEntry) => () => void;
  /**
   * Something a Panel's `frameAt` or `presenceAt` reads changed (its side,
   * rest or size): sample the glides in flight again, from where they are.
   */
  refresh: () => void;
  /** Give back control taken by `hold`. */
  release: (entry: StackMotionEntry) => void;
  /** The overlay element, which native playback fades with the Panels */
  setBackdropElement: (element: HTMLElement | null) => void;
  /**
   * Reduced motion: depth counts whole Panels, so the Panels beneath change
   * position at once instead of travelling and scaling, and glides play on the
   * frame loop, in step with the fades.
   */
  setStepped: (stepped: boolean) => void;
  /** Recompute depths and backdrop from the entries' current presence. */
  update: () => void;
}

export const clampUnit = (value: number): number => Math.min(1, Math.max(0, value));

export interface StackLayout {
  backdrop: number;
  /** Per Panel, bottom first */
  depths: number[];
}

/** Depths and backdrop for Panels of the given presence, bottom first. */
export const layoutStack = (presences: number[], stepped: boolean): StackLayout => {
  const depths = Array.from<number>({ length: presences.length });
  let above = 0;
  let visible = 0;

  for (let index = presences.length - 1; index >= 0; index -= 1) {
    depths[index] = above;
    const presence = clampUnit(presences[index] ?? 0);
    above += stepped ? Math.ceil(presence) : presence;
    visible = Math.max(visible, presence);
  }

  return { backdrop: visible, depths };
};

export const createStackMotion = (): StackMotion => {
  /** In registration order: bottom first. */
  const entries: StackMotionEntry[] = [];
  const backdrop = motionValue(0);
  let backdropElement: HTMLElement | null = null;
  let stepped = false;

  const update = () => {
    const layout = layoutStack(
      entries.map((entry) => entry.presenceAt(entry.travel.get())),
      stepped,
    );

    for (const [index, entry] of entries.entries()) {
      entry.depth.set(layout.depths[index] ?? 0);
    }

    backdrop.set(layout.backdrop);
  };

  const playback = createStackPlayback({
    backdropElement: () => backdropElement,
    entries: () => entries,
    layout: (presences) => layoutStack(presences, stepped),
    stepped: () => stepped,
    update,
  });

  return {
    backdrop,
    glide: playback.glide,
    hold: playback.hold,
    isGliding: playback.isGliding,
    refresh: playback.refresh,
    register: (entry) => {
      entries.push(entry);
      update();

      return () => {
        const index = entries.indexOf(entry);

        if (index === -1) {
          throw new Error("Stacksheet: a Panel left its Sheet Stack twice.");
        }

        entries.splice(index, 1);
        playback.forget(entry);
        update();
      };
    },
    release: playback.release,
    setBackdropElement: (element) => {
      backdropElement = element;
    },
    setStepped: (value) => {
      if (stepped === value) {
        return;
      }

      stepped = value;
      // A run in flight restarts in the new mode, from where it is on screen.
      playback.refresh();
      update();
    },
    update,
  };
};

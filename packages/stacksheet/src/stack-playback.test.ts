// @vitest-environment jsdom
import { setTimeout as sleep } from "node:timers/promises";

import { motionValue } from "motion/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { springs } from "./springs";
import { createStackMotion } from "./stack-motion";
import type { StackMotion, StackMotionEntry } from "./stack-motion";

/** A Web Animation stand-in: jsdom has none. The test drives its clock. */
class FakeAnimation {
  cancelled = false;
  committedAt: number[] = [];
  currentTime: number | null = 0;
  pending = true;
  /** Whether the element is rendered; `commitStyles` throws when it isn't. */
  rendered = true;
  startTime: number | null = null;
  readonly keyframes: Keyframe[];
  private readonly listeners: (() => void)[] = [];
  readonly options: KeyframeAnimationOptions;

  constructor(keyframes: Keyframe[], options: KeyframeAnimationOptions) {
    this.keyframes = keyframes;
    this.options = options;
  }

  addEventListener(_type: "finish", listener: () => void) {
    this.listeners.push(listener);
  }

  cancel() {
    this.cancelled = true;
  }

  commitStyles() {
    if (!this.rendered) {
      throw new DOMException("Target element is not rendered.", "InvalidStateError");
    }

    this.committedAt.push(Number(this.currentTime));
  }

  /** The compositor has drawn `elapsed` ms of it. */
  run(elapsed: number) {
    this.pending = false;
    this.startTime = performance.now() - elapsed;
    this.currentTime = elapsed;
  }

  finish() {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

const animatable = () => {
  const element = document.createElement("div");
  document.body.append(element);
  const animations: FakeAnimation[] = [];
  Object.defineProperty(element, "animate", {
    value: (keyframes: Keyframe[], options: KeyframeAnimationOptions) => {
      const animation = new FakeAnimation(keyframes, options);
      animations.push(animation);

      return animation;
    },
  });

  return { animations, element };
};

const HIDDEN = 700;

/** A bottom Sheet's entry: translateY by its travel, receding 4% per depth. */
const panelEntry = (travel: number, element: HTMLElement | null): StackMotionEntry => ({
  depth: motionValue(0),
  element: () => element,
  frameAt: (at, depth) => ({
    opacity: 1,
    transform: `translateY(${at}px) scale(${1 - depth * 0.04})`,
  }),
  presenceAt: (at) => 1 - Math.min(1, Math.max(0, at / HIDDEN)),
  travel: motionValue(travel),
});

const addPanel = (stack: StackMotion, travel: number, element: HTMLElement | null) => {
  const entry = panelEntry(travel, element);
  stack.register(entry);

  return entry;
};

const translateOf = (keyframe: Keyframe | undefined): number =>
  Number(/translateY\((?<px>[-\d.e]+)px\)/u.exec(String(keyframe?.transform))?.groups?.px);

const scaleOf = (keyframe: Keyframe | undefined): number =>
  Number(/scale\((?<scale>[-\d.e]+)\)/u.exec(String(keyframe?.transform))?.groups?.scale);

const glideTo = (stack: StackMotion, entry: StackMotionEntry, to: number, more = {}) => {
  const onComplete = vi.fn<() => void>();
  stack.glide(entry, {
    firm: true,
    onComplete,
    spring: springs.stiff,
    to,
    ...more,
  });

  return onComplete;
};

describe("Sheet Stack playback", () => {
  beforeEach(() => {
    vi.stubGlobal("Animation", FakeAnimation);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  it("plays a glide natively on the Panel and the backdrop, on one clock", () => {
    const stack = createStackMotion();
    const panel = animatable();
    const backdrop = animatable();
    stack.setBackdropElement(backdrop.element);
    const entry = addPanel(stack, HIDDEN, panel.element);
    glideTo(stack, entry, 0);
    const [slide] = panel.animations;
    const [fade] = backdrop.animations;

    expect([translateOf(slide?.keyframes[0]), translateOf(slide?.keyframes.at(-1))]).toStrictEqual([
      HIDDEN,
      0,
    ]);
    expect(fade?.keyframes.map(({ opacity }) => opacity)).toStrictEqual(
      expect.arrayContaining([0, 1]),
    );
    expect(slide?.options).toMatchObject({
      easing: "linear",
      fill: "forwards",
    });
    // One clock: the same start, and the overlay stops changing no later than the Panel.
    expect([
      fade?.options.delay,
      Number(fade?.options.duration) <= Number(slide?.options.duration),
    ]).toStrictEqual([slide?.options.delay, true]);
    // The travel value stays put; the compositor draws the move.
    expect([entry.travel.get(), stack.isGliding(entry)]).toStrictEqual([HIDDEN, true]);
  });

  it("moves the Panels beneath in the same animation run", () => {
    const stack = createStackMotion();
    const below = animatable();
    const above = animatable();
    addPanel(stack, 0, below.element);
    const top = addPanel(stack, HIDDEN, above.element);
    glideTo(stack, top, 0);
    const [recede] = below.animations;

    expect(scaleOf(recede?.keyframes[0])).toBe(1);
    expect(scaleOf(recede?.keyframes.at(-1))).toBeCloseTo(0.96);
    expect(recede?.options.delay).toBe(above.animations[0]?.options.delay);
  });

  it("settles the travel values and completes when the run finishes", () => {
    const stack = createStackMotion();
    const panel = animatable();
    const entry = addPanel(stack, HIDDEN, panel.element);
    const onComplete = glideTo(stack, entry, 0);
    const [slide] = panel.animations;
    slide?.run(400);
    slide?.finish();

    expect(onComplete).toHaveBeenCalledOnce();
    expect(entry.travel.get()).toBe(0);
    // Committed at its end, where `fill: "forwards"` holds the last keyframe.
    expect([slide?.committedAt, slide?.cancelled]).toStrictEqual([
      [Number(slide?.options.duration)],
      true,
    ]);
    expect(stack.isGliding(entry)).toBe(false);
  });

  it("carries on from the position and velocity on screen when interrupted", () => {
    const stack = createStackMotion();
    const panel = animatable();
    const entry = addPanel(stack, HIDDEN, panel.element);
    const entered = glideTo(stack, entry, 0);
    const [entrance] = panel.animations;
    entrance?.run(80);
    // Closed mid-entrance: no velocity given, so it carries the entrance's.
    glideTo(stack, entry, HIDDEN + 48, { firm: false, stopAt: HIDDEN });

    expect([entrance?.cancelled, entrance?.committedAt.length]).toStrictEqual([true, 1]);
    expect(entered).not.toHaveBeenCalled();

    const caught = entry.travel.get();

    expect(caught).toBeLessThan(HIDDEN);

    const [, exit] = panel.animations;

    // It keeps heading open for a moment before the spring turns it round.
    expect(translateOf(exit?.keyframes[0])).toBeCloseTo(caught, 0);
    expect([
      translateOf(exit?.keyframes[1]) < caught,
      translateOf(exit?.keyframes.at(-1)) >= HIDDEN,
    ]).toStrictEqual([true, true]);
  });

  it("does not move a run that hasn't drawn yet", () => {
    const stack = createStackMotion();
    const panel = animatable();
    const entry = addPanel(stack, HIDDEN, panel.element);
    glideTo(stack, entry, 0);
    stack.hold(entry);

    expect(panel.animations[0]?.cancelled).toBe(true);
    expect(panel.animations[0]?.committedAt).toHaveLength(0);
    expect(entry.travel.get()).toBe(HIDDEN);
  });

  it("hands a held Panel its travel value and plays the others on the frame loop", async () => {
    const stack = createStackMotion();
    const below = animatable();
    const above = animatable();
    const leaving = addPanel(stack, 0, below.element);
    const dragged = addPanel(stack, 0, above.element);
    glideTo(stack, leaving, HIDDEN);
    below.animations[0]?.run(50);
    stack.hold(dragged);

    expect(below.animations[0]?.cancelled).toBe(true);

    const caught = leaving.travel.get();

    expect(caught).toBeGreaterThan(0);

    await sleep(80);

    // The drag owns the screen, so the other glide moves its travel value directly.
    expect(leaving.travel.get()).toBeGreaterThan(caught);
    expect(below.animations).toHaveLength(1);

    stack.release(dragged);

    // Released, the glide goes back to native playback.
    expect(below.animations).toHaveLength(2);
  });

  it("ends an exit's track once it is out of sight, while the Panel above still moves", () => {
    const stack = createStackMotion();
    const below = animatable();
    const above = animatable();
    const leaving = addPanel(stack, 0, below.element);
    const entering = addPanel(stack, HIDDEN, above.element);

    const removed = glideTo(stack, leaving, HIDDEN + 48, {
      firm: false,
      stopAt: HIDDEN,
    });

    glideTo(stack, entering, 0);
    const exit = below.animations.at(-1);
    const entrance = above.animations.at(-1);

    expect(Number(exit?.options.duration)).toBeLessThan(Number(entrance?.options.duration));
    expect(translateOf(exit?.keyframes.at(-1))).toBeGreaterThanOrEqual(HIDDEN);

    exit?.run(Number(exit.options.duration));
    exit?.finish();

    expect(removed).toHaveBeenCalledOnce();
  });

  it("hands a Panel that has left back to its travel value while the run plays on", () => {
    const stack = createStackMotion();
    const below = animatable();
    const above = animatable();
    const leaving = addPanel(stack, 0, below.element);
    const entering = addPanel(stack, HIDDEN, above.element);
    glideTo(stack, leaving, HIDDEN + 48, { firm: false, stopAt: HIDDEN });
    glideTo(stack, entering, 0);
    const exit = below.animations.at(-1);
    exit?.run(Number(exit.options.duration));
    exit?.finish();

    expect([exit?.cancelled, stack.isGliding(leaving)]).toStrictEqual([true, false]);
    expect(leaving.travel.get()).toBeCloseTo(HIDDEN, 1);

    // It grew before it unmounted, and the run restarted: nothing takes it back.
    leaving.travel.jump(HIDDEN + 200);
    const drawn = below.animations.length;
    stack.refresh();

    expect(below.animations).toHaveLength(drawn);

    const entrance = above.animations.at(-1);
    entrance?.run(Number(entrance.options.duration));
    entrance?.finish();

    expect([leaving.travel.get(), entering.travel.get()]).toStrictEqual([HIDDEN + 200, 0]);
  });

  it("completes a glide with nothing left to draw", async () => {
    const stack = createStackMotion();
    const panel = animatable();
    // Dragged beyond hidden before it was let go.
    const entry = addPanel(stack, HIDDEN + 20, panel.element);

    const removed = glideTo(stack, entry, HIDDEN + 48, {
      firm: false,
      stopAt: HIDDEN,
    });

    expect(panel.animations).toHaveLength(0);

    await Promise.resolve();

    expect(removed).toHaveBeenCalledOnce();
  });

  it("plays the rest of a run without a Panel that leaves mid-run", () => {
    const stack = createStackMotion();
    const below = animatable();
    const above = animatable();
    const settling = addPanel(stack, 40, below.element);
    const unregister = stack.register(panelEntry(0, above.element));
    glideTo(stack, settling, 0);

    expect(scaleOf(below.animations.at(-1)?.keyframes.at(-1))).toBeCloseTo(0.96);

    below.animations.at(-1)?.run(30);
    unregister();

    // Nothing above it now: the rest of its glide no longer recedes.
    expect(below.animations).toHaveLength(2);
    expect(scaleOf(below.animations.at(-1)?.keyframes.at(-1))).toBe(1);
  });

  it("plays the rest of a run on a Panel's new side", () => {
    const stack = createStackMotion();
    const panel = animatable();
    let translate = "translateX";

    const entry: StackMotionEntry = {
      ...panelEntry(HIDDEN, panel.element),
      frameAt: (at) => ({
        opacity: 1,
        transform: `${translate}(${at}px) scale(1)`,
      }),
    };

    stack.register(entry);
    const entered = glideTo(stack, entry, 0);
    panel.animations[0]?.run(80);
    translate = "translateY";
    stack.refresh();
    const resumed = panel.animations.at(-1);

    expect([panel.animations.length, panel.animations[0]?.cancelled]).toStrictEqual([2, true]);
    expect(String(resumed?.keyframes.at(-1)?.transform)).toBe("translateY(0px) scale(1)");
    expect([stack.isGliding(entry), entered.mock.calls.length]).toStrictEqual([true, 0]);
  });

  it("plays on the frame loop under reduced motion, from the moment it switches", () => {
    const stack = createStackMotion();
    const panel = animatable();
    const entry = addPanel(stack, HIDDEN, panel.element);
    glideTo(stack, entry, 0);
    panel.animations[0]?.run(80);
    stack.setStepped(true);
    glideTo(stack, entry, 40);

    expect([panel.animations.length, panel.animations[0]?.cancelled]).toStrictEqual([1, true]);
    expect(stack.isGliding(entry)).toBe(true);
  });

  it("cancels a track whose element is no longer rendered", () => {
    const stack = createStackMotion();
    const panel = animatable();
    const entry = addPanel(stack, HIDDEN, panel.element);
    glideTo(stack, entry, 0);
    const [slide] = panel.animations;
    slide?.run(80);

    if (slide !== undefined) {
      slide.rendered = false;
    }

    stack.hold(entry);

    expect([slide?.cancelled, slide?.committedAt.length]).toStrictEqual([true, 0]);
    expect(entry.travel.get()).toBeLessThan(HIDDEN);
  });

  it("plays on the frame loop where Web Animations can't commit styles", async () => {
    // An `Animation` without `commitStyles`.
    vi.stubGlobal("Animation", Object);
    const stack = createStackMotion();
    const panel = animatable();
    const entry = addPanel(stack, HIDDEN, panel.element);
    glideTo(stack, entry, 0);
    await sleep(60);

    expect(panel.animations).toHaveLength(0);
    expect(entry.travel.get()).toBeLessThan(HIDDEN);
  });
});

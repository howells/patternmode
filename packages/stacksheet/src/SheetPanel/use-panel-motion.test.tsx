// @vitest-environment jsdom
import { setTimeout as sleep } from "node:timers/promises";

import { act, renderHook } from "@testing-library/react";
import { animate } from "motion/react";
import { Activity } from "react";
import type { ActivityProps, ReactNode } from "react";
import { afterEach, assert, describe, expect, it, vi } from "vitest";

import { resolveConfig } from "../config";
import { createStackMotion } from "../stack-motion";
import { usePanelMotion } from "./use-panel-motion";
import type { PanelMotionOptions } from "./use-panel-motion";

// oxlint-disable-next-line anti-slop/no-module-mocking -- the real `animate` runs; the spy only counts how many animations the panel starts.
vi.mock(import("motion/react"), async (importOriginal) => {
  const actual = await importOriginal();

  return { ...actual, animate: vi.fn<typeof actual.animate>(actual.animate) };
});

/** jsdom has no ResizeObserver; this one lets the test report a resize. */
const stubResizeObserver = () => {
  const observer = {
    observe: vi.fn<ResizeObserver["observe"]>(),
    resize: () => {},
  };

  // A function expression (not an arrow) so `new ResizeObserver()` can construct it.
  const ResizeObserverStub = function ResizeObserverStub(onResize: () => void) {
    observer.resize = onResize;

    return {
      disconnect: vi.fn<() => void>(),
      observe: observer.observe,
      unobserve: vi.fn<() => void>(),
    };
  };

  vi.stubGlobal("ResizeObserver", ResizeObserverStub);

  return observer;
};

/** Whether the Activity around the hook shows it; the test flips it between renders. */
interface Visibility {
  mode: NonNullable<ActivityProps["mode"]>;
}

/** Longer than either reduced-motion fade (200ms in, 150ms out). */
const FADE_SETTLED_MS = 320;

const renderPanel = (
  overrides: Partial<PanelMotionOptions> = {},
  wrapper?: (props: { children: ReactNode }) => ReactNode,
) => {
  const config = resolveConfig();
  const panel = document.createElement("div");
  const safeToRemove = vi.fn<() => void>();

  const base: PanelMotionOptions = {
    dragEnabled: false,
    fitted: false,
    isPresent: true,
    onDismiss: vi.fn<() => void>(),
    onEntered: vi.fn<() => void>(),
    onSnap: vi.fn<(index: number) => void>(),
    panelRef: { current: panel },
    reduced: true,
    rest: 0,
    safeToRemove,
    side: "right",
    snapTravel: () => 0,
    spring: config.spring,
    stack: createStackMotion(),
    stacking: config.stacking,
    ...overrides,
  };

  const hook = renderHook((options: PanelMotionOptions) => usePanelMotion(options), {
    initialProps: base,
    wrapper,
  });

  const update = (options: Partial<PanelMotionOptions>) => {
    act(() => {
      hook.rerender({ ...base, ...options });
    });
  };

  const opacity = () => hook.result.current.style.opacity.get();

  return { hook, opacity, panel, safeToRemove, update };
};

describe("usePanelMotion under reduced motion", () => {
  afterEach(() => {
    vi.mocked(animate).mockClear();
  });

  it("fades back in when the Sheet is re-presented mid-exit", async () => {
    const { opacity, safeToRemove, update } = renderPanel();
    await sleep(FADE_SETTLED_MS);

    expect(opacity()).toBe(1);

    update({ isPresent: false });
    await sleep(50);

    expect(opacity()).toBeLessThan(1);

    update({ isPresent: true });
    await sleep(FADE_SETTLED_MS);

    expect(opacity()).toBe(1);
    expect(safeToRemove).not.toHaveBeenCalled();
  });

  it("fades back in when re-presented before the fade out draws a frame", async () => {
    const { opacity, safeToRemove, update } = renderPanel();
    await sleep(FADE_SETTLED_MS);
    update({ isPresent: false });
    update({ isPresent: true });
    await sleep(FADE_SETTLED_MS);

    expect([opacity(), safeToRemove.mock.calls.length]).toStrictEqual([1, 0]);
  });

  it("fades back in when hidden and re-presented before the fade out draws a frame", async () => {
    const visibility: Visibility = { mode: "visible" };

    const wrapper = ({ children }: { children: ReactNode }) => (
      <Activity mode={visibility.mode}>{children}</Activity>
    );

    const { opacity, safeToRemove, update } = renderPanel({}, wrapper);
    await sleep(FADE_SETTLED_MS);
    update({ isPresent: false });
    visibility.mode = "hidden";
    update({ isPresent: false });
    visibility.mode = "visible";
    update({ isPresent: true });
    await sleep(FADE_SETTLED_MS);

    expect([opacity(), safeToRemove.mock.calls.length]).toStrictEqual([1, 0]);
  });

  it("lets go of the stack when a Push covers it mid-drag", () => {
    const stack = createStackMotion();
    const release = vi.spyOn(stack, "release");
    const { hook, update } = renderPanel({ dragEnabled: true, stack });
    act(() => {
      hook.result.current.dragTarget.begin();
    });
    // Covered: the drag ends and the Panel jumps to rest without travelling.
    update({ dragEnabled: false, stack });

    expect(release).toHaveBeenCalledOnce();
  });

  it("fades in place when closed mid-rebound, even if reduced motion is then switched off", async () => {
    const stack = createStackMotion();
    stack.setStepped(true);
    const glide = vi.spyOn(stack, "glide");

    const { hook, safeToRemove, update } = renderPanel({
      dragEnabled: true,
      stack,
    });

    await sleep(FADE_SETTLED_MS);

    act(() => {
      const { dragTarget } = hook.result.current;
      dragTarget.begin();
      dragTarget.move(160);
      dragTarget.end({ kind: "rest" }, 0);
    });
    const entry = glide.mock.calls[0]?.[0];
    assert.isDefined(entry);

    expect(stack.isGliding(entry)).toBe(true);

    update({ isPresent: false });
    const position = entry.travel.get();
    stack.setStepped(false);
    update({ isPresent: false, reduced: false });

    expect(stack.isGliding(entry)).toBe(false);

    await sleep(FADE_SETTLED_MS);

    expect(entry.travel.get()).toBe(position);
    expect(stack.backdrop.get()).toBe(0);
    expect(safeToRemove).toHaveBeenCalledOnce();
  });

  it("finishes a fade in that was hidden for longer than the fade", async () => {
    const visibility: Visibility = { mode: "visible" };

    const wrapper = ({ children }: { children: ReactNode }) => (
      <Activity mode={visibility.mode}>{children}</Activity>
    );

    const onEntered = vi.fn<() => void>();
    const { opacity, update } = renderPanel({ onEntered }, wrapper);
    visibility.mode = "hidden";
    update({ onEntered });
    await sleep(FADE_SETTLED_MS);
    visibility.mode = "visible";
    update({ onEntered });
    await sleep(FADE_SETTLED_MS);

    expect([opacity(), onEntered.mock.calls.length]).toStrictEqual([1, 1]);
  });

  it("leaves once when a long frame lets a fade out stopped off screen finish", async () => {
    const visibility: Visibility = { mode: "visible" };

    const wrapper = ({ children }: { children: ReactNode }) => (
      <Activity mode={visibility.mode}>{children}</Activity>
    );

    const { safeToRemove, update } = renderPanel({}, wrapper);
    await sleep(FADE_SETTLED_MS);
    update({ isPresent: false });
    await sleep(20);
    // Then a main-thread stall that runs past the fade's end before its next frame.
    const stalledUntil = performance.now() + 200;

    while (performance.now() < stalledUntil) {
      // Busy: no frame runs.
    }

    visibility.mode = "hidden";
    update({ isPresent: false });
    await sleep(FADE_SETTLED_MS);

    expect(safeToRemove).not.toHaveBeenCalled();

    visibility.mode = "visible";
    update({ isPresent: false });
    await sleep(FADE_SETTLED_MS);

    expect(safeToRemove).toHaveBeenCalledOnce();
  });

  it("finishes a fade out that was hidden for longer than the fade", async () => {
    const visibility: Visibility = { mode: "visible" };

    const wrapper = ({ children }: { children: ReactNode }) => (
      <Activity mode={visibility.mode}>{children}</Activity>
    );

    const { opacity, safeToRemove, update } = renderPanel({}, wrapper);
    await sleep(FADE_SETTLED_MS);
    update({ isPresent: false });
    visibility.mode = "hidden";
    update({ isPresent: false });
    // Unwatched while hidden, Motion stops the fade without finishing it.
    await sleep(FADE_SETTLED_MS);
    visibility.mode = "visible";
    update({ isPresent: false });
    await sleep(FADE_SETTLED_MS);

    expect([opacity(), safeToRemove.mock.calls.length]).toStrictEqual([0, 1]);
  });

  it("runs one exit when the rest changes while leaving", async () => {
    const { opacity, safeToRemove, update } = renderPanel();
    await sleep(FADE_SETTLED_MS);
    update({ isPresent: false });
    const startedByExit = vi.mocked(animate).mock.calls.length;
    update({ isPresent: false, rest: 40 });

    expect(animate).toHaveBeenCalledTimes(startedByExit);

    await sleep(FADE_SETTLED_MS);

    expect(opacity()).toBe(0);
    expect(safeToRemove).toHaveBeenCalledOnce();
  });
});

describe("usePanelMotion while gliding", () => {
  it("samples the glides again when a breakpoint moves the Sheet to another side", () => {
    const stack = createStackMotion();
    const refresh = vi.spyOn(stack, "refresh");
    const { update } = renderPanel({ reduced: false, side: "right", stack });
    update({ reduced: false, side: "right", stack });

    expect(refresh).not.toHaveBeenCalled();

    update({ reduced: false, side: "bottom", stack });

    expect(refresh).toHaveBeenCalledOnce();
  });

  it("samples the glide again when the Snap Point it is heading to becomes the rest", () => {
    const stack = createStackMotion();
    const refresh = vi.spyOn(stack, "refresh");

    const options = {
      dragEnabled: true,
      reduced: false,
      snapTravel: () => 200,
      stack,
    };

    const { hook, update } = renderPanel(options);
    act(() => {
      hook.result.current.dragTarget.begin();
      hook.result.current.dragTarget.end({ index: 1, kind: "snap" }, 0);
    });

    expect(refresh).not.toHaveBeenCalled();

    update({ ...options, rest: 200 });

    expect(refresh).toHaveBeenCalledOnce();
  });

  it("comes back to rest when hidden mid-drag", () => {
    const stack = createStackMotion();
    const glide = vi.spyOn(stack, "glide");
    const visibility: Visibility = { mode: "visible" };

    const wrapper = ({ children }: { children: ReactNode }) => (
      <Activity mode={visibility.mode}>{children}</Activity>
    );

    const options = { dragEnabled: true, reduced: false, stack };
    const { hook, update } = renderPanel(options, wrapper);
    act(() => {
      hook.result.current.dragTarget.begin();
    });
    glide.mockClear();
    visibility.mode = "hidden";
    update(options);
    visibility.mode = "visible";
    update(options);

    expect(glide).toHaveBeenCalledOnce();
  });
});

describe("usePanelMotion height changes", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("samples the glides again when the Panel's size changes", () => {
    const observer = stubResizeObserver();
    const stack = createStackMotion();
    const refresh = vi.spyOn(stack, "refresh");
    const { panel } = renderPanel({ reduced: false, stack });

    // The box `offsetWidth` measures, so padding (an on-screen keyboard) counts.
    expect(observer.observe).toHaveBeenCalledWith(panel, { box: "border-box" });

    Object.defineProperty(panel, "offsetWidth", { value: 400 });
    observer.resize();
    observer.resize();

    expect(refresh).toHaveBeenCalledOnce();
  });

  it("aims an exit at where a Panel that grew while leaving is hidden", () => {
    const observer = stubResizeObserver();
    const stack = createStackMotion();
    const glide = vi.spyOn(stack, "glide");
    const options = { reduced: false, side: "bottom" as const, stack };
    const { panel, update } = renderPanel(options);
    Object.defineProperty(panel, "offsetHeight", {
      configurable: true,
      value: 400,
    });
    observer.resize();
    update({ ...options, isPresent: false });
    Object.defineProperty(panel, "offsetHeight", { value: 600 });
    observer.resize();

    expect(glide.mock.calls.map(([, { stopAt }]) => stopAt).filter(Boolean)).toStrictEqual([
      400, 600,
    ]);
  });

  it("keeps a Panel that has left out of sight when it grows before it unmounts", async () => {
    const observer = stubResizeObserver();
    const options = { reduced: false, side: "bottom" as const };
    const { hook, panel, safeToRemove, update } = renderPanel(options);
    Object.defineProperty(panel, "offsetHeight", {
      configurable: true,
      value: 400,
    });
    observer.resize();
    await sleep(FADE_SETTLED_MS * 2);
    update({ ...options, isPresent: false });
    await vi.waitFor(() => {
      expect(safeToRemove).toHaveBeenCalledOnce();
    });
    // Still mounted: Motion waits for every leaving Panel before unmounting.
    Object.defineProperty(panel, "offsetHeight", { value: 600 });
    observer.resize();
    // The transform follows on Motion's next frame.
    await sleep(50);

    const translate = /translateY\((?<px>[-\d.]+)px\)/u.exec(
      hook.result.current.style.transform.get(),
    );

    expect(Number(translate?.groups?.px)).toBeGreaterThanOrEqual(600);
  });

  it("lets a reduced-motion exit fade where it is when the setting changes mid-fade", async () => {
    const observer = stubResizeObserver();
    const { hook, panel, update } = renderPanel({ side: "bottom" });
    Object.defineProperty(panel, "offsetHeight", {
      configurable: true,
      value: 400,
    });
    observer.resize();
    await sleep(FADE_SETTLED_MS);
    update({ isPresent: false, side: "bottom" });
    update({ isPresent: false, reduced: false, side: "bottom" });
    Object.defineProperty(panel, "offsetHeight", { value: 600 });
    observer.resize();
    await sleep(50);

    expect(hook.result.current.style.transform.get()).toContain("translateY(0px)");
  });

  it("cancels a fitted Sheet's height change when it starts to leave", () => {
    const observer = stubResizeObserver();

    const heightChange = {
      addEventListener: vi.fn<Animation["addEventListener"]>(),
      cancel: vi.fn<() => void>(),
    };

    const { panel, update } = renderPanel({
      fitted: true,
      reduced: false,
      side: "bottom",
    });

    const animatePanel = vi.fn<() => typeof heightChange>(() => heightChange);
    Object.assign(panel, { animate: animatePanel });
    Object.defineProperty(panel, "offsetHeight", { value: 260 });
    observer.resize();

    expect(animatePanel).toHaveBeenCalledOnce();

    update({ fitted: true, isPresent: false, reduced: false, side: "bottom" });

    expect(heightChange.cancel).toHaveBeenCalledOnce();
  });
});

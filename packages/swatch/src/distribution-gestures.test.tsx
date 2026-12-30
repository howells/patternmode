// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DistributionBar, DistributionDisplay, moveDistributionBoundary } from "./index";
import type { DistributionSegment } from "./index";

const palette = (weights: number[]): DistributionSegment[] =>
  weights.map((value, index) => ({ color: "#abc", id: String(index), value }));

const values = (segments: DistributionSegment[]) => segments.map(({ value }) => value);

const point = (clientX: number, pointerId = 1) => ({
  button: 0,
  clientX,
  pointerId,
});

const setup = (weights = [50, 50], dragStep?: number) => {
  const preview = vi.fn<(next: number[]) => void>();
  const commit = vi.fn<(next: number[]) => void>();
  render(
    <DistributionBar
      aria-label="Balance"
      dragStep={dragStep}
      minValue={5}
      onChange={(next) => {
        preview(values(next));
      }}
      onCommit={(next) => {
        commit(values(next));
      }}
      segments={palette(weights)}
      step={5}
    />,
  );
  const handles = screen.getAllByRole("slider");
  const handle = handles.at(-1);
  const track = handle?.parentElement;

  if (!handle || !track) {
    throw new Error("Missing divider");
  }

  track.getBoundingClientRect = () => new DOMRect(0, 0, 400, 20);
  const start = () => fireEvent.pointerDown(handle, point(200));

  const move = (x: number, id?: number) => fireEvent.pointerMove(handle, point(x, id));

  const release = (x: number, id?: number) => fireEvent.pointerUp(handle, point(x, id));

  return { commit, handle, handles, move, preview, release, start };
};

describe("distribution edits", () => {
  afterEach(cleanup);

  it("reserves the focus ring for keyboard use after a drag", () => {
    const { handle, start, release } = setup();
    start();
    release(240);

    expect(handle).toHaveAttribute("data-pointer-focus");

    fireEvent.keyDown(handle, { key: "ArrowRight" });

    expect(handle).not.toHaveAttribute("data-pointer-focus");
  });

  it("rounds once, leaving the remainder with the other colour", () => {
    const adjusted = moveDistributionBoundary(palette([50, 50]), 0, 20.25, 5);

    expect(values(adjusted)).toStrictEqual([70.3, 29.7]);

    const fine = moveDistributionBoundary(palette([4.05, 4.05]), 0, 30, 5);

    expect(values(fine)).toStrictEqual([4.05, 4.05]);

    const fractional = moveDistributionBoundary(palette([24.25, 27.5]), 0, 0.3, 1);

    expect(fractional[0]?.value).toBeCloseTo(24.6);
    expect(fractional[1]?.value).toBeCloseTo(27.15);
  });

  it("makes whole-number labels total 100% without rounding segment widths", () => {
    const { handle } = setup([70.5, 29.5]);

    expect(handle.getAttribute("aria-valuetext")).toBe("0 71%, 1 29%");
    expect(screen.getByText("0 71%")).toBeInTheDocument();
    expect(screen.getByText("1 29%")).toBeInTheDocument();

    const segment = handle.parentElement?.querySelector(".patternmode-distribution-bar__segment");

    expect(segment?.getAttribute("style")).toContain("70.5%");
  });

  it("uses the same whole shares for the legend, accessible name and selectable segments", () => {
    render(
      <DistributionDisplay
        segments={palette([1, 1])}
        onSegmentSelect={vi.fn<(segment: DistributionSegment) => void>()}
        emptyValue={1}
      />,
    );

    expect(screen.getByRole("group", { name: "0 33%, 1 34%, unassigned 33%" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "1 34%" })).toBeInTheDocument();
    expect(screen.getByText("1 34%")).toBeInTheDocument();
  });

  it("previews distinct positions and commits once at the actual release", () => {
    const { commit, move, preview, release, start } = setup();
    start();
    move(225);
    move(225);

    expect(preview).toHaveBeenCalledExactlyOnceWith([56.3, 43.7]);
    expect(commit).not.toHaveBeenCalled();

    release(281);

    expect(preview).toHaveBeenCalledTimes(2);
    expect(preview).toHaveBeenLastCalledWith([70.3, 29.7]);
    expect(commit).toHaveBeenCalledExactlyOnceWith([70.3, 29.7]);
  });

  it("never creates a second preview on release, even with other touches", () => {
    const { commit, move, preview, release, start, handles } = setup([25, 25, 50]);

    start();
    const first = handles.at(0);

    if (!first) {
      throw new Error("Missing first handle");
    }

    fireEvent.pointerDown(first, { button: 0, clientX: 100, pointerId: 2 });
    fireEvent.pointerMove(first, { clientX: 125, pointerId: 2 });
    fireEvent.pointerUp(first, { clientX: 125, pointerId: 2 });
    move(300, 3);
    release(300, 3);
    move(240);
    release(240);

    expect(preview).toHaveBeenCalledExactlyOnceWith([25, 35, 40]);
    expect(commit).toHaveBeenCalledExactlyOnceWith([25, 35, 40]);
  });

  it.each(["pointercancel", "lostpointercapture", "Escape"])("rolls back on %s", (reason) => {
    const { commit, handle, move, preview, release, start } = setup();
    start();
    move(280);

    if (reason === "Escape") {
      fireEvent.keyDown(handle, { key: reason });
    } else if (reason === "pointercancel") {
      fireEvent.pointerCancel(handle, { pointerId: 1 });
    } else {
      fireEvent.lostPointerCapture(handle, { pointerId: 1 });
    }

    release(300);

    expect(preview.mock.calls).toStrictEqual([[[70, 30]], [[50, 50]]]);
    expect(commit).not.toHaveBeenCalled();
    expect(handle.getAttribute("aria-valuenow")).toBe("50");
  });

  it("keeps tap and return-to-start quiet, and snaps the cumulative edge", () => {
    const { commit, move, preview, release, start } = setup([23, 29, 48], 5);
    start();
    release(200);

    expect(preview).not.toHaveBeenCalled();

    start();
    move(240);

    expect(preview).toHaveBeenLastCalledWith([23, 37, 40]);

    release(200);

    expect(preview).toHaveBeenLastCalledWith([23, 29, 48]);
    expect(commit).not.toHaveBeenCalled();

    start();
    release(240);

    expect(commit).toHaveBeenCalledExactlyOnceWith([23, 37, 40]);
  });

  it("previews a held key and commits once on blur or key release", () => {
    const { commit, handle, preview } = setup();
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    fireEvent.keyDown(handle, { key: "ArrowRight", repeat: true });
    fireEvent.keyDown(handle, { key: "ArrowRight", repeat: true });

    expect(preview).toHaveBeenLastCalledWith([65, 35]);
    expect(commit).not.toHaveBeenCalled();

    fireEvent.keyUp(handle, { key: "Shift" });

    expect(commit).not.toHaveBeenCalled();

    fireEvent.blur(handle);
    fireEvent.keyUp(handle, { key: "ArrowRight" });

    expect(commit).toHaveBeenCalledExactlyOnceWith([65, 35]);
  });

  it("allows whole-unit drags with five-unit keys and skips a blocked nudge", () => {
    const { commit, handle, move, preview, release, start } = setup([5, 95], 1);
    fireEvent.keyDown(handle, { key: "ArrowLeft" });
    fireEvent.keyUp(handle, { key: "ArrowLeft" });

    expect(commit).not.toHaveBeenCalled();

    fireEvent.keyDown(handle, { key: "ArrowRight" });

    expect(commit).not.toHaveBeenCalled();

    fireEvent.keyUp(handle, { key: "ArrowRight" });

    expect(commit).toHaveBeenCalledExactlyOnceWith([10, 90]);

    start();
    move(231);
    release(231);

    expect(preview).toHaveBeenLastCalledWith([13, 87]);
    expect(commit).toHaveBeenLastCalledWith([13, 87]);
  });
});

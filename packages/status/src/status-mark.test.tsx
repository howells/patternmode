// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { resolveStatusProgress, StatusMark } from "./index";

/* The shipped components expose `data-slot`, not `data-testid` — test hooks do
   not belong in a consumer's production DOM. Fixtures local to this file still
   use `data-testid`, so the two are queried differently on purpose. */
const querySlot = (slot: string): Element | null => document.querySelector(`[data-slot="${slot}"]`);

const bySlot = (slot: string): Element => {
  const element = document.querySelector(`[data-slot="${slot}"]`);

  if (!element) {
    throw new Error(`expected an element with [data-slot="${slot}"]`);
  }

  return element;
};

const arcStyle = () =>
  document.querySelector(".patternmode-status-mark__arc")?.getAttribute("style");

const sizedRoot = () => screen.getByRole("img", { name: "Sized" });

describe(resolveStatusProgress, () => {
  it("snaps numeric values to discrete progress steps", () => {
    expect(resolveStatusProgress({ value: -20 })).toStrictEqual({
      progress: 0,
      status: "empty",
    });
    expect(resolveStatusProgress({ value: 38 })).toStrictEqual({
      progress: 50,
      status: "half",
    });
    expect(resolveStatusProgress({ value: 88 })).toStrictEqual({
      progress: 100,
      status: "full",
    });
  });

  it("treats NaN values as unknown progress instead of empty", () => {
    expect(resolveStatusProgress({ value: Number.NaN })).toStrictEqual({
      progress: null,
      status: "null",
    });
  });

  it("keeps null progress distinct from zero progress", () => {
    expect(resolveStatusProgress({ status: "null", value: 100 })).toStrictEqual({
      progress: null,
      status: "null",
    });
    expect(resolveStatusProgress({ status: "empty" })).toStrictEqual({
      progress: 0,
      status: "empty",
    });
  });
});

describe(StatusMark, () => {
  afterEach(() => {
    cleanup();
  });

  it("renders an accessible labelled status mark", () => {
    render(<StatusMark label="Build is halfway complete" value={50} />);

    const mark = screen.getByRole("img", { name: "Build is halfway complete" });

    expect(mark).toHaveAttribute("data-variant", "fill");
    expect(mark).toHaveAttribute("data-status", "half");
    expect(mark).toHaveAttribute("data-progress", "50");
  });

  it("renders decorative marks as hidden when no label is supplied", () => {
    render(<StatusMark status="null" />);

    const mark = document.querySelector(".patternmode-status-mark");

    expect(mark).toHaveAttribute("aria-hidden", "true");
    expect(mark).toHaveAttribute("data-status", "null");
    expect(mark).toHaveAttribute("data-progress", "null");
  });

  it.each([
    ["fill", undefined],
    ["border", "border"],
  ] as const)(
    "renders null progress as the same dashed placeholder in the %s variant",
    (_name, variant) => {
      render(<StatusMark label="Null" status="null" variant={variant} />);

      expect(bySlot("status-mark-null")).toHaveAttribute("r", "8");
      expect(querySlot("status-mark-fill")).not.toBeInTheDocument();
      expect(querySlot("status-mark-border")).not.toBeInTheDocument();
    },
  );

  it.each([
    ["fill", undefined],
    ["border", "border"],
  ] as const)(
    "outlines known-zero progress in the mark colour in the %s variant",
    (_name, variant) => {
      render(<StatusMark label="Not started" value={0} variant={variant} />);

      expect(bySlot("status-mark-empty")).toHaveAttribute("r", "8.3");
      expect(querySlot("status-mark-null")).not.toBeInTheDocument();
      expect(querySlot("status-mark-border")).not.toBeInTheDocument();
    },
  );

  it("drops the zero outline once progress is known to be above zero", () => {
    render(<StatusMark label="Quarter" value={25} variant="border" />);

    expect(querySlot("status-mark-empty")).not.toBeInTheDocument();
    expect(bySlot("status-mark-border")).toBeInTheDocument();
  });

  it("renders filled sweep layer by default", () => {
    render(<StatusMark label="Three quarters complete" value={75} />);

    expect(bySlot("status-mark-fill")).toBeInTheDocument();
    expect(querySlot("status-mark-border")).not.toBeInTheDocument();
    expect(bySlot("status-mark-fill-sweep")).toBeInTheDocument();
  });

  it("cancels the pending animation frame when the fill changes or unmounts", () => {
    vi.useFakeTimers();

    try {
      const { rerender, unmount } = render(<StatusMark value={25} />);
      const sweep = bySlot("status-mark-fill-sweep");
      const start = sweep.getAttribute("d");

      rerender(<StatusMark value={75} />);
      vi.advanceTimersToNextFrame();

      expect(sweep.getAttribute("d")).not.toBe(start);

      rerender(<StatusMark value={50} />);

      expect(vi.getTimerCount()).toBe(1);

      vi.advanceTimersToNextFrame();
      unmount();

      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("renders precise filled sweep geometry for half and full progress", () => {
    const { unmount } = render(<StatusMark label="Half complete" value={50} />);

    expect(bySlot("status-mark-fill-sweep")).toHaveAttribute(
      "d",
      "M12 12 L12 3.0999999999999996 A8.9 8.9 0 0 1 12 20.9 Z",
    );

    unmount();
    render(<StatusMark label="Complete" value={100} />);

    expect(bySlot("status-mark-fill-sweep")).toHaveAttribute(
      "d",
      "M3.0999999999999996 12 a8.9 8.9 0 1 0 17.8 0 a8.9 8.9 0 1 0 -17.8 0",
    );
  });

  it("drives the border arc with CSS-transitionable style properties", () => {
    const { rerender } = render(<StatusMark label="Arc" value={25} variant="border" />);

    expect(arcStyle()).toContain("stroke-dashoffset: 0.75");
    expect(arcStyle()).toContain("opacity: 1");

    rerender(<StatusMark label="Arc" value={75} variant="border" />);

    expect(arcStyle()).toContain("stroke-dashoffset: 0.25");
  });

  it("writes the size variable only when size is passed", () => {
    const { rerender } = render(<StatusMark label="Sized" value={25} />);

    expect(sizedRoot().style.getPropertyValue("--patternmode-status-size")).toBe("");

    rerender(<StatusMark label="Sized" size="lg" value={25} />);

    expect(sizedRoot().style.getPropertyValue("--patternmode-status-size")).toBe("2.5rem");
  });

  it("draws the fill variant with a filled disc and no border layer", () => {
    render(<StatusMark label="Filled" value={75} />);

    expect(screen.getByRole("img", { name: "Filled" })).toHaveAttribute("data-variant", "fill");
    expect(querySlot("status-mark-border")).not.toBeInTheDocument();
    expect(bySlot("status-mark-fill")).toHaveAttribute("r", "8.9");
  });

  it("draws the border variant with a border layer and no fill", () => {
    render(<StatusMark label="Bordered" value={75} variant="border" />);

    expect(screen.getByRole("img", { name: "Bordered" })).toHaveAttribute("data-variant", "border");
    expect(bySlot("status-mark-border")).toBeInTheDocument();
    expect(querySlot("status-mark-fill")).not.toBeInTheDocument();
  });

  it("accepts instance-level colors", () => {
    render(<StatusMark color="#315c4b" label="Almost complete" trackColor="#edeae2" value={75} />);

    const mark = screen.getByRole("img", { name: "Almost complete" });

    expect(mark).toHaveStyle({
      "--patternmode-status-color": "#315c4b",
      "--patternmode-status-track": "#edeae2",
    });
  });
});

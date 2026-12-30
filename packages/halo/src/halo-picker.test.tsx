// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { readFileSync } from "node:fs";

import type { HslColor } from "@patternmode/system";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getHaloHueGradient } from "./halo-utils";
import {
  getHaloGeometry,
  getHaloHueHandlePosition,
  getHaloPadHandlePosition,
  HaloPicker,
  haloAngleToHue,
  hueToHaloAngle,
  pointerToHaloHue,
  pointerToHaloPad,
} from "./index";

const value = { h: 16, l: 69, s: 48 };

/* The shipped components expose `data-slot`, not `data-testid` — test hooks do
   not belong in a consumer's production DOM. Fixtures local to this file still
   use `data-testid`, so the two are queried differently on purpose. */
const bySlot = (slot: string): HTMLElement => {
  const element = document.querySelector<HTMLElement>(`[data-slot="${slot}"]`);

  if (!element) {
    throw new Error(`expected an element with [data-slot="${slot}"]`);
  }

  return element;
};

describe("HaloPicker utilities", () => {
  it("maps saturation/lightness and hue to stable handle coordinates", () => {
    expect(getHaloPadHandlePosition(50, 50)).toStrictEqual({ x: 52, y: 52 });

    const hueHandle = getHaloHueHandlePosition(0);

    expect(hueHandle.x).toBeTypeOf("number");
    expect(hueHandle.y).toBeTypeOf("number");
  });

  it("converts pointer positions into bounded color channels", () => {
    const padRect = new DOMRect(10, 20, 104, 104);

    expect(pointerToHaloPad(62, 72, padRect)).toStrictEqual({ l: 50, s: 50 });

    const scaledPadRect = new DOMRect(10, 20, 208, 208);

    expect(pointerToHaloPad(114, 124, scaledPadRect)).toStrictEqual({
      l: 50,
      s: 50,
    });

    const geometry = getHaloGeometry("bottom");
    const svgRect = new DOMRect(0, 0, geometry.width, geometry.height);

    const scaledSvgRect = new DOMRect(0, 0, geometry.width * 2, geometry.height * 2);

    const unscaledHue = pointerToHaloHue(geometry.width, 78, svgRect);

    expect(unscaledHue).toBeGreaterThan(0);
    expect(pointerToHaloHue(geometry.width * 2, 156, scaledSvgRect)).toBeCloseTo(unscaledHue, 6);
  });

  it("paints the pad as the HSL surface the pointer maths reads", () => {
    /* x is saturation and y is lightness, linearly: grey to the pure hue along
       the middle row, then white fading in over the top half and black over the
       bottom half. An HSV surface (white left-to-right, black bottom-to-top)
       would make a click on vivid red emit a pastel. */
    const css = readFileSync("src/styles.css", "utf-8");

    expect(css).toMatch(
      /pad-hue\s*\{\s*background:\s*linear-gradient\(\s*to right,\s*#808080,\s*hsl\(/u,
    );
    expect(css).toMatch(
      /pad-white\s*\{\s*background:\s*linear-gradient\(to bottom,\s*#fff 0%,\s*transparent 50%\)/u,
    );
    expect(css).toMatch(
      /pad-black\s*\{\s*background:\s*linear-gradient\(to top,\s*#000 0%,\s*transparent 50%\)/u,
    );
  });

  it("rotates the arc geometry per placement", () => {
    expect(
      (["bottom", "top", "left", "right"] as const).map(
        (placement) => getHaloGeometry(placement).arcStartDeg,
      ),
    ).toStrictEqual([10, 190, 100, 280]);

    /* Top/bottom share one stage box; left/right are its transpose. */
    const bottom = getHaloGeometry("bottom");
    const left = getHaloGeometry("left");

    expect([left.width, left.height]).toStrictEqual([bottom.height, bottom.width]);

    expect(hueToHaloAngle(0, "top")).toBe(190);
    expect(hueToHaloAngle(360, "top")).toBe(190);
    /* The right placement's span crosses 0° and must read continuously. */
    expect(haloAngleToHue(0, "right")).toBeCloseTo((80 / 160) * 360);
  });

  it("paints the hue arc with the hue each point emits, in every placement", () => {
    /* The arc once ran its gradient left to right whatever the placement, with
       fixed stops that were not HSL hues: on the default bottom arc, hue 240
       parked the handle on amber and hue 120 on blue. Each stop must sit where
       the handle for its hue sits. */
    for (const placement of ["bottom", "top", "left", "right"] as const) {
      const gradient = getHaloHueGradient(placement);
      const dx = gradient.x2 - gradient.x1;
      const dy = gradient.y2 - gradient.y1;
      const lengthSquared = dx * dx + dy * dy;
      const offsets = gradient.stops.map((stop) => stop.offset);

      expect(offsets).toStrictEqual(offsets.toSorted((a, b) => a - b));
      expect(offsets.at(0)).toBe(0);
      expect(offsets.at(-1)).toBe(1);

      /* The far end's 360 is the same red as 0, and its handle wraps to the start. */
      for (const stop of gradient.stops.filter(({ hue }) => hue < 360)) {
        const handle = getHaloHueHandlePosition(stop.hue, placement);

        const projected =
          ((handle.x - gradient.x1) * dx + (handle.y - gradient.y1) * dy) / lengthSquared;

        expect(projected).toBeCloseTo(stop.offset, 3);
        expect(stop.color).toBe(`hsl(${stop.hue % 360} 100% 50%)`);
      }
    }
  });

  it("emits the canonical 0 instead of 360 at the arc's red end", () => {
    /* Both arc ends are the same red; consumers must see one canonical hue
       and `aria-valuenow` must stay within 0..359. */
    expect(haloAngleToHue(350, "top")).toBe(0);
    /* Pointers in the gap snap to the nearer arc end — red either way. */
    expect(haloAngleToHue(270, "right")).toBe(0);
    expect(haloAngleToHue(90, "right")).toBe(0);
  });
});

describe(HaloPicker, () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the round pad, hue smile arc, and current hex output", () => {
    render(<HaloPicker aria-label="Accent color" onChange={() => {}} value={value} />);

    const picker = screen.getByRole("group", { name: "Accent color" });

    expect(picker).toHaveAttribute("data-slot", "halo-picker");
    expect(screen.getByRole("slider", { name: "Hue" })).toHaveAttribute("aria-valuenow", "16");
    expect(screen.getByText("#d69e8a")).toBeInTheDocument();
  });

  it("reports saturation and lightness changes from the round pad", () => {
    const onChange = vi.fn<(value: HslColor) => void>();
    render(<HaloPicker aria-label="Accent color" onChange={onChange} value={value} />);

    const pad = bySlot("halo-picker-pad");
    vi.spyOn(pad, "getBoundingClientRect").mockReturnValue({
      bottom: 124,
      height: 104,
      left: 10,
      right: 114,
      toJSON: () => ({}),
      top: 20,
      width: 104,
      x: 10,
      y: 20,
    });

    fireEvent.pointerDown(pad, { clientX: 62, clientY: 72, pointerId: 1 });

    expect(onChange).toHaveBeenCalledWith({ h: 16, l: 50, s: 50 });
  });

  it("ignores non-primary pointerdown on the pad and arc", () => {
    const onChange = vi.fn<(value: HslColor) => void>();
    render(<HaloPicker aria-label="Accent color" onChange={onChange} value={value} />);

    const pad = bySlot("halo-picker-pad");
    fireEvent.pointerDown(pad, {
      button: 2,
      buttons: 2,
      clientX: 62,
      clientY: 72,
      pointerId: 1,
    });

    const arc = pad.parentElement?.querySelector("svg");

    if (!arc) {
      throw new Error("expected the hue arc svg");
    }

    fireEvent.pointerDown(arc, {
      button: 2,
      buttons: 2,
      clientX: 64,
      clientY: 120,
      pointerId: 1,
    });

    // A right-click must not commit a color.
    expect(onChange).not.toHaveBeenCalled();
  });

  it("changes hue through the range input", () => {
    const onChange = vi.fn<(value: HslColor) => void>();
    render(<HaloPicker aria-label="Accent color" onChange={onChange} value={value} />);

    fireEvent.change(screen.getByRole("slider", { name: "Hue" }), {
      target: { value: "200" },
    });

    expect(onChange).toHaveBeenCalledWith({ h: 200, l: 69, s: 48 });
  });

  it("normalizes a hue of 360 from the range input to the canonical 0", () => {
    const onChange = vi.fn<(value: HslColor) => void>();
    render(<HaloPicker aria-label="Accent color" onChange={onChange} value={value} />);

    fireEvent.change(screen.getByRole("slider", { name: "Hue" }), {
      target: { value: "360" },
    });

    expect(onChange).toHaveBeenCalledWith({ h: 0, l: 69, s: 48 });
  });

  it("exposes the pad as a focusable slider with its current value", () => {
    render(
      <HaloPicker
        aria-label="Accent color"
        onChange={vi.fn<(value: HslColor) => void>()}
        value={value}
      />,
    );

    const pad = screen.getByRole("slider", {
      name: "Saturation and lightness",
    });

    expect(pad).toHaveAttribute("tabindex", "0");
    expect(pad).toHaveAttribute("aria-valuenow", "48");
    expect(pad).toHaveAttribute("aria-valuetext", "Saturation 48%, Lightness 69%");
  });

  it("adjusts saturation and lightness from the keyboard on the pad", () => {
    const onChange = vi.fn<(value: HslColor) => void>();
    render(<HaloPicker aria-label="Accent color" onChange={onChange} value={value} />);

    const pad = screen.getByRole("slider", {
      name: "Saturation and lightness",
    });

    fireEvent.keyDown(pad, { key: "ArrowRight" });

    expect(onChange).toHaveBeenLastCalledWith({ h: 16, l: 69, s: 49 });

    fireEvent.keyDown(pad, { key: "ArrowLeft", shiftKey: true });

    expect(onChange).toHaveBeenLastCalledWith({ h: 16, l: 69, s: 38 });

    fireEvent.keyDown(pad, { key: "ArrowUp" });

    expect(onChange).toHaveBeenLastCalledWith({ h: 16, l: 70, s: 48 });

    fireEvent.keyDown(pad, { key: "ArrowDown", shiftKey: true });

    expect(onChange).toHaveBeenLastCalledWith({ h: 16, l: 59, s: 48 });
  });

  /*
   * These assert the contract rather than the outcome, deliberately.
   *
   * jsdom dispatches whatever event you ask it to, so a test that fires
   * `click` at a target proves only that the test fired it — which is exactly
   * how a pointer-capture bug shipped in scrollframe past a green suite. The
   * browser is the thing that decides where a click lands, and it is the part
   * jsdom does not model. So assert the input that decides the browser's
   * behaviour: whether focus moved, and whether capture was taken.
   *
   * Verified in a real browser on 2026-08-09: click the pad, press
   * ArrowRight, and the saturation moves. Before the focus call it did not.
   */
  it("focuses the pad on pointerdown, so the keyboard still works after a click", () => {
    render(<HaloPicker aria-label="Accent color" onChange={() => {}} value={value} />);

    const pad = bySlot("halo-picker-pad");

    expect(pad).not.toHaveFocus();

    fireEvent.pointerDown(pad, { clientX: 62, clientY: 72, pointerId: 1 });

    // `onPadPointerDown` calls preventDefault, which suppresses the
    // compatibility mousedown and with it the default action that moves focus.
    // Without an explicit focus the pad's arrow keys are unreachable by anyone
    // who arrived with a pointer.
    expect(pad).toHaveFocus();
  });

  it("focuses the hue range input on arc pointerdown, since the arc is aria-hidden", () => {
    render(<HaloPicker aria-label="Accent color" onChange={() => {}} value={value} />);

    const arc = bySlot("halo-picker-pad").parentElement?.querySelector("svg");

    if (!arc) {
      throw new Error("expected the hue arc svg");
    }

    const hueInput = screen.getByRole("slider", { name: "Hue" });

    expect(hueInput).not.toHaveFocus();

    fireEvent.pointerDown(arc, { clientX: 64, clientY: 120, pointerId: 1 });

    expect(hueInput).toHaveFocus();
  });

  it("captures the pointer on pointerdown, which closes both controls to interactive children", () => {
    render(<HaloPicker aria-label="Accent color" onChange={() => {}} value={value} />);

    const pad = bySlot("halo-picker-pad");
    const setPadCapture = vi.fn<(pointerId: number) => void>();
    Object.defineProperty(pad, "setPointerCapture", {
      configurable: true,
      value: setPadCapture,
    });

    fireEvent.pointerDown(pad, { clientX: 62, clientY: 72, pointerId: 4 });

    /*
     * Capturing this early is safe here and unsafe in a drag-scroll container,
     * and the difference is whether the element already knows the gesture is
     * its own. The pad commits a color on pointerdown, so it does.
     *
     * The price is permanent: capture retargets the rest of the gesture,
     * including the click, at the capturing element, so any interactive
     * descendant stops being activatable. Measured in a browser — a button
     * inside the pad receives pointerdown and then loses both pointerup and
     * click to the pad. The children below are decorative for that reason.
     */
    expect(setPadCapture).toHaveBeenCalledWith(4);
    expect(pad.querySelectorAll("a, button, input, select, textarea, [tabindex]")).toHaveLength(0);
  });

  it("clamps keyboard adjustments to the pad's pointer range", () => {
    const onChange = vi.fn<(value: HslColor) => void>();
    render(
      <HaloPicker aria-label="Accent color" onChange={onChange} value={{ h: 16, l: 96, s: 99 }} />,
    );

    const pad = screen.getByRole("slider", {
      name: "Saturation and lightness",
    });

    fireEvent.keyDown(pad, { key: "ArrowRight", shiftKey: true });

    expect(onChange).toHaveBeenLastCalledWith({ h: 16, l: 96, s: 100 });

    // Lightness keeps the pad's 3..97 pointer clamp.
    fireEvent.keyDown(pad, { key: "ArrowUp", shiftKey: true });

    expect(onChange).toHaveBeenLastCalledWith({ h: 16, l: 97, s: 99 });
  });

  it("moves the pad and value readout when the arc is placed on top", () => {
    render(
      <HaloPicker aria-label="Accent color" onChange={() => {}} placement="top" value={value} />,
    );

    const picker = screen.getByRole("group", { name: "Accent color" });

    expect(picker).toHaveAttribute("data-placement", "top");

    const geometry = getHaloGeometry("top");
    const pad = bySlot("halo-picker-pad");

    expect(pad.style.top).toBe(`${geometry.centerY - 52}px`);

    /* The readout follows the arc to the top: it precedes the stage. */
    const output = screen.getByText("#d69e8a");
    const stage = pad.parentElement;

    if (stage === null) {
      throw new Error("stage missing");
    }

    const position = output.compareDocumentPosition(stage);

    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeGreaterThan(0);
  });
});

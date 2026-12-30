// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import { setRegionEdge } from "./index";
import { getEdge } from "./region-math";
import type { ImageRegionEdge } from "./region-math";
import { beginRegion, readRegion } from "./region-pointer";

const press = (clientX: number, clientY: number, pointerType = "mouse") => ({
  clientX,
  clientY,
  pointerId: 1,
  pointerType,
});

const area = { h: 0.5, w: 0.5, x: 0.25, y: 0.25 };

describe("region geometry", () => {
  it("draws in reverse and uses the release position outside the photo", () => {
    const rect = new DOMRect(0, 0, 400, 300);
    const drag = beginRegion(press(360, 270), rect, null, true);
    readRegion(drag, press(140, 60));

    expect(readRegion(drag, press(-100, -10))).toStrictEqual({
      area: { h: 0.9, w: 0.9, x: 0, y: 0 },
      kind: "draw",
    });
  });

  it("maps the centred crop back into the original image", () => {
    const drag = beginRegion(press(0, 0), new DOMRect(-200, 0, 800, 400), null, true);

    expect(readRegion(drag, press(400, 400))).toStrictEqual({
      area: { h: 1, w: 0.5, x: 0.25, y: 0 },
      kind: "draw",
    });
  });

  it("moves the same area up to an edge without shrinking it", () => {
    const drag = beginRegion(press(200, 150), new DOMRect(0, 0, 400, 300), area, true);

    expect(readRegion(drag, press(500, 0))).toStrictEqual({
      area: { h: 0.5, w: 0.5, x: 0.5, y: 0 },
      kind: "move",
    });
  });

  it("resizes from the press offset and stops before crossing the anchor", () => {
    const drag = beginRegion(press(88, 65, "touch"), new DOMRect(0, 0, 400, 300), area, true);

    const result = readRegion(drag, press(410, 330, "touch"));

    expect(result.kind).toBe("resize");

    if (result.kind !== "resize") {
      throw new Error("Expected a resize");
    }

    expect(result.area.w).toBeCloseTo(0.03);
    expect(result.area.h).toBeCloseTo(0.03);
    expect(result.area.x).toBeCloseTo(0.72);
    expect(result.area.y).toBeCloseTo(0.72);
  });

  it("does not turn a drag that returns to its origin into a tap", () => {
    const drag = beginRegion(press(30, 40), new DOMRect(0, 0, 400, 300), area, true);

    readRegion(drag, press(160, 40));

    expect(readRegion(drag, press(31, 40)).kind).toBe("draw");
  });

  it("keeps a small area's centre movable", () => {
    const small = { ...area, h: 0.03, w: 0.03 };

    const drag = beginRegion(press(53, 53, "touch"), new DOMRect(0, 0, 200, 200), small, true);

    expect(readRegion(drag, press(90, 90, "touch")).kind).toBe("move");
  });

  it("clamps every keyboard edge to its allowed range", () => {
    const edges: ImageRegionEdge[] = ["Left", "Top", "Right", "Bottom"];

    for (const edge of edges) {
      const { min, max } = getEdge(area, edge);

      expect(getEdge(setRegionEdge(area, edge, -5), edge).value).toBeCloseTo(min);
      expect(getEdge(setRegionEdge(area, edge, 5), edge).value).toBeCloseTo(max);
    }
  });
});

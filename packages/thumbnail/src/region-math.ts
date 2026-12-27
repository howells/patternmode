import { clamp } from "@patternmode/system";

/** Fractions of the original image, measured from its top left. */
export interface ImagePoint {
  readonly x: number;
  readonly y: number;
}

export interface ImageRegionValue extends ImagePoint {
  readonly w: number;
  readonly h: number;
}

export type RegionCorner = "nw" | "ne" | "sw" | "se";
export type ImageRegionEdge = "Left" | "Top" | "Right" | "Bottom";
export type ImageRegionAction = "draw" | "move" | "resize" | "clear";

export const MIN_EDGE = 0.03;

export const centerOf = ({ x, y, w, h }: ImageRegionValue): ImagePoint => ({
  x: x + w / 2,
  y: y + h / 2,
});

export const drawArea = (from: ImagePoint, to: ImagePoint): ImageRegionValue => ({
  h: Math.abs(to.y - from.y),
  w: Math.abs(to.x - from.x),
  x: Math.min(from.x, to.x),
  y: Math.min(from.y, to.y),
});

export const moveArea = (area: ImageRegionValue, dx: number, dy: number): ImageRegionValue => ({
  ...area,
  x: clamp(area.x + dx, 0, 1 - area.w),
  y: clamp(area.y + dy, 0, 1 - area.h),
});

export const getEdge = ({ x, y, w, h }: ImageRegionValue, edge: ImageRegionEdge) => {
  switch (edge) {
    case "Left": {
      return { max: x + w - MIN_EDGE, min: 0, value: x };
    }
    case "Right": {
      return { max: 1, min: x + MIN_EDGE, value: x + w };
    }
    case "Top": {
      return { max: y + h - MIN_EDGE, min: 0, value: y };
    }
    case "Bottom": {
      return { max: 1, min: y + MIN_EDGE, value: y + h };
    }
    default: {
      throw new Error("Unknown region edge");
    }
  }
};

/** Move one edge to a fraction of the original image while keeping the opposite edge fixed. */
export const setRegionEdge = (
  area: ImageRegionValue,
  edge: ImageRegionEdge,
  value: number,
): ImageRegionValue => {
  const { min, max } = getEdge(area, edge);
  const at = clamp(value, min, max);
  switch (edge) {
    case "Left": {
      return { ...area, w: area.x + area.w - at, x: at };
    }
    case "Right": {
      return { ...area, w: at - area.x };
    }
    case "Top": {
      return { ...area, h: area.y + area.h - at, y: at };
    }
    case "Bottom": {
      return { ...area, h: at - area.y };
    }
    default: {
      throw new Error("Unknown region edge");
    }
  }
};

export const resizeArea = (
  area: ImageRegionValue,
  corner: RegionCorner,
  dx: number,
  dy: number,
): ImageRegionValue => {
  const horizontal = corner.endsWith("w") ? "Left" : "Right";
  const vertical = corner.startsWith("n") ? "Top" : "Bottom";
  const next = setRegionEdge(area, horizontal, getEdge(area, horizontal).value + dx);
  return setRegionEdge(next, vertical, getEdge(area, vertical).value + dy);
};

export const sameArea = (a: ImageRegionValue | null, b: ImageRegionValue) =>
  a !== null &&
  Math.abs(a.x - b.x) < 1e-10 &&
  Math.abs(a.y - b.y) < 1e-10 &&
  Math.abs(a.w - b.w) < 1e-10 &&
  Math.abs(a.h - b.h) < 1e-10;

export const containsPoint = (area: ImageRegionValue, point: ImagePoint) =>
  point.x >= area.x &&
  point.x <= area.x + area.w &&
  point.y >= area.y &&
  point.y <= area.y + area.h;

export const cornerPosition = (area: ImageRegionValue, corner: RegionCorner): ImagePoint => ({
  x: area.x + (corner.endsWith("w") ? 0 : area.w),
  y: area.y + (corner.startsWith("n") ? 0 : area.h),
});

export const corners: RegionCorner[] = ["nw", "ne", "sw", "se"];

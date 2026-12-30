import { clamp } from "@patternmode/system";

import {
  containsPoint,
  cornerPosition,
  corners,
  drawArea,
  moveArea,
  resizeArea,
} from "./region-math";
import type { ImagePoint, ImageRegionValue, RegionCorner } from "./region-math";

interface Press {
  clientX: number;
  clientY: number;
  pointerId: number;
  pointerType: string;
}

type Operation =
  | { kind: "draw" | "tap" }
  | { kind: "move"; area: ImageRegionValue }
  | { kind: "resize"; area: ImageRegionValue; corner: RegionCorner };

const position = (event: Press, rect: DOMRect): ImagePoint => ({
  x: clamp((event.clientX - rect.left) / rect.width, 0, 1),
  y: clamp((event.clientY - rect.top) / rect.height, 0, 1),
});

// Reach out from the area. Leave the middle available for moving even at
// minimum size, and take the nearest pin if targets overlap at a photo edge.
const hitCorner = (area: ImageRegionValue, point: ImagePoint, rect: DOMRect, touch: boolean) => {
  const size = touch ? 44 : 24;
  let nearest: RegionCorner | null = null;
  let distance = Number.POSITIVE_INFINITY;

  for (const corner of corners) {
    const at = cornerPosition(area, corner);
    const dx = (point.x - at.x) * rect.width * (corner.endsWith("w") ? 1 : -1);

    const dy = (point.y - at.y) * rect.height * (corner.startsWith("n") ? 1 : -1);

    const insideX = Math.min(12, (area.w * rect.width) / 3);
    const insideY = Math.min(12, (area.h * rect.height) / 3);
    const d = Math.hypot(dx, dy);

    if (
      dx >= insideX - size &&
      dx <= insideX &&
      dy >= insideY - size &&
      dy <= insideY &&
      d < distance
    ) {
      nearest = corner;
      distance = d;
    }
  }

  return nearest;
};

const operation = (
  area: ImageRegionValue | null,
  point: ImagePoint,
  rect: DOMRect,
  touch: boolean,
  drawOnTouch: boolean,
): Operation => {
  const corner = area && hitCorner(area, point, rect, touch);

  if (corner) {
    return { area, corner, kind: "resize" };
  }

  if (touch && !drawOnTouch) {
    return { kind: "tap" };
  }

  return area && containsPoint(area, point) ? { area, kind: "move" } : { kind: "draw" };
};

export const beginRegion = (
  press: Press,
  rect: DOMRect,
  area: ImageRegionValue | null,
  drawOnTouch: boolean,
) => {
  const from = position(press, rect);

  return {
    from,
    id: press.pointerId,
    moved: false,
    op: operation(area, from, rect, press.pointerType === "touch", drawOnTouch),
    rect,
    x: press.clientX,
    y: press.clientY,
  };
};

export type RegionDrag = ReturnType<typeof beginRegion>;

/** Once a press has crossed the drag threshold it cannot become a tap again. */
export const readRegion = (drag: RegionDrag, event: Press) => {
  const { from, op, rect } = drag;
  const point = position(event, rect);

  if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6) {
    return { kind: "point", point } as const;
  }

  drag.moved = true;
  const dx = point.x - from.x;
  const dy = point.y - from.y;

  switch (op.kind) {
    case "draw": {
      return { area: drawArea(from, point), kind: op.kind } as const;
    }

    case "move": {
      return { area: moveArea(op.area, dx, dy), kind: op.kind } as const;
    }

    case "resize": {
      return {
        area: resizeArea(op.area, op.corner, dx, dy),
        kind: op.kind,
      } as const;
    }

    case "tap": {
      return { kind: "ignore" } as const;
    }
  }

  throw new Error("Unknown photo gesture");
};

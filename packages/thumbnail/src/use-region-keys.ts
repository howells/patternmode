import type { KeyboardEvent } from "react";

import type { ImageRegionProps } from "./image-region";
import { centerOf, getEdge, moveArea, setRegionEdge } from "./region-math";
import type { ImageRegionValue, ImageRegionEdge } from "./region-math";
import { useRegionEdit } from "./use-region-edit";

const middle = { h: 0.5, w: 0.5, x: 0.25, y: 0.25 };

const adjust = (area: ImageRegionValue, key: string, large: boolean, edge?: ImageRegionEdge) => {
  const step = large ? 0.1 : 0.01;
  const dx = Number(key === "ArrowRight") - Number(key === "ArrowLeft");
  const dy = Number(key === "ArrowDown") - Number(key === "ArrowUp");

  if (edge === undefined) {
    return dx || dy ? moveArea(area, dx * step, dy * step) : null;
  }

  const { value, min, max } = getEdge(area, edge);

  switch (key) {
    case "Home": {
      return setRegionEdge(area, edge, min);
    }

    case "End": {
      return setRegionEdge(area, edge, max);
    }

    case "PageUp": {
      return setRegionEdge(area, edge, value + 0.1);
    }

    case "PageDown": {
      return setRegionEdge(area, edge, value - 0.1);
    }

    default: {
      return dx || dy ? setRegionEdge(area, edge, value + (dx - dy) * step) : null;
    }
  }
};

export const useRegionKeys = (props: ImageRegionProps) => {
  const { value, onCommit, onPoint } = props;
  const { cancel, current, finish, preview, show } = useRegionEdit(props);

  const activate = () => {
    if (current.current) {
      return;
    }

    if (onPoint) {
      onPoint(centerOf(value ?? middle));
    } else if (!value) {
      onCommit(middle, "draw");
    }
  };

  const clear = (event: KeyboardEvent<HTMLElement>, edge?: ImageRegionEdge) => {
    event.preventDefault();
    cancel();

    // The four edge controls disappear when the area is cleared.
    if (edge) {
      event.currentTarget.parentElement?.querySelector("button")?.focus({ preventScroll: true });
    }

    onCommit(null, "clear");
  };

  const adjustKey = (event: KeyboardEvent<HTMLElement>, edge?: ImageRegionEdge) => {
    const edit = current.current;
    const area = edit?.area ?? value;

    if (!area) {
      if (onPoint && event.key.startsWith("Arrow")) {
        event.preventDefault();
        show({ area: middle, kind: "draw" });
      }

      return;
    }

    const next = adjust(area, event.key, event.shiftKey, edge);

    if (next) {
      event.preventDefault();
      show({ area: next, kind: edit?.kind ?? (edge ? "resize" : "move") });
    }
  };

  const handlers = (edge?: ImageRegionEdge) => ({
    onBlur: () => {
      finish();
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (event.key === "Escape" && current.current) {
        event.preventDefault();
        event.stopPropagation();
        cancel();

        return;
      }

      if (event.repeat && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
      }

      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      if (event.key === "Delete" && value) {
        clear(event, edge);

        return;
      }

      adjustKey(event, edge);
    },
    onKeyUp: (event: KeyboardEvent<HTMLElement>) => {
      const edit = current.current;

      if (edit && adjust(edit.area, event.key, event.shiftKey, edge)) {
        finish();
      }
    },
  });

  return { activate, handlers, preview };
};

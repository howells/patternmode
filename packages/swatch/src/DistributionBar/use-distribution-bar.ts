import { deriveDistribution } from "@patternmode/system";
import type { KeyboardEvent, PointerEvent } from "react";
import { useRef, useState } from "react";

import { moveWeights } from "../Distribution/distribution-math";

export interface DistributionSteps {
  /** Minimum weight on either side of a divider. Defaults to 4. */
  minValue?: number;
  /** Arrow-key increment in weight units. Defaults to 1. */
  step?: number;
  /** Snap a dragged boundary to this interval, measured from the start of the bar. */
  dragStep?: number | undefined;
}

export interface UseDistributionBarOptions extends DistributionSteps {
  weights: readonly number[];
  /** Preview distinct changes, including a rollback on cancellation. */
  onChange?: (next: number[]) => void;
  /** Apply once on a changed release, key-up or blur. */
  onCommit?: (next: number[]) => void;
}

interface Edit {
  index: number;
  start: number[];
  current: number[];
  pointer: { id: number; x: number; width: number } | null;
}

const keyDelta = (key: string, total: number, step: number) => {
  switch (key) {
    case "ArrowLeft":
    case "ArrowDown": {
      return -step;
    }

    case "ArrowRight":
    case "ArrowUp": {
      return step;
    }

    case "PageDown": {
      return -10 * step;
    }

    case "PageUp": {
      return 10 * step;
    }

    case "Home": {
      return -total;
    }

    case "End": {
      return total;
    }

    default: {
      return null;
    }
  }
};

const dragFor = (edit: Edit | null, index: number, pointerId: number) =>
  edit?.pointer?.id === pointerId && edit.index === index ? edit : null;

const dragWeights = (
  edit: Edit,
  clientX: number,
  minValue: number,
  dragStep: number | undefined,
) => {
  const { pointer, index, start: initial } = edit;

  if (!pointer || pointer.width <= 0) {
    return initial;
  }

  const { total, sanitized } = deriveDistribution(initial);
  const delta = ((clientX - pointer.x) / pointer.width) * total;

  if (!delta) {
    return initial;
  }

  let amount = delta;

  if (dragStep !== undefined && dragStep > 0) {
    const edge = sanitized.slice(0, index + 1).reduce((sum, weight) => sum + weight, 0);

    amount = Math.round((edge + delta) / dragStep) * dragStep - edge;
  }

  return moveWeights(initial, index, amount, minValue);
};

/** Share the gestures when a product draws its own track, segments and divider controls. */
export const useDistributionBar = <Track extends HTMLElement = HTMLDivElement>({
  weights,
  minValue = 4,
  step = 1,
  dragStep,
  onChange,
  onCommit,
}: UseDistributionBarOptions) => {
  const trackRef = useRef<Track>(null);
  const active = useRef<Edit | null>(null);
  const [draft, setDraft] = useState<number[] | null>(null);
  const [pointerFocus, setPointerFocus] = useState<number | null>(null);
  const [keyAdjusting, setKeyAdjusting] = useState(false);

  const start = (index: number, pointer: Edit["pointer"]): Edit => {
    const initial = [...weights];
    const edit = { current: initial, index, pointer, start: initial };
    active.current = edit;
    setKeyAdjusting(pointer === null);
    setDraft(initial);

    return edit;
  };

  const preview = (edit: Edit, next: number[]) => {
    if (edit.current[edit.index] !== next[edit.index]) {
      edit.current = next;
      setDraft(next);
      onChange?.(next);
    }
  };

  const finish = (edit: Edit, cancel: boolean) => {
    active.current = null;
    setDraft(null);

    if (edit.current[edit.index] === edit.start[edit.index]) {
      return;
    }

    if (cancel) {
      onChange?.(edit.start);
    } else {
      onCommit?.(edit.current);
    }
  };

  const getHandleProps = (index: number) => {
    const cancel = (event: PointerEvent<HTMLElement>) => {
      const edit = dragFor(active.current, index, event.pointerId);

      if (edit) {
        finish(edit, true);
      }
    };

    const drag = (event: PointerEvent<HTMLElement>) => {
      const edit = dragFor(active.current, index, event.pointerId);

      if (edit) {
        preview(edit, dragWeights(edit, event.clientX, minValue, dragStep));

        if (event.type === "pointerup") {
          finish(edit, false);
        }
      }
    };

    const endKeys = () => {
      const edit = active.current;

      if (edit?.pointer === null && edit.index === index) {
        finish(edit, false);
      }
    };

    return {
      "data-pointer-focus": pointerFocus === index || undefined,
      onBlur: () => {
        setPointerFocus(null);
        endKeys();
        setKeyAdjusting(false);
      },
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        setPointerFocus(null);
        const edit = active.current;

        if (event.key === "Escape" && edit) {
          event.preventDefault();
          event.stopPropagation();
          finish(edit, true);

          return;
        }

        const delta = keyDelta(event.key, deriveDistribution([...weights]).total, step);

        if (delta === null || edit?.pointer || (edit && edit.index !== index)) {
          return;
        }

        event.preventDefault();
        const current = edit ?? start(index, null);
        preview(current, moveWeights(current.current, index, delta, minValue));
      },
      onKeyUp: (event: KeyboardEvent<HTMLElement>) => {
        if (keyDelta(event.key, 1, step) !== null) {
          endKeys();
        }
      },
      onLostPointerCapture: cancel,
      onPointerCancel: cancel,
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        if (event.button !== 0 || active.current?.pointer) {
          return;
        }

        endKeys();
        // WebKit otherwise focuses the page, so the handle never receives Escape.
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
        setPointerFocus(index);
        event.currentTarget.setPointerCapture?.(event.pointerId);
        start(index, {
          id: event.pointerId,
          width: trackRef.current?.getBoundingClientRect().width ?? 0,
          x: event.clientX,
        });
      },
      onPointerMove: drag,
      onPointerUp: drag,
    };
  };

  return {
    dragging: draft !== null && !keyAdjusting,
    getHandleProps,
    keyAdjusting,
    trackRef,
    weights: draft ?? weights,
  };
};

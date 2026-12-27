import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";

import type { ImageRegionProps } from "./image-region";
import { useRegionEdit } from "./use-region-edit";
import { beginRegion, readRegion } from "./region-pointer";
import type { RegionDrag } from "./region-pointer";

export const useRegionPointer = (props: ImageRegionProps) => {
  const { drawOnTouch = true, onPoint, value } = props;
  const { cancel: undo, finish, preview, show } = useRegionEdit(props);
  const active = useRef<RegionDrag | null>(null);
  const [pressed, setPressed] = useState(false);
  const [pointerFocus, setPointerFocus] = useState(false);

  // Keep the window listeners stable throughout the drag.
  // oxlint-disable-next-line react-doctor/react-compiler-no-manual-memoization
  const cancel = useCallback(() => {
    active.current = null;
    setPressed(false);
    undo();
  }, [undo]);

  // A second contact may be outside the photo. Give the gesture to the browser.
  useEffect(() => {
    const interrupt = (event: globalThis.PointerEvent) => {
      if (event.pointerId !== active.current?.id) {
        cancel();
      }
    };
    if (pressed) {
      window.addEventListener("pointerdown", interrupt, true);
      window.addEventListener("blur", cancel);
    }
    return () => {
      window.removeEventListener("pointerdown", interrupt, true);
      window.removeEventListener("blur", cancel);
    };
  }, [cancel, pressed]);

  const interruptPointer = (event: PointerEvent<HTMLButtonElement>) => {
    if (active.current?.id === event.pointerId) {
      cancel();
    }
  };

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || !event.isPrimary || active.current !== null) {
      return;
    }
    const button = event.currentTarget;
    const rect = button.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }
    // Prevent WebKit's following mousedown from moving focus to the page.
    event.preventDefault();
    setPointerFocus(true);
    button.focus({ preventScroll: true });
    button.setPointerCapture?.(event.pointerId);
    active.current = beginRegion(event, rect, value, drawOnTouch);
    setPressed(true);
  };

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = active.current;
    if (drag?.id !== event.pointerId) {
      return;
    }
    const result = readRegion(drag, event);
    if (result.kind !== "point" && result.kind !== "ignore") {
      show(result);
    }
  };

  const onPointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = active.current;
    if (drag?.id !== event.pointerId) {
      return;
    }
    const result = readRegion(drag, event);
    active.current = null;
    setPressed(false);
    if (result.kind === "point") {
      onPoint?.(result.point);
    } else if (result.kind !== "ignore") {
      finish(result);
    }
  };

  return {
    handlers: {
      "data-pointer-focus": pointerFocus || undefined,
      onBlurCapture: () => {
        setPointerFocus(false);
      },
      onKeyDownCapture: (event: KeyboardEvent<HTMLButtonElement>) => {
        setPointerFocus(false);
        if (active.current) {
          event.preventDefault();
          event.stopPropagation();
          if (event.key === "Escape") {
            cancel();
          }
        }
      },
      onLostPointerCapture: interruptPointer,
      onPointerCancel: interruptPointer,
      onPointerDown,
      onPointerMove,
      onPointerUp,
    },
    preview,
  };
};

import { FocusTrap } from "focus-trap-react";
import type { ReactNode, RefObject } from "react";
import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";

// Selectors matched against the focused element to detect when a layer stacked
// on top of the sheet (a nested dialog/popover) has focus, so the sheet's own
// focus trap pauses instead of yanking focus back.
const LAYERED_MODAL_SELECTORS = [
  // Base UI dialogs and floating popups (e.g. aperto, tags popover) mark the open popup with `data-open`.
  '[role="dialog"][data-open]',
  '[role="alertdialog"][data-open]',
  "[data-base-ui-focus-guard]",
  // Generic opt-out attribute for custom floating layers stacked above a sheet.
  "[data-stacksheet-layer-exempt]",
  // Third-party Radix content nested inside a sheet still emits these.
  '[role="dialog"][data-state="open"]',
  '[role="alertdialog"][data-state="open"]',
  "[data-radix-popper-content-wrapper]",
  "[data-radix-focus-guard]",
].join(", ");

const noopSubscribe = () => () => {
  // Inactive panels do not subscribe to global focus events.
};

const subscribeToFocusTarget = (onStoreChange: () => void): (() => void) => {
  const onFocusOut = () => {
    // Re-evaluate after the browser updates `document.activeElement` (e.g. when a popup unmounts).
    queueMicrotask(onStoreChange);
  };
  document.addEventListener("focusin", onStoreChange, true);
  document.addEventListener("focusout", onFocusOut, true);
  return () => {
    document.removeEventListener("focusin", onStoreChange, true);
    document.removeEventListener("focusout", onFocusOut, true);
  };
};
const getServerLayeredModalFocused = (): boolean => false;
/** The layer holding focus, if focus is in one: a dialog, popup or exempt layer. */
const focusedLayer = (panel: HTMLElement | null): Element | null => {
  if (typeof document === "undefined") {
    return null;
  }
  const target = document.activeElement;
  if (!(target instanceof Element) || target === document.body) {
    return null;
  }
  const layer = target.closest(LAYERED_MODAL_SELECTORS);
  if (layer !== null) {
    return layer;
  }
  // A Base UI or Radix floating layer rendered outside this panel (such as a
  // Popover whose Popup strips `role="dialog"` to host a combobox/listbox).
  return panel !== null && panel.contains(target) ? null : target.closest("[data-open]");
};
/**
 * Whether a layer over the Sheet has focus. The layer the Sheet was opened
 * from (`origin`, such as a dialog holding the button that opened it) is
 * beneath the Sheet, however it is marked.
 */
const isLayeredModalFocused = (panel: HTMLElement | null, origin: Element | null): boolean => {
  const layer = focusedLayer(panel);
  return layer !== null && layer !== origin;
};
const useLayeredModalFocused = (
  active: boolean,
  panelRef: RefObject<HTMLElement | null>,
  origin: Element | null,
): boolean => {
  const layered = useSyncExternalStore(
    active ? subscribeToFocusTarget : noopSubscribe,
    () => (active ? isLayeredModalFocused(panelRef.current, origin) : false),
    getServerLayeredModalFocused,
  );
  return active && layered;
};

/**
 * Where focus lands when a Panel becomes the Active Sheet: the element that
 * had focus when a Push covered it (the row that opened the next Sheet), so
 * a Pop puts focus back where the user left it; otherwise the Panel itself,
 * so screen readers announce the dialog.
 */
const getInitialFocus = (
  fallbackRef: RefObject<HTMLElement | null>,
  restoreRef: RefObject<HTMLElement | null> | undefined,
): HTMLElement | undefined => {
  const panel = fallbackRef.current;
  const restore = restoreRef?.current;
  if (panel !== null && restore?.isConnected === true && panel.contains(restore)) {
    return restore;
  }
  return panel ?? undefined;
};

/**
 * True from the first frame painted after `on` became true: a rAF runs before
 * that frame's paint, and a task queued from it runs after.
 */
const usePaintedSince = (on: boolean): boolean => {
  const [painted, setPainted] = useState(false);
  if (!on && painted) {
    setPainted(false);
  }
  useEffect(() => {
    if (!on) {
      return () => {
        // Nothing scheduled while off.
      };
    }
    let task: ReturnType<typeof setTimeout> | undefined;
    const frame = requestAnimationFrame(() => {
      task = setTimeout(() => {
        setPainted(true);
      }, 0);
    });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(task);
    };
  }, [on]);
  return on && painted;
};

export const ModalFocusTrap = ({
  enabled,
  active,
  fallbackRef,
  restoreRef,
  children,
}: {
  enabled: boolean;
  active: boolean;
  fallbackRef: RefObject<HTMLElement | null>;
  /** Last element focused inside the Panel, restored when it becomes active again */
  restoreRef?: RefObject<HTMLElement | null>;
  children: ReactNode;
}): ReactNode => {
  // The layer focus was in when the Sheet became the Active Sheet, before the
  // Sheet took it.
  const on = enabled && active;
  const [origin, setOrigin] = useState(() => focusedLayer(null));
  const [wasOn, setWasOn] = useState(on);
  if (wasOn !== on) {
    setWasOn(on);
    if (on) {
      setOrigin(focusedLayer(null));
    }
  }
  const paused = useLayeredModalFocused(on, fallbackRef, origin);
  // The trap's scan for tabbable elements reads layout, so it starts once the
  // opening frame has painted and never delays the entrance. It starts only
  // while no layer over the Sheet has focus: focus-trap-react applies
  // `paused` only when it changes, so a trap started paused would never pause
  // again. Once on, a layer pauses it; turning it off instead would wake any
  // trap beneath the Sheet.
  const painted = usePaintedSince(on);
  const [started, setStarted] = useState(false);
  if (started !== (painted && (started || !paused))) {
    setStarted(!started);
  }
  // Focus moves into the Panel in the commit that makes it the Active Sheet,
  // so the dialog is announced at once, unless the Sheet's content already
  // took it (`autoFocus`). Moving it never scrolls the page.
  useLayoutEffect(() => {
    const panel = fallbackRef.current;
    if (enabled && active && panel !== null && !panel.contains(document.activeElement)) {
      getInitialFocus(fallbackRef, restoreRef)?.focus({ preventScroll: true });
    }
  }, [enabled, active, fallbackRef, restoreRef]);
  if (!enabled) {
    return children;
  }
  return (
    <FocusTrap
      active={started}
      focusTrapOptions={{
        allowOutsideClick: true,
        delayInitialFocus: false,
        escapeDeactivates: false,
        fallbackFocus: () => {
          if (fallbackRef.current !== null) {
            return fallbackRef.current;
          }
          return document.body;
        },
        // Focus is already inside (see above), so activating the trap leaves
        // it where it is, and leaves it in a layer that opened over the Sheet
        // before the trap was ready. The trap also comes back here to pull
        // focus in when it escapes, and when such a layer closes onto the page.
        initialFocus: () => {
          const panel = fallbackRef.current;
          const current = document.activeElement;
          if (panel !== null && current instanceof HTMLElement && panel.contains(current)) {
            return current;
          }
          if (isLayeredModalFocused(panel, origin)) {
            return false;
          }
          return getInitialFocus(fallbackRef, restoreRef) ?? document.body;
        },
        preventScroll: true,
        // A covered Panel's trap deactivates on every Push. Returning focus
        // then would throw it out to the page for a frame; the renderer
        // restores focus to the opener when the whole stack closes instead.
        returnFocusOnDeactivate: false,
      }}
      paused={paused}
    >
      {children}
    </FocusTrap>
  );
};

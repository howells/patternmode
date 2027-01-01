import { FocusTrap } from "focus-trap-react";
import type { ReactNode, RefObject } from "react";
import { useCallback, useMemo, useRef, useSyncExternalStore } from "react";

// Generic opt-out attribute for custom floating layers stacked above a sheet.
const EXEMPT_LAYER_SELECTOR = "[data-stacksheet-layer-exempt]";

// Selectors matched against the focused element to detect when a layer stacked
// on top of the sheet (a nested dialog/popover) has focus, so the sheet's own
// focus trap pauses instead of yanking focus back.
const LAYERED_MODAL_SELECTORS = [
  // Base UI dialogs and floating popups (e.g. aperto, tags popover) mark the open popup with `data-open`.
  '[role="dialog"][data-open]',
  '[role="alertdialog"][data-open]',
  "[data-base-ui-focus-guard]",
  // Third-party Radix content nested inside a sheet still emits these.
  '[role="dialog"][data-state="open"]',
  '[role="alertdialog"][data-state="open"]',
  "[data-radix-popper-content-wrapper]",
  "[data-radix-focus-guard]",
].join(", ");

const noopSubscribe = () => () => {
  // Inactive panels do not subscribe to global focus events.
};

/** focus-trap-react keeps its trap on the instance, but leaves it out of its types. */
type TrapInstance = FocusTrap & { focusTrap?: { pause: () => void } | null };

/**
 * Listens on the window, ahead of the trap's own document listener, which
 * takes focus back from anything outside the Panel and stops the event there.
 */
const subscribeToFocusTarget = (onStoreChange: () => void): (() => void) => {
  const onFocusOut = () => {
    // Re-evaluate after the browser updates `document.activeElement` (e.g. when a popup unmounts).
    queueMicrotask(onStoreChange);
  };

  window.addEventListener("focusin", onStoreChange, true);
  window.addEventListener("focusout", onFocusOut, true);

  return () => {
    window.removeEventListener("focusin", onStoreChange, true);
    window.removeEventListener("focusout", onFocusOut, true);
  };
};

const getServerLayeredModalFocused = (): boolean => false;

/** The layers open when a Sheet mounts. They are beneath it, so it keeps focus from them. */
const findLayersBeneath = (): WeakSet<Element> =>
  new WeakSet(
    typeof document === "undefined"
      ? []
      : document.querySelectorAll(`${LAYERED_MODAL_SELECTORS}, [data-open]`),
  );

const isLayeredModalFocused = (panel: HTMLElement | null, beneath: WeakSet<Element>): boolean => {
  if (typeof document === "undefined") {
    return false;
  }

  const target = document.activeElement;

  if (!(target instanceof Element) || target === document.body) {
    return false;
  }

  if (target.closest(EXEMPT_LAYER_SELECTOR) !== null) {
    return true;
  }

  // Failing a known layer, a Base UI or Radix floating layer rendered outside
  // this panel (such as a Popover whose Popup strips `role="dialog"` to host a
  // combobox/listbox).
  const layer =
    target.closest(LAYERED_MODAL_SELECTORS) ??
    (panel !== null && !panel.contains(target) ? target.closest("[data-open]") : null);

  return layer !== null && !beneath.has(layer);
};

const useLayeredModalFocused = (
  active: boolean,
  panelRef: RefObject<HTMLElement | null>,
  trapRef: RefObject<TrapInstance | null>,
  beneath: WeakSet<Element>,
): boolean => {
  const subscribe = useCallback(
    (onStoreChange: () => void) =>
      subscribeToFocusTarget(() => {
        // `paused` reaches the trap a render later, after it has taken focus back.
        if (isLayeredModalFocused(panelRef.current, beneath)) {
          trapRef.current?.focusTrap?.pause();
        }

        onStoreChange();
      }),
    [beneath, panelRef, trapRef],
  );

  const layered = useSyncExternalStore(
    active ? subscribe : noopSubscribe,
    () => (active ? isLayeredModalFocused(panelRef.current, beneath) : false),
    getServerLayeredModalFocused,
  );

  return active && layered;
};

/**
 * Where focus lands when a Panel becomes the Active Sheet: the element that
 * had focus when a Push covered it (the row that opened the next Sheet), so
 * a Pop puts focus back where the user left it; otherwise the Panel itself,
 * so screen readers announce the dialog.
 *
 * The trap asks a moment after it starts or resumes, and pausing it doesn't
 * call that off. A layer that has taken focus since, such as a dialog opened
 * from a menu, keeps it.
 */
const getInitialFocus = (
  fallbackRef: RefObject<HTMLElement | null>,
  restoreRef: RefObject<HTMLElement | null> | undefined,
  beneath: WeakSet<Element>,
): HTMLElement | undefined => {
  const panel = fallbackRef.current;

  if (document.activeElement instanceof HTMLElement && isLayeredModalFocused(panel, beneath)) {
    return document.activeElement;
  }

  const restore = restoreRef?.current;

  if (panel !== null && restore?.isConnected === true && panel.contains(restore)) {
    return restore;
  }

  return panel ?? undefined;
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
  const trapRef = useRef<TrapInstance>(null);
  const beneath = useMemo(() => findLayersBeneath(), []);
  const paused = useLayeredModalFocused(enabled && active, fallbackRef, trapRef, beneath);

  if (!enabled) {
    return children;
  }

  return (
    <FocusTrap
      active={active}
      focusTrapOptions={{
        allowOutsideClick: true,
        escapeDeactivates: false,
        fallbackFocus: () => {
          if (fallbackRef.current !== null) {
            return fallbackRef.current;
          }

          return document.body;
        },
        initialFocus: () => getInitialFocus(fallbackRef, restoreRef, beneath),
        // A covered Panel's trap deactivates on every Push. Returning focus
        // then would throw it out to the page for a frame; the renderer
        // restores focus to the opener when the whole stack closes instead.
        returnFocusOnDeactivate: false,
      }}
      paused={paused}
      ref={trapRef}
    >
      {children}
    </FocusTrap>
  );
};

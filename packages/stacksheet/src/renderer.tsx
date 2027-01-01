import { usePrefersReducedMotion } from "@howells/motion/react";
import { joinClassNames } from "@patternmode/system";
import { AnimatePresence, domMax, LazyMotion, m, usePresence } from "motion/react";
import type { MotionValue } from "motion/react";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { ComponentType, CSSProperties } from "react";
import { RemoveScroll } from "react-remove-scroll";
import type { StoreApi } from "zustand";
import { useStore } from "zustand";

import { useResolvedSide } from "./media";
import { useBodyScale, useForegroundStack, useKeyboardInset } from "./renderer-effects";
import { resolveClassNames } from "./renderer-helpers";
import { SheetPanel } from "./sheet-panel";
import { useSnapState } from "./snap-state";
import type { StackMotion } from "./stack-motion";
import type { SheetStoreBundle } from "./store";
import { isComponent } from "./Store/store-args";
import type {
  CloseReason,
  ContentMap,
  ResolvedConfig,
  SheetActions,
  SheetData,
  SheetItem,
  Side,
  StacksheetClassNames,
  StacksheetLayoutProps,
  StacksheetStoreState,
} from "./types";

// CloseWatcher — ambient type for browsers that support it (Chromium 120+)
declare global {
  var CloseWatcher:
    | (new () => {
        addEventListener: (type: "close", listener: () => void) => void;
        destroy: () => void;
        removeEventListener: (type: "close", listener: () => void) => void;
      })
    | undefined;
}

// iOS Safari can keep a removed fixed overlay's layer, leaving a ghost tint;
// a layout read after the backdrop leaves makes it drop the stale layer.
const handleBackdropExitComplete = () => {
  requestAnimationFrame(() => {
    document.body.getBoundingClientRect();
  });
};

const getBackdropStyle = (
  config: ResolvedConfig,
  hasBackdropClass: boolean,
  dismissible: boolean,
): CSSProperties => {
  const style: CSSProperties = {
    // A tap on the overlay closes the stack; without this iOS and Android
    // paint their grey tap flash over the whole screen as it fades.
    WebkitTapHighlightColor: "transparent",
    cursor: config.closeOnBackdrop && dismissible ? "pointer" : undefined,
    willChange: "opacity",
    zIndex: config.zIndex,
  };

  if (!hasBackdropClass) {
    style.background = "var(--overlay, rgba(0, 0, 0, 0.15))";
  }

  return style;
};

/** Below this the overlay is invisible, and a closing stack can unmount it. */
const BACKDROP_GONE = 0.001;

/** Unmount a closing overlay even if no Panel ever reports its exit. */
const BACKDROP_EXIT_FALLBACK_MS = 1000;

/**
 * The Overlay. Its opacity is the Sheet Stack's backdrop value, so it dims in
 * step with the first Sheet's entrance, lightens as that Sheet is dragged
 * down, and fades out with its exit, on whatever curve the Sheet is moving on.
 */
const Backdrop = ({
  className,
  contained,
  elementRef,
  onClick,
  opacity,
  style,
}: {
  className: string | undefined;
  contained: boolean;
  /** Hands the overlay to the Sheet Stack, whose native animations fade it with the Panels */
  elementRef: (element: HTMLElement | null) => void;
  onClick: (() => void) | undefined;
  opacity: MotionValue<number>;
  style: CSSProperties;
}) => {
  const [isPresent, safeToRemove] = usePresence();
  useEffect(() => {
    let done = isPresent;

    const remove = () => {
      if (!done) {
        done = true;
        safeToRemove?.();
      }
    };

    const unsubscribe = opacity.on("change", (value) => {
      if (value <= BACKDROP_GONE) {
        remove();
      }
    });

    const fallback = setTimeout(remove, BACKDROP_EXIT_FALLBACK_MS);

    if (opacity.get() <= BACKDROP_GONE) {
      remove();
    }

    return () => {
      done = true;
      unsubscribe();
      clearTimeout(fallback);
    };
  }, [isPresent, opacity, safeToRemove]);

  return (
    <m.div
      className={className}
      data-stacksheet-contained={contained ? "" : undefined}
      onClick={isPresent ? onClick : undefined}
      ref={elementRef}
      style={{
        ...style,
        opacity,
        pointerEvents: isPresent ? undefined : "none",
      }}
    />
  );
};

const useSteppedStack = (stackMotion: StackMotion, prefersReducedMotion: boolean) => {
  useLayoutEffect(() => {
    stackMotion.setStepped(prefersReducedMotion);
  }, [stackMotion, prefersReducedMotion]);
};

type SheetStore<TMap extends object> = StoreApi<StacksheetStoreState<TMap> & SheetActions<TMap>>;

type SheetRendererProps<TMap extends object> = StacksheetLayoutProps & {
  classNames?: StacksheetClassNames;
  config: ResolvedConfig;
  /** The element a contained stack renders into; undefined renders over the page */
  container: HTMLElement | undefined;
  /** The stack's dismissal controls, which record why the stack closed */
  dismissal: Pick<SheetStoreBundle<TMap>, "close" | "getCloseReason" | "getOpenerElement" | "pop">;
  /** Takes over every dismissal made from the stack's own surfaces */
  onDismiss?: (reason: CloseReason) => void;
  sheets?: ContentMap<TMap>;
  /** Motion shared by this Sheet Stack's Panels and overlay */
  stackMotion: StackMotion;
  store: SheetStore<TMap>;
};

const isContentComponent = (content: unknown): content is ComponentType<SheetData> =>
  typeof content === "function";

/**
 * The component a Sheet renders: its `type` when it was opened by component,
 * otherwise the `sheets` entry its `type` names. A key missing from `sheets`
 * is a mistake in the caller, so it throws rather than render an empty Panel.
 */
const resolveContent = <TMap extends object>(
  sheets: ContentMap<TMap> | undefined,
  type: SheetItem["type"],
): ComponentType<SheetData> => {
  if (isComponent(type)) {
    return type;
  }

  const content = Object.entries(sheets ?? {}).find(([sheetType]) => sheetType === type)?.[1];

  if (!isContentComponent(content)) {
    throw new Error(
      `[stacksheet] No sheet is registered for type "${type}". Add it to the \`sheets\` prop of <StacksheetProvider>, or open the component directly.`,
    );
  }

  return content;
};

const usePanelKeyboardInset = (
  config: ResolvedConfig,
  isOpen: boolean,
  side: Side,
  contained: boolean,
) => {
  const panelWrapperRef = useRef<HTMLDivElement>(null);

  // The keyboard covers the viewport's bottom edge, which a contained stack doesn't sit on.
  const keyboardInset = useKeyboardInset(
    isOpen && side === "bottom" && config.repositionInputs && !contained,
    panelWrapperRef,
  );

  return { keyboardInset, panelWrapperRef };
};

/**
 * Focus goes back to the opener as soon as the stack closes, so keyboard and
 * screen reader users are not left on a leaving Panel, without scrolling the
 * page beneath it.
 */
const useFocusRestore = (isOpen: boolean, getOpenerElement: () => Element | null) => {
  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (!isOpen && wasOpenRef.current) {
      const el = getOpenerElement();

      if (
        el instanceof HTMLElement &&
        el.isConnected &&
        el !== document.body &&
        el.tagName !== "BODY"
      ) {
        el.focus({ preventScroll: true });
      }
    }

    wasOpenRef.current = isOpen;
  }, [getOpenerElement, isOpen]);
};

const useDismissalEffects = ({
  config,
  dismissible,
  isOpen,
  onDismiss,
  stackDepth,
}: {
  config: ResolvedConfig;
  /** Whether the top Sheet can be dismissed */
  dismissible: boolean;
  isOpen: boolean;
  /** Pop the top Sheet for an Escape or a close request. Must be stable. */
  onDismiss: () => void;
  /** Current number of open Sheets; each close consumes a CloseWatcher, so depth changes arm a fresh one. */
  stackDepth: number;
}) => {
  const acceptsDismissal = config.closeOnEscape && dismissible;

  const foreground = useForegroundStack(
    isOpen && (config.modal || acceptsDismissal),
    config.modal,
    onDismiss,
  );

  const canDismiss = foreground && acceptsDismissal;
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // An inner layer (popover, select, menu) already consumed this Escape —
      // don't also pop the sheet.
      if (e.key !== "Escape" || e.defaultPrevented) {
        return;
      }

      e.preventDefault();
      onDismiss();
    };

    if (canDismiss) {
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      if (canDismiss) {
        document.removeEventListener("keydown", handleKeyDown);
      }
    };
  }, [canDismiss, onDismiss]);
  useEffect(() => {
    const CloseWatcherConstructor = globalThis.CloseWatcher;

    // CloseWatcher cannot distinguish Escape from other close requests (e.g.
    // the Android back gesture), so gating on `closeOnEscape` conservatively
    // disables back-gesture dismissal too when Escape dismissal is turned off.
    let watcher: InstanceType<NonNullable<typeof CloseWatcherConstructor>> | undefined;

    const handleClose = () => {
      onDismiss();
    };

    if (stackDepth > 0 && canDismiss && CloseWatcherConstructor !== undefined) {
      watcher = new CloseWatcherConstructor();
      watcher.addEventListener("close", handleClose);
    }

    return () => {
      if (watcher !== undefined) {
        watcher.removeEventListener("close", handleClose);
        watcher.destroy();
      }
    };
  }, [stackDepth, canDismiss, onDismiss]);
};

/**
 * The stack's dismissals, each naming its reason. The store's own `close` and
 * `pop` are the programmatic ones. With `onDismiss` they only report it.
 */
const useDismissals = <TMap extends object>(
  store: SheetStore<TMap>,
  { close, pop }: Pick<SheetStoreBundle<TMap>, "close" | "pop">,
  onDismiss: ((reason: CloseReason) => void) | undefined,
) => {
  const latestOnDismiss = useRef(onDismiss);
  useLayoutEffect(() => {
    latestOnDismiss.current = onDismiss;
  }, [onDismiss]);

  // Keep the Escape and CloseWatcher listeners attached across renders.
  return useMemo(() => {
    const actions = store.getState();

    const dismiss = (reason: CloseReason, act: (reason: CloseReason) => void) => {
      (latestOnDismiss.current ?? act)(reason);
    };

    return {
      close: () => {
        dismiss("programmatic", actions.close);
      },
      closeFromBackdrop: () => {
        dismiss("backdrop", close);
      },
      pop: () => {
        dismiss("programmatic", actions.pop);
      },
      popFromEscape: () => {
        dismiss("escape", pop);
      },
      popFromSwipe: () => {
        dismiss("swipe", pop);
      },
    };
  }, [store, close, pop]);
};

/**
 * Root renderer component — manages the backdrop, scroll lock, snap points,
 * close reasons, focus restoration, keyboard/CloseWatcher dismissal, and
 * delegates per-panel rendering to `SheetPanel`.
 *
 * Mounted inside a Portal by `StacksheetProvider`.
 */
export const SheetRenderer = <TMap extends object>({
  store,
  config,
  sheets,
  classNames: classNamesProp,
  container,
  dismissal,
  layout,
  onDismiss,
  renderHeader,
  stackMotion,
}: SheetRendererProps<TMap>) => {
  const stack = useStore(store, (s) => s.stack);
  const isOpen = stack.length > 0;
  const side = useResolvedSide(config);
  const prefersReducedMotion = usePrefersReducedMotion();
  const classNames = resolveClassNames(classNamesProp);
  const contained = container !== undefined;

  const { activeSnapIndex, handleSnap, snapHeights } = useSnapState(
    config,
    isOpen,
    side,
    stack,
    container,
  );

  const { close, closeFromBackdrop, pop, popFromEscape, popFromSwipe } = useDismissals(
    store,
    dismissal,
    onDismiss,
  );

  const { panelWrapperRef, keyboardInset } = usePanelKeyboardInset(config, isOpen, side, contained);

  useBodyScale(config, isOpen, prefersReducedMotion);
  useFocusRestore(isOpen, dismissal.getOpenerElement);
  // The top Sheet decides: a dismissible Sheet pushed over one that is not can
  // be dismissed, and so the other way round.
  const dismissible = stack.at(-1)?.dismissible ?? config.dismissible;
  useDismissalEffects({
    config,
    dismissible,
    isOpen,
    onDismiss: popFromEscape,
    stackDepth: stack.length,
  });
  useSteppedStack(stackMotion, prefersReducedMotion);
  const isModal = config.modal;
  const showOverlay = isModal && config.showOverlay;
  const hasBackdropClass = classNames.backdrop !== "";
  const backdropStyle = getBackdropStyle(config, hasBackdropClass, dismissible);

  const handleExitComplete = () => {
    if (stack.length === 0) {
      config.onCloseComplete?.(dismissal.getCloseReason());
    }
  };

  const shouldLockScroll = isOpen && isModal && config.lockScroll;

  return (
    <LazyMotion features={domMax}>
      {showOverlay && (
        <AnimatePresence onExitComplete={handleBackdropExitComplete}>
          {isOpen && (
            <Backdrop
              className={joinClassNames("patternmode-stacksheet__backdrop", classNames.backdrop)}
              contained={contained}
              key="stacksheet-backdrop"
              onClick={config.closeOnBackdrop && dismissible ? closeFromBackdrop : undefined}
              elementRef={stackMotion.setBackdropElement}
              opacity={stackMotion.backdrop}
              style={backdropStyle}
            />
          )}
        </AnimatePresence>
      )}

      <RemoveScroll enabled={shouldLockScroll} forwardProps ref={panelWrapperRef}>
        <div
          className="patternmode-stacksheet__layer"
          data-stacksheet-contained={contained ? "" : undefined}
          style={{ zIndex: config.zIndex + 1 }}
        >
          <AnimatePresence onExitComplete={handleExitComplete}>
            {stack.map((item, index) => {
              const depth = stack.length - 1 - index;
              const isTop = depth === 0;
              const isNested = index > 0;
              const shouldRender = depth <= config.stacking.renderThreshold;

              return (
                <SheetPanel
                  activeSnapIndex={activeSnapIndex}
                  Content={resolveContent(sheets, item.type)}
                  classNames={classNames}
                  close={close}
                  config={config}
                  contained={contained}
                  depth={depth}
                  index={index}
                  isComposable={layout === "composable"}
                  isNested={isNested}
                  isTop={isTop}
                  item={item}
                  key={item.id}
                  keyboardInset={keyboardInset}
                  onSnap={handleSnap}
                  onSwipeDismiss={popFromSwipe}
                  pop={pop}
                  prefersReducedMotion={prefersReducedMotion}
                  renderHeader={renderHeader}
                  shouldRender={shouldRender}
                  side={side}
                  snapHeights={snapHeights}
                  stackMotion={stackMotion}
                />
              );
            })}
          </AnimatePresence>
        </div>
      </RemoveScroll>
    </LazyMotion>
  );
};

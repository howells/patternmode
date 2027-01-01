import type { ComponentType, ReactNode } from "react";
import type { StoreApi } from "zustand";

import type { SpringPreset } from "./springs";

// ── Close reason ────────────────────────────────

/** Why the sheet stack was closed or popped */
export type CloseReason = "escape" | "backdrop" | "swipe" | "programmatic";

// ── Snap points ─────────────────────────────────

/**
 * A snap point for bottom sheets.
 * - `number` 0-1: fraction of viewport height (e.g. 0.5 = 50vh)
 * - `number` > 1: pixel value (e.g. 300 = 300px)
 * - `string`: CSS length (e.g. "148px", "30rem")
 */
export type SnapPoint = number | string;

// ── Theming ─────────────────────────────────────

export interface StacksheetClassNames {
  /** Applied to backdrop overlay */
  backdrop?: string;
  /** Applied to each panel container */
  panel?: string;
}

export interface HeaderRenderProps {
  /** `true` when the stack has more than one sheet */
  isNested: boolean;
  /** Pop the top sheet (go back one level) */
  onBack: () => void;
  /** Close the entire sheet stack */
  onClose: () => void;
  /** Current resolved side (left/right/bottom) */
  side: Side;
}

/**
 * Height of a bottom Sheet.
 * - `full` — the standard height, 85% of the dynamic viewport (default)
 * - `fit` — as tall as its content, capped at the standard height. A change
 *   in content height while open animates.
 *
 * Side Sheets are always full height, and a Sheet with Snap Points takes its
 * heights from them.
 */
export type SheetHeight = "full" | "fit";

export interface SheetPresentationOptions {
  /** Override the dialog aria-label for this specific sheet instance. */
  ariaLabel?: string;
  /** Height of this Sheet when it is a bottom Sheet. Defaults to the stack's `height`. */
  height?: SheetHeight;
  /**
   * Whether this Sheet can be dismissed by Escape, a backdrop click or a drag.
   * Defaults to the stack's `dismissible`. `close()`, `pop()` and `remove()`
   * still work.
   */
  dismissible?: boolean;
  /** Panel width in px when this Sheet is a side Sheet. Defaults to the stack's `width`. Bottom Sheets ignore it. */
  width?: number;
}

// ── Sheet item ──────────────────────────────────

/**
 * Props a sheet's content component receives. The typed `open`, `push` and
 * `replace` overloads check each call against the content component's own props;
 * the store keeps every payload as this common shape.
 */
export type SheetData = object;

export interface SheetItem {
  /** Optional per-sheet presentation metadata */
  ariaLabel?: string;
  /** Per-sheet bottom Sheet height, when set at open/push/replace/swap */
  height?: SheetHeight;
  /** Per-sheet dismissibility, when set at open/push/replace/swap */
  dismissible?: boolean;
  /** Per-sheet side Sheet width in px, when set at open/push/replace/swap */
  width?: number;
  /** Data payload passed when opening the sheet */
  data: SheetData;
  /** Unique identifier for this sheet instance */
  id: string;
  /** A key of the `sheets` map, or the content component itself when opened by component */
  type: string | SheetContentComponent;
}

// ── Side configuration ──────────────────────────

export type Side = "left" | "right" | "bottom";

/**
 * Placement of the auto drag handle on a bottom sheet.
 * - `inside` — pill inside the top edge (default)
 * - `outside` — pill floated above the sheet, on the backdrop
 *
 * Side sheets are unaffected: their handle always sits on the interior-facing
 * edge regardless of this setting.
 */
export type HandlePosition = "inside" | "outside";

export interface ResponsiveSide {
  desktop: Side;
  mobile: Side;
}

export type SideConfig = Side | Partial<ResponsiveSide>;

// ── Visual config ───────────────────────────────

export interface StackingConfig {
  /** Pixel offset per depth level — shifts panels away from the stack edge (default: 16) */
  offsetStep: number;
  /** Opacity reduction per depth level (default: 0) */
  opacityStep: number;
  /** Border radius applied to stacked panels in px (default: 12) */
  radius: number;
  /** Max depth before content stops rendering (default: 3) */
  renderThreshold: number;
  /** Scale reduction per depth level (default: 0.04) */
  scaleStep: number;
}

export interface SpringConfig {
  /** Damping — higher = less oscillation (default: 30) */
  damping: number;
  /** Mass — higher = more momentum (default: 0.8) */
  mass: number;
  /** Stiffness — higher = snappier (default: 170) */
  stiffness: number;
}

// ── Main config ─────────────────────────────────

export interface StacksheetConfig {
  /** Default aria-label for dialog panels. Default: "Sheet dialog" */
  ariaLabel?: string;
  /** Mobile breakpoint in px. Default: 768 */
  breakpoint?: number;
  /** Close on backdrop click. Default: true */
  closeOnBackdrop?: boolean;
  /** Close on ESC key. Default: true */
  closeOnEscape?: boolean;
  /** Fraction of panel dimension to trigger close (0-1). Default: 0.25 */
  closeThreshold?: number;
  /** Allow any form of dismissal (drag, backdrop, escape). Default: true */
  dismissible?: boolean;

  // ── Drag dismissal ──────────────────────────

  /** Enable drag-driven dismissal. Default: true */
  drag?: boolean;
  /**
   * Placement of the bottom sheet's auto drag handle. Default: "inside".
   * Side sheets always place their handle on the interior-facing edge.
   */
  handle?: HandlePosition;
  /**
   * Height of bottom Sheets: `full` (85dvh) or `fit` (content height, capped
   * at 85dvh). Override per Sheet with the `height` presentation option.
   * Default: "full"
   */
  height?: SheetHeight;
  /** Lock body scroll when open. Default: true */
  lockScroll?: boolean;
  /** Maximum stack depth. Default: Infinity (unlimited) */
  maxDepth?: number;
  /** Maximum panel width as CSS value. Default: "90vw" */
  maxWidth?: string;

  // ── Modal behavior ──────────────────────────

  /** Modal mode — overlay + scroll lock + focus trap. Default: true */
  modal?: boolean;
  /**
   * Lift mobile bottom sheets above the on-screen keyboard when a field inside
   * them is focused, instead of relying on the browser's native
   * scroll-into-view. Mobile bottom sheets only. Default: true
   *
   * Note: this repositions the whole sheet; it does not scroll a focused field
   * that sits deep inside an internally-scrolling sheet body into view.
   */
  repositionInputs?: boolean;
  /** Called when the last panel's exit animation completes (stack fully closed) */
  onCloseComplete?: (reason: CloseReason) => void;
  /** Called when the top panel's entrance animation completes */
  onOpenComplete?: () => void;
  /** Called when the active snap point changes. */
  onSnapPointChange?: (index: number) => void;
  /** Scale factor applied to background (0-1). Default: 0.97 */
  scaleBackgroundAmount?: number;

  // ── Body scale effect ───────────────────────

  /** Scale down [data-stacksheet-wrapper] when sheets open. Default: false */
  shouldScaleBackground?: boolean;
  /** Show backdrop overlay when open. Default: true */
  showOverlay?: boolean;
  /** Sheet slide-from side. Default: { desktop: "right", mobile: "bottom" } */
  side?: SideConfig;
  /**
   * Initial snap point index when a bottom sheet opens. Defaults to the
   * tallest snap point. Dragging still moves between snap points; use
   * `onSnapPointChange` to observe changes.
   */
  snapPointIndex?: number;

  // ── Snap points (bottom sheets only) ────────

  /** Snap positions for bottom sheets. Numbers 0-1 = viewport fraction, >1 = px, strings = CSS lengths. */
  snapPoints?: SnapPoint[];
  /** When true, velocity can't skip intermediate snap points. Default: false */
  snapToSequentialPoints?: boolean;
  /** Spring animation parameters — preset name or custom config */
  spring?: SpringPreset | Partial<SpringConfig>;
  /** Stacking visual parameters */
  stacking?: Partial<StackingConfig>;
  /** Velocity threshold (px/ms) to trigger close. Default: 0.5 */
  velocityThreshold?: number;
  /** Panel width in px. Default: 420 */
  width?: number;
  /** Base z-index. Default: 100 */
  zIndex?: number;
}

/** Fully resolved config — all fields required */
export interface ResolvedConfig {
  ariaLabel: string;
  breakpoint: number;
  closeOnBackdrop: boolean;
  closeOnEscape: boolean;
  closeThreshold: number;
  dismissible: boolean;
  drag: boolean;
  handle: HandlePosition;
  height: SheetHeight;
  lockScroll: boolean;
  maxDepth: number;
  maxWidth: string;
  modal: boolean;
  repositionInputs: boolean;
  onCloseComplete?: (reason: CloseReason) => void;
  onOpenComplete?: () => void;
  onSnapPointChange?: (index: number) => void;
  scaleBackgroundAmount: number;
  shouldScaleBackground: boolean;
  showOverlay: boolean;
  side: ResponsiveSide;
  snapPointIndex?: number;
  snapPoints: SnapPoint[];
  snapToSequentialPoints: boolean;
  spring: SpringConfig;
  stacking: StackingConfig;
  velocityThreshold: number;
  width: number;
  zIndex: number;
}

// ── Content component types ─────────────────────

/** Component rendered inside a sheet panel — receives data as spread props */
export type SheetContentComponent<TData = SheetData> = ComponentType<
  TData extends SheetData ? TData : SheetData
>;

/** Map of sheet type → content component */
export type ContentMap<TMap extends object> = {
  [K in keyof TMap]: SheetContentComponent<TMap[K]>;
};

// ── Store state + actions ───────────────────────

/** The state the store holds. Whether the stack is open is `stack.length > 0`. */
export interface StacksheetStoreState<_TMap extends object> {
  /** Current sheet stack, ordered bottom to top */
  stack: SheetItem[];
}

/** What `useStacksheetState()` returns. */
export interface StacksheetSnapshot<TMap extends object> extends StacksheetStoreState<TMap> {
  /** Whether any sheets are currently visible */
  isOpen: boolean;
}

interface SheetStackCommand<TMap extends object> {
  <K extends Extract<keyof TMap, string>>(
    type: K,
    id: string,
    data: TMap[K],
    options?: SheetPresentationOptions,
  ): void;
  <TData extends Record<string, unknown>>(
    component: ComponentType<TData>,
    data: TData,
    options?: SheetPresentationOptions,
  ): void;
  <TData extends Record<string, unknown>>(
    component: ComponentType<TData>,
    id: string,
    data: TData,
    options?: SheetPresentationOptions,
  ): void;
}

interface SheetSetDataCommand<TMap extends object> {
  <K extends Extract<keyof TMap, string>>(type: K, id: string, data: TMap[K]): void;
  <TData extends Record<string, unknown>>(
    component: ComponentType<TData>,
    id: string,
    data: TData,
  ): void;
}

interface SheetSwapCommand<TMap extends object> {
  <K extends Extract<keyof TMap, string>>(
    type: K,
    data: TMap[K],
    options?: SheetPresentationOptions,
  ): void;
  <TData extends Record<string, unknown>>(
    component: ComponentType<TData>,
    data: TData,
    options?: SheetPresentationOptions,
  ): void;
}

export interface SheetActions<TMap extends object> {
  /** Clear entire stack */
  close: () => void;

  /** Smart: empty→open, same type on top→replace, different→push */
  navigate: SheetStackCommand<TMap>;
  /** Replace stack with a single item */
  open: SheetStackCommand<TMap>;
  /** Pop top item; close if last */
  pop: () => void;

  /** Push onto stack (replaces top at maxDepth) */
  push: SheetStackCommand<TMap>;

  /** Remove a specific sheet by id; close if last */
  remove: (id: string) => void;

  /** Swap the top item */
  replace: SheetStackCommand<TMap>;

  /** Update data on a sheet by id (no animation) */
  setData: SheetSetDataCommand<TMap>;

  /** Swap the top item's content in place (no animation) */
  swap: SheetSwapCommand<TMap>;
}

// ── Factory return type ─────────────────────────

/**
 * How Panels are laid out.
 * - Classic (default): Stacksheet draws the header and the scroll wrapper.
 *   `renderHeader` replaces the default close/back header.
 * - Composable: Sheet content builds its own chrome from `Sheet.*` parts, so
 *   there is no header to replace.
 */
export type StacksheetLayoutProps =
  | {
      layout?: "classic";
      /** Custom header renderer, in place of the default close/back header */
      renderHeader?: (props: HeaderRenderProps) => ReactNode;
    }
  | { layout: "composable"; renderHeader?: never };

export type StacksheetProviderProps<TMap extends object> = StacksheetLayoutProps & {
  /** Your application content */
  children: ReactNode;
  /** CSS class overrides for the backdrop and the panels */
  classNames?: StacksheetClassNames;
  /**
   * Render the stack inside this element instead of over the page. The
   * overlay and Sheets are then positioned absolutely within it: give it a
   * containing block (`position: relative`, or absolute/fixed) and a size.
   * Bottom Sheets take 85% of its height, fractional Snap Points resolve
   * against its height, and safe-area padding and keyboard lifting are off.
   * Scroll lock and the focus trap still follow `lockScroll` and `modal`, so
   * pair an embedded stack with `modal: false`.
   *
   * Pass `null` while the element isn't mounted yet (a callback ref's first
   * render): nothing renders until it is set. Leave it out to render into
   * `document.body`.
   */
  container?: HTMLElement | null;
  /**
   * Called instead of closing anything when someone dismisses the top Sheet:
   * Escape, a backdrop click, a swipe, or the Close, Back and handle controls
   * (reason `programmatic`). The Sheet stays open until you close it, so you
   * can ask about unsaved changes first or let a route decide. `useSheet()`
   * and the `store` still act at once.
   */
  onDismiss?: (reason: CloseReason) => void;
  /** Map of sheet type keys to content components (optional — only needed for type registry pattern) */
  sheets?: ContentMap<TMap>;
};

export interface StacksheetInstance<TMap extends object> {
  /** Provider component — wrap your app, pass sheets map */
  StacksheetProvider: ComponentType<StacksheetProviderProps<TMap>>;
  /** Raw Zustand store for advanced use */
  store: StoreApi<StacksheetStoreState<TMap> & SheetActions<TMap>>;
  /** Hook returning sheet actions */
  useSheet: () => SheetActions<TMap>;
  /** Hook returning sheet state (stack, isOpen) */
  useStacksheetState: () => StacksheetSnapshot<TMap>;
}

import { createContext, use } from "react";
import type { StoreApi } from "zustand";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";

import { resolveConfig } from "./config";
import { SheetRenderer } from "./renderer";
import { SheetPortal } from "./sheet-portal";
import { createStackMotion } from "./stack-motion";
import { createSheetStore } from "./store";
import type {
  ResolvedConfig,
  SheetActions,
  StacksheetConfig,
  StacksheetInstance,
  StacksheetProviderProps,
  StacksheetSnapshot,
  StacksheetStoreState,
} from "./types";

type StoreState<TMap extends object> = StacksheetStoreState<TMap> & SheetActions<TMap>;

/**
 * Create an isolated sheet stack instance with typed store, hooks, and provider.
 *
 * Works with both `interface` and `type` definitions:
 *
 * ```ts
 * // Using an interface
 * interface SheetDataMap {
 *   "bucket-create": { onCreated?: (b: Bucket) => void };
 *   "bucket-edit": { bucket: Bucket };
 * }
 *
 * // Using a type alias
 * type SheetDataMap = {
 *   "bucket-create": { onCreated?: (b: Bucket) => void };
 *   "bucket-edit": { bucket: Bucket };
 * };
 *
 * const { StacksheetProvider, useSheet, useStacksheetState } =
 *   createStacksheet<SheetDataMap>();
 * ```
 *
 * Sheet content components receive their data as **spread props**:
 * ```ts
 * // Data map defines: "bucket-edit": { bucket: Bucket }
 * // Component receives:  ({ bucket }: { bucket: Bucket }) => JSX.Element
 * ```
 *
 * Use `useSheetPanel()` inside content components to access `close()` and `back()`.
 */
export const createStacksheet = <TMap extends object>(
  config?: StacksheetConfig,
): StacksheetInstance<TMap> => {
  const resolved = resolveConfig(config);
  const { store, ...dismissal } = createSheetStore<TMap>(resolved);
  // Like the store, one per instance: the Panels' shared depth and overlay motion.
  const stackMotion = createStackMotion();

  // Context for the store — allows multiple instances
  const StoreContext = createContext<{
    store: StoreApi<StoreState<TMap>>;
    config: ResolvedConfig;
  } | null>(null);

  const useStoreContext = () => {
    const ctx = use(StoreContext);

    if (!ctx) {
      throw new Error("useSheet/useStacksheetState must be used within <StacksheetProvider>");
    }

    return ctx;
  };

  // ── Provider ────────────────────────────────
  // Built once per instance and frozen, so every render hands consumers the same object.
  const providerValue = Object.freeze({ config: resolved, store });
  const initialState = store.getState();

  const stableActions: SheetActions<TMap> = Object.freeze({
    close: initialState.close,
    navigate: initialState.navigate,
    open: initialState.open,
    pop: initialState.pop,
    push: initialState.push,
    remove: initialState.remove,
    replace: initialState.replace,
    setData: initialState.setData,
    swap: initialState.swap,
  });

  const StacksheetProvider = ({
    children,
    container,
    ...rendererProps
  }: StacksheetProviderProps<TMap>) => (
    <StoreContext.Provider value={providerValue}>
      {children}
      <SheetPortal container={container}>
        <SheetRenderer<TMap>
          {...rendererProps}
          config={resolved}
          container={container ?? undefined}
          dismissal={dismissal}
          stackMotion={stackMotion}
          store={store}
        />
      </SheetPortal>
    </StoreContext.Provider>
  );

  // ── Hooks ───────────────────────────────────
  const useSheet = (): SheetActions<TMap> => {
    useStoreContext();

    return stableActions;
  };

  const useStacksheetState = (): StacksheetSnapshot<TMap> => {
    const { store: s } = useStoreContext();

    return useStore(
      s,
      useShallow((state) => ({
        isOpen: state.stack.length > 0,
        stack: state.stack,
      })),
    );
  };

  return { StacksheetProvider, store, useSheet, useStacksheetState };
};

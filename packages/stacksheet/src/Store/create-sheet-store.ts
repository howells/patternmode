import { createStore } from "zustand";
import type { StoreApi } from "zustand";

import type { CloseReason, ResolvedConfig, SheetItem } from "../types";
import {
  getStringArg,
  isComponent,
  resolveArgs,
  resolvePresentationOptions,
  toSheetData,
  warnInlineComponent,
} from "./store-args";
import type { ResolvedItem, SheetArg, SheetStoreBundle, StoreState } from "./store-types";

const createItem = ({
  type,
  id,
  data,
  ariaLabel,
  dismissible,
  height,
  width,
}: ResolvedItem): SheetItem => {
  const item: SheetItem = { ariaLabel, data, id, type };

  // Only set when asked for, so items stay as they were for every other Sheet.
  if (height !== undefined) {
    item.height = height;
  }

  if (dismissible !== undefined) {
    item.dismissible = dismissible;
  }

  if (width !== undefined) {
    item.width = width;
  }

  return item;
};

type NextStack = (stack: SheetItem[]) => SheetItem[];

/**
 * Writes the next stack. Returning the same array writes nothing. `reason` is
 * recorded only when the write empties a stack that held Sheets, so it always
 * names the dismissal that closed the stack.
 */
type WriteStack = (toNextStack: NextStack, reason?: CloseReason) => void;

const createWriteStack =
  <TMap extends object>(
    setState: StoreApi<StoreState<TMap>>["setState"],
    recordCloseReason: (reason: CloseReason) => void,
    recordOpenerElement: (element: Element | null) => void,
  ): WriteStack =>
  (toNextStack, reason = "programmatic") => {
    setState((state) => {
      const stack = toNextStack(state.stack);

      if (stack === state.stack) {
        return state;
      }

      if (state.stack.length === 0 && stack.length > 0 && typeof document !== "undefined") {
        recordOpenerElement(document.activeElement);
      }

      if (stack.length === 0) {
        recordCloseReason(reason);
      }

      return { stack };
    });
  };

const withoutTop = (stack: SheetItem[]): SheetItem[] => stack.slice(0, -1);

const cleared: NextStack = (stack) => (stack.length === 0 ? stack : []);

const popped: NextStack = (stack) => (stack.length === 0 ? stack : withoutTop(stack));

const replacedWith =
  (item: SheetItem): NextStack =>
  (stack) => [...withoutTop(stack), item];

const pushedWith =
  (item: SheetItem, maxDepth: number): NextStack =>
  (stack) =>
    Number.isFinite(maxDepth) && stack.length >= maxDepth
      ? [...withoutTop(stack), item]
      : [...stack, item];

const removed =
  (id: string): NextStack =>
  (stack) => {
    const next = stack.filter((item) => item.id !== id);

    return next.length === stack.length ? stack : next;
  };

const withData =
  ({ id, data }: Pick<ResolvedItem, "data" | "id">): NextStack =>
  (stack) => {
    const index = stack.findIndex((item) => item.id === id);
    const existing = stack[index];

    if (existing === undefined) {
      return stack;
    }

    const updated = [...stack];
    updated[index] = { ...existing, data };

    return updated;
  };

/** The top Sheet with new content: same id, so it does not animate. */
const swappedTo =
  (type: SheetItem["type"], dataArg: SheetArg, optionsArg: SheetArg): NextStack =>
  (stack) => {
    const top = stack.at(-1);

    if (top === undefined) {
      return stack;
    }

    const presentation = resolvePresentationOptions(optionsArg);

    const swapped: SheetItem = {
      ariaLabel: presentation?.ariaLabel ?? top.ariaLabel,
      data: toSheetData(dataArg),
      id: top.id,
      type,
    };

    const height = presentation?.height ?? top.height;

    if (height !== undefined) {
      swapped.height = height;
    }

    const dismissible = presentation?.dismissible ?? top.dismissible;

    if (dismissible !== undefined) {
      swapped.dismissible = dismissible;
    }

    const width = presentation?.width ?? top.width;

    if (width !== undefined) {
      swapped.width = width;
    }

    return [...withoutTop(stack), swapped];
  };

const createActions = <TMap extends object>({
  config,
  getStack,
  warnedNames,
  write,
}: {
  config: ResolvedConfig;
  getStack: () => SheetItem[];
  warnedNames: Set<string>;
  write: WriteStack;
}): StoreState<TMap> => {
  const warn = (first: SheetArg) => {
    if (isComponent(first)) {
      warnInlineComponent(first, getStack(), warnedNames);
    }
  };

  const resolve = (first: SheetArg, second: SheetArg, third: SheetArg, fourth?: SheetArg) => {
    warn(first);

    return createItem(resolveArgs(first, second, third, fourth));
  };

  return {
    close: () => {
      write(cleared);
    },
    navigate: (first: SheetArg, second?: SheetArg, third?: SheetArg, fourth?: SheetArg) => {
      const item = resolve(first, second, third, fourth);
      const isSameType = getStack().at(-1)?.type === item.type;
      write(isSameType ? replacedWith(item) : pushedWith(item, config.maxDepth));
    },
    open: (first: SheetArg, second?: SheetArg, third?: SheetArg, fourth?: SheetArg) => {
      const item = resolve(first, second, third, fourth);
      write(() => [item]);
    },
    pop: () => {
      write(popped);
    },
    push: (first: SheetArg, second?: SheetArg, third?: SheetArg, fourth?: SheetArg) => {
      write(pushedWith(resolve(first, second, third, fourth), config.maxDepth));
    },
    remove: (id) => {
      write(removed(id));
    },
    replace: (first: SheetArg, second?: SheetArg, third?: SheetArg, fourth?: SheetArg) => {
      write(replacedWith(resolve(first, second, third, fourth)));
    },
    setData: (first: SheetArg, second?: SheetArg, third?: SheetArg) => {
      write(withData(resolveArgs(first, second, third)));
    },
    stack: [],
    swap: (first: SheetArg, second?: SheetArg, third?: SheetArg) => {
      warn(first);

      const type = isComponent(first) ? first : getStringArg(first, "sheet type");

      write(swappedTo(type, second, third));
    },
  };
};

/**
 * Create an isolated Zustand store for a sheet stack instance.
 *
 * A Sheet's `type` is either a key of the `sheets` map or the content
 * component itself, so two Sheets are the same type when their `type`s are
 * identical.
 */
export const createSheetStore = <TMap extends object>(
  config: ResolvedConfig,
): SheetStoreBundle<TMap> => {
  // Component names already warned about (avoid log spam), per instance.
  const warnedNames = new Set<string>();
  let closeReason: CloseReason = "programmatic";
  let openerElement: Element | null = null;

  const recordCloseReason = (reason: CloseReason) => {
    closeReason = reason;
  };

  const recordOpenerElement = (element: Element | null) => {
    openerElement = element;
  };

  const store = createStore<StoreState<TMap>>()((set, get) =>
    createActions<TMap>({
      config,
      getStack: () => get().stack,
      warnedNames,
      write: createWriteStack<TMap>(set, recordCloseReason, recordOpenerElement),
    }),
  );

  const write = createWriteStack<TMap>(store.setState, recordCloseReason, recordOpenerElement);

  return {
    close: (reason) => {
      write(cleared, reason);
    },
    getCloseReason: () => closeReason,
    getOpenerElement: () => openerElement,
    pop: (reason) => {
      write(popped, reason);
    },
    store,
  };
};

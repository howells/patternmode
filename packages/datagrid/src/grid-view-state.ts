"use client";
"use no memo";
// oxlint-disable react-doctor/react-compiler-no-manual-memoization -- "use no memo" opts out of React Compiler for TanStack Table state stability, so manual useMemo is load-bearing

import { functionalUpdate } from "@tanstack/react-table";
import type {
  ColumnFiltersState,
  ColumnOrderState,
  ColumnVisibilityState,
  PaginationState,
  SortingState,
  Updater,
} from "@tanstack/react-table";
import { useMemo, useRef, useState } from "react";

import {
  EMPTY_GRID_PARAMS,
  parseColumnsParam,
  parseFiltersParam,
  parseSortingParam,
  serializeGridState,
} from "./state";
import type { GridAddress, GridAddressParams, GridQueryState } from "./types";

export interface ManagedGridState {
  columnFilters: ColumnFiltersState;
  columnOrder: ColumnOrderState;
  columnVisibility: ColumnVisibilityState;
  globalFilter: string;
  pagination: PaginationState;
  sorting: SortingState;
}

interface PendingBatch {
  renderState: ManagedGridState;
  state: ManagedGridState;
  visibilityForUrl: ColumnVisibilityState;
}

const mergeVisibility = (
  starting: ColumnVisibilityState,
  override: ColumnVisibilityState,
  nonHideableIds: ReadonlySet<string>,
): ColumnVisibilityState => {
  const merged: ColumnVisibilityState = { ...starting, ...override };

  for (const id of nonHideableIds) {
    if (merged[id] === false) {
      merged[id] = true;
    }
  }

  return merged;
};

const toQueryState = (state: ManagedGridState): GridQueryState => ({
  columnFilters: state.columnFilters,
  globalFilter: state.globalFilter,
  pagination: state.pagination,
  sorting: state.sorting,
});

const applyPatch = (
  current: ManagedGridState,
  patch: Partial<ManagedGridState>,
  resetsPage: boolean,
): ManagedGridState => {
  const next: ManagedGridState = { ...current, ...patch };

  if (resetsPage) {
    next.pagination = { pageIndex: 0, pageSize: current.pagination.pageSize };
  }

  return next;
};

const useParsedUrlState = ({
  defaultColumnFilters,
  defaultSorting,
  displayColumnIds,
  filterOnlyIds,
  filterableColumnIds,
  initialPageSize,
  maxPageSize,
  nonHideableIds,
  urlParams,
}: {
  defaultColumnFilters: ColumnFiltersState;
  defaultSorting: SortingState;
  displayColumnIds: readonly string[];
  filterOnlyIds: ReadonlySet<string>;
  filterableColumnIds: readonly string[];
  initialPageSize: number;
  maxPageSize: number;
  nonHideableIds: ReadonlySet<string>;
  urlParams: GridAddressParams;
}) => {
  const filters = useMemo(
    () =>
      parseFiltersParam(
        urlParams.filters,
        filterableColumnIds,
        defaultColumnFilters,
        filterOnlyIds,
      ),
    [defaultColumnFilters, filterOnlyIds, filterableColumnIds, urlParams.filters],
  );
  const columns = useMemo(
    () => parseColumnsParam(urlParams.cols, displayColumnIds, nonHideableIds),
    [displayColumnIds, nonHideableIds, urlParams.cols],
  );
  const sorting = useMemo(
    () => parseSortingParam(urlParams.sort, displayColumnIds, defaultSorting),
    [defaultSorting, displayColumnIds, urlParams.sort],
  );
  const pagination = useMemo(
    () => ({
      pageIndex: Math.max(0, urlParams.page - 1),
      pageSize: Math.min(urlParams.pageSize ?? initialPageSize, maxPageSize),
    }),
    [initialPageSize, maxPageSize, urlParams.page, urlParams.pageSize],
  );

  return { columns, filters, pagination, sorting };
};

interface GridViewStateOptions {
  address: GridAddress | null;
  defaultColumnFilters: ColumnFiltersState;
  defaultSorting: SortingState;
  displayColumnIds: readonly string[];
  filterOnlyIds: ReadonlySet<string>;
  filterableColumnIds: readonly string[];
  initialPageSize: number;
  maxPageSize: number;
  nonHideableIds: ReadonlySet<string>;
  onQueryChange?: ((query: GridQueryState) => void) | undefined;
  startingVisibility: ColumnVisibilityState;
}

const writeBatchToAddress = (
  options: GridViewStateOptions,
  nextState: ManagedGridState,
  nextUrlVisibility: ColumnVisibilityState,
  history: "push" | "replace",
) => {
  options.address?.write(
    serializeGridState({
      ...nextState,
      columnIds: options.displayColumnIds,
      columnVisibility: nextUrlVisibility,
      defaultColumnFilters: options.defaultColumnFilters,
      defaultPageSize: options.initialPageSize,
      defaultSorting: options.defaultSorting,
      maxPageSize: options.maxPageSize,
      nonHideableIds: options.nonHideableIds,
    }),
    { history },
  );
};

const initialGridState = (options: GridViewStateOptions): ManagedGridState => ({
  columnFilters: options.defaultColumnFilters,
  columnOrder: [],
  columnVisibility: {},
  globalFilter: "",
  pagination: { pageIndex: 0, pageSize: Math.min(options.initialPageSize, options.maxPageSize) },
  sorting: options.defaultSorting,
});

/**
 * Manages the grid's view state (either local or URL-backed). Supports atomic
 * multi-key patches and batches synchronous setters fired in the same event
 * handler without reading or mutating refs during render.
 */
export const useGridViewState = (options: GridViewStateOptions) => {
  const { address, defaultColumnFilters, defaultSorting, displayColumnIds, filterOnlyIds } =
    options;
  const { filterableColumnIds, initialPageSize, maxPageSize, nonHideableIds, startingVisibility } =
    options;
  const isLocal = address === null;
  const urlParams = address?.params ?? EMPTY_GRID_PARAMS;

  const [local, setLocal] = useState(() => initialGridState(options));

  const url = useParsedUrlState({
    defaultColumnFilters,
    defaultSorting,
    displayColumnIds,
    filterOnlyIds,
    filterableColumnIds,
    initialPageSize,
    maxPageSize,
    nonHideableIds,
    urlParams,
  });

  const rawOverrideVisibility = isLocal ? local.columnVisibility : url.columns.columnVisibility;
  const activeVisibility = useMemo(
    () => mergeVisibility(startingVisibility, rawOverrideVisibility, nonHideableIds),
    [nonHideableIds, rawOverrideVisibility, startingVisibility],
  );
  const state = useMemo<ManagedGridState>(
    () =>
      isLocal
        ? { ...local, columnVisibility: activeVisibility }
        : {
            columnFilters: url.filters,
            columnOrder: url.columns.columnOrder,
            columnVisibility: activeVisibility,
            globalFilter: urlParams.q,
            pagination: url.pagination,
            sorting: url.sorting,
          },
    [
      activeVisibility,
      isLocal,
      local,
      url.columns.columnOrder,
      url.filters,
      url.pagination,
      url.sorting,
      urlParams.q,
    ],
  );
  const batchRef = useRef<PendingBatch | null>(null);

  const commitPatch = (
    patch: Partial<ManagedGridState>,
    commitOptions: { history?: "push" | "replace"; isQueryKey: boolean; resetsPage?: boolean },
  ) => {
    const resetsPage = commitOptions.resetsPage ?? false;
    const existing = batchRef.current;
    const batch =
      existing !== null && existing.renderState === state
        ? existing
        : { renderState: state, state, visibilityForUrl: rawOverrideVisibility };
    const nextState = applyPatch(batch.state, patch, resetsPage);
    const nextUrlVisibility = patch.columnVisibility ?? batch.visibilityForUrl;

    batchRef.current = {
      renderState: state,
      state: nextState,
      visibilityForUrl: nextUrlVisibility,
    };

    if (commitOptions.isQueryKey) {
      options.onQueryChange?.(toQueryState(nextState));
    }

    if (isLocal) {
      setLocal((current) => applyPatch(current, patch, resetsPage));
      return;
    }

    writeBatchToAddress(options, nextState, nextUrlVisibility, commitOptions.history ?? "replace");
  };

  const currentState = () => {
    const batch = batchRef.current;
    return batch !== null && batch.renderState === state ? batch.state : state;
  };

  const commitKey = <K extends keyof ManagedGridState>(
    key: K,
    updater: Updater<ManagedGridState[K]>,
    commitOptions: { history?: "push" | "replace"; isQueryKey: boolean; resetsPage?: boolean },
  ) => {
    commitPatch({ [key]: functionalUpdate(updater, currentState()[key]) }, commitOptions);
  };

  return {
    commitPatch,
    handlers: {
      onColumnFiltersChange: (u: Updater<ColumnFiltersState>) => {
        // A closing editor prunes incomplete filters after the final keystroke.
        // TanStack returns a new array even when every filter survived.
        const current = currentState().columnFilters;
        const next = functionalUpdate(u, current);
        if (next.length === current.length && next.every((filter, i) => filter === current[i])) {
          return;
        }
        commitPatch({ columnFilters: next }, { isQueryKey: true, resetsPage: true });
      },
      onColumnOrderChange: (u: Updater<ColumnOrderState>) => {
        commitKey("columnOrder", u, { isQueryKey: false });
      },
      onColumnVisibilityChange: (u: Updater<ColumnVisibilityState>) => {
        commitKey("columnVisibility", u, { isQueryKey: false });
      },
      onGlobalFilterChange: (u: Updater<string>) => {
        commitKey("globalFilter", u, { isQueryKey: true, resetsPage: true });
      },
      onPaginationChange: (u: Updater<PaginationState>) => {
        commitKey("pagination", u, { history: "push", isQueryKey: true });
      },
      onSortingChange: (u: Updater<SortingState>) => {
        commitKey("sorting", u, { isQueryKey: true, resetsPage: true });
      },
    },
    state,
  };
};

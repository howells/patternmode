"use client";
"use no memo";
// oxlint-disable react-doctor/react-compiler-no-manual-memoization -- "use no memo" opts out of React Compiler for TanStack Table column identity, so manual useMemo is load-bearing

import type { RowData } from "@tanstack/react-table";
import type { RefObject } from "react";
import { useMemo } from "react";

import type { DataGridColumnDef } from "./features";
import { SELECTION_COLUMN_ID, createSelectionColumn } from "./selection-column";
import { columnIdFromDef, normalizePinSide, parsePxWidth } from "./state";

const subColumns = <TData extends RowData>(
  column: DataGridColumnDef<TData>,
): readonly DataGridColumnDef<TData>[] | undefined =>
  "columns" in column && column.columns !== undefined ? column.columns : undefined;

const leafColumns = <TData extends RowData>(
  columns: readonly DataGridColumnDef<TData>[],
): DataGridColumnDef<TData>[] =>
  columns.flatMap((column) => {
    const children = subColumns(column);

    return children === undefined ? [column] : leafColumns(children);
  });

const applySizing = <TData extends RowData>(
  target: DataGridColumnDef<TData>,
  source: DataGridColumnDef<TData>,
): DataGridColumnDef<TData> => {
  const size = source.size ?? parsePxWidth(source.meta?.width);
  const minSize = source.minSize ?? parsePxWidth(source.meta?.minWidth);
  const maxSize = source.maxSize ?? parsePxWidth(source.meta?.maxWidth);

  if (size !== undefined) {
    target.size = size;
  }

  if (minSize !== undefined) {
    target.minSize = minSize;
  }

  if (maxSize !== undefined) {
    target.maxSize = maxSize;
  }

  return target;
};

const gridColumn = <TData extends RowData>(
  column: DataGridColumnDef<TData>,
): DataGridColumnDef<TData> => {
  const children = subColumns(column);

  if (children !== undefined) {
    return { ...column, columns: children.map((child) => gridColumn(child)) };
  }

  const filterFn = column.filterFn ?? "rule";

  if (column.meta?.filterOnly === true) {
    return applySizing({ ...column, enableHiding: false, enableSorting: false, filterFn }, column);
  }

  return applySizing({ ...column, filterFn }, column);
};

const extractColumnFlags = <TData extends RowData>(
  leaves: readonly DataGridColumnDef<TData>[],
  hasSelection: boolean,
) => {
  const displayColumnIds: string[] = [];
  const filterableColumnIds: string[] = [];
  const phoneHidden: Record<string, false> = {};
  const filterOnly: Record<string, false> = {};
  const filterOnlyIds = new Set<string>();
  const explicitNonHideableIds = new Set<string>();
  const start: string[] = hasSelection ? [SELECTION_COLUMN_ID] : [];
  const end: string[] = [];

  for (const column of leaves) {
    const id = columnIdFromDef(column);

    if (id === undefined || id === SELECTION_COLUMN_ID) {
      continue;
    }

    filterableColumnIds.push(id);

    if (column.meta?.filterOnly === true) {
      filterOnly[id] = false;
      filterOnlyIds.add(id);
      continue;
    }

    displayColumnIds.push(id);

    if (column.meta?.hideOnPhone === true) {
      phoneHidden[id] = false;
    }

    if (column.enableHiding === false) {
      explicitNonHideableIds.add(id);
    }

    const side = normalizePinSide(column.meta?.pinned);

    if (side === "start") {
      start.push(id);
    } else if (side === "end") {
      end.push(id);
    }
  }

  return {
    displayColumnIds,
    explicitNonHideableIds,
    filterOnly,
    filterOnlyIds,
    filterableColumnIds,
    initialPinned: { end, start },
    phoneHidden,
  };
};

/** Normalises user columns, injects the optional selection column, and extracts grid column flags. */
export const useColumnFlags = <TData extends RowData>(
  columns: DataGridColumnDef<TData>[],
  selectable: boolean,
  lastSelectedIdRef: RefObject<string | null>,
) => {
  const selectionColumn = useMemo(
    () => (selectable ? createSelectionColumn<TData>(lastSelectedIdRef) : null),
    [lastSelectedIdRef, selectable],
  );

  const gridColumns = useMemo(() => {
    const normalized = columns.map(gridColumn);

    return selectionColumn === null ? normalized : [selectionColumn, ...normalized];
  }, [columns, selectionColumn]);

  const extracted = useMemo(
    () => extractColumnFlags(leafColumns(gridColumns), selectionColumn !== null),
    [gridColumns, selectionColumn],
  );

  return {
    ...extracted,
    gridColumns,
  };
};

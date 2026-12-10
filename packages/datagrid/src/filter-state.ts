"use no memo";
// oxlint-disable react-doctor/react-compiler-no-manual-memoization -- "use no memo" opts out of React Compiler for TanStack Table reads, so manual useMemo is load-bearing

import { initialRule } from "@patternmode/filters";
import type { FilterKind, FilterSpec } from "@patternmode/filters";
import type { RowData } from "@tanstack/react-table";
import { useMemo } from "react";

import type { DataGridColumn, DataGridTableInstance } from "./features";
import { filterSpecOf, inferKindFromRows } from "./fields";

/** Adds a filter on a column, or returns to the one it has, and opens it. */
export const startFilter = <TData extends RowData>(
  column: DataGridColumn<TData>,
  spec: FilterSpec,
  open: (columnId: string) => void,
) => {
  if (column.getFilterValue() === undefined) {
    column.setFilterValue(initialRule(spec.kind));
  }

  open(column.id);
};

/**
 * Every filterable column's spec, keyed by column ID. Inferred kinds are cached
 * against `coreRows` and `columns`, while option counts refresh via TanStack's
 * faceted unique values when active filters change.
 */
export const useFilterSpecs = <TData extends RowData>(
  table: DataGridTableInstance<TData>,
): ReadonlyMap<string, FilterSpec> => {
  const coreRows = table.getCoreRowModel().flatRows;
  const columns = table.getAllLeafColumns();

  const inferredKinds = useMemo(() => {
    const kinds = new Map<string, FilterKind | null>();

    for (const column of columns) {
      if (
        column.columnDef.meta?.filter === undefined &&
        column.columnDef.meta?.filterOnly !== true &&
        column.getCanFilter()
      ) {
        kinds.set(column.id, inferKindFromRows(coreRows, column.id));
      }
    }

    return kinds;
  }, [columns, coreRows]);

  const specs = new Map<string, FilterSpec>();

  for (const column of columns) {
    const spec = filterSpecOf(coreRows, column, inferredKinds.get(column.id));

    if (spec !== null) {
      specs.set(column.id, spec);
    }
  }

  return specs;
};

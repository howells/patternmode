"use client";

"use no memo";

import { ToolbarControl } from "@patternmode/filters";
import { flexRender } from "@tanstack/react-table";
import type { RowData } from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ChevronRight, RotateCcw } from "lucide-react";
import type { MouseEvent, ReactNode, RefObject } from "react";
import { useId } from "react";

import { getCellProps } from "./cell-props";
import type { DataGridColumn, DataGridRow } from "./features";
import { SELECTION_COLUMN_ID } from "./selection-column";
import type { DataGridSectionRender } from "./types";

const INTERACTIVE_SELECTOR =
  'a,button,input,select,textarea,[role="checkbox"],[role="button"],[role="menuitem"]';

const isModifiedClick = (event: MouseEvent): boolean =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;

const hasTextSelection = (): boolean => {
  const selection = typeof window === "undefined" ? null : window.getSelection();

  return selection !== null && !selection.isCollapsed && selection.toString().length > 0;
};

const isInteractiveTarget = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest(INTERACTIVE_SELECTOR) !== null;

const SectionRow = <TData extends RowData>({
  dataIndex,
  heading,
  measureRef,
  row,
  rowIndex,
  span,
}: {
  dataIndex?: number | undefined;
  heading: ReactNode;
  measureRef?: ((node: HTMLTableRowElement | null) => void) | undefined;
  row: DataGridRow<TData>;
  rowIndex?: number | undefined;
  span: number;
}) => {
  const headingId = useId();
  const folds = row.getCanExpand();
  const expanded = row.getIsExpanded();

  return (
    <tr
      aria-rowindex={rowIndex}
      className="patternmode-datagrid__section-row"
      data-depth={row.depth}
      data-index={dataIndex}
      ref={measureRef}
    >
      <td className="patternmode-datagrid__section-cell" colSpan={span}>
        <div className="patternmode-datagrid__section-inner">
          {folds ? (
            <button
              aria-expanded={expanded}
              aria-labelledby={headingId}
              className="patternmode-datagrid__fold-btn"
              onClick={row.getToggleExpandedHandler()}
              type="button"
            >
              <ChevronRight
                aria-hidden="true"
                className="patternmode-datagrid__fold-icon"
                data-expanded={expanded ? "" : undefined}
              />
            </button>
          ) : null}
          <span className="patternmode-datagrid__section-heading" id={headingId}>
            {heading}
          </span>
        </div>
      </td>
    </tr>
  );
};

const DataRow = <TData extends RowData>({
  dataIndex,
  fixed,
  href,
  measureRef,
  onNavigate,
  row,
  rowIndex,
}: {
  dataIndex?: number | undefined;
  fixed: boolean;
  href: string | null | undefined;
  measureRef?: ((node: HTMLTableRowElement | null) => void) | undefined;
  onNavigate?: ((href: string) => void) | undefined;
  row: DataGridRow<TData>;
  rowIndex?: number | undefined;
}) => {
  const opens = href !== undefined && href !== null && href !== "";
  const cells = row.getVisibleCells();

  const linkCellIndex = opens
    ? cells.findIndex((cell) => cell.column.id !== SELECTION_COLUMN_ID)
    : -1;

  const selected = row.getIsSelected();

  return (
    <tr
      aria-rowindex={rowIndex}
      aria-selected={row.getCanSelect() ? selected : undefined}
      className="patternmode-datagrid__row"
      data-clickable={opens ? "" : undefined}
      data-index={dataIndex}
      data-selected={selected ? "" : undefined}
      onClick={
        opens
          ? (event) => {
              if (
                event.defaultPrevented ||
                isModifiedClick(event) ||
                isInteractiveTarget(event.target) ||
                hasTextSelection()
              ) {
                return;
              }

              if (onNavigate !== undefined) {
                onNavigate(href);

                return;
              }

              const link = event.currentTarget.querySelector(".patternmode-datagrid__row-link");

              if (link instanceof HTMLAnchorElement) {
                link.click();
              }
            }
          : undefined
      }
      ref={measureRef}
    >
      {cells.map((cell, cellIndex) => {
        const content = flexRender(cell.column.columnDef.cell, cell.getContext());

        const isLinkCell = opens && cellIndex === linkCellIndex;

        return (
          <td
            className="patternmode-datagrid__td"
            data-link-cell={isLinkCell ? "" : undefined}
            key={cell.id}
            {...getCellProps(cell.column, fixed)}
          >
            {isLinkCell ? (
              <a
                className="patternmode-datagrid__row-link"
                href={href}
                onClick={
                  onNavigate === undefined
                    ? undefined
                    : (event) => {
                        if (!isModifiedClick(event)) {
                          event.preventDefault();
                          onNavigate(href);
                        }
                      }
                }
              >
                {content}
              </a>
            ) : (
              content
            )}
          </td>
        );
      })}
    </tr>
  );
};

const SkeletonRows = <TData extends RowData>({
  columns,
  count,
  fixed,
}: {
  columns: readonly DataGridColumn<TData>[];
  count: number;
  fixed: boolean;
}) => (
  <>
    {Array.from({ length: count }, (_, rowIdx) => (
      <tr aria-hidden="true" className="patternmode-datagrid__row" key={`skeleton-${rowIdx}`}>
        {columns.map((column, colIdx) => (
          <td className="patternmode-datagrid__td" key={column.id} {...getCellProps(column, fixed)}>
            <span className="patternmode-datagrid__skeleton" data-variant={(rowIdx + colIdx) % 3} />
          </td>
        ))}
      </tr>
    ))}
  </>
);

const StatusRow = ({ children, span }: { children: ReactNode; span: number }) => (
  <tr className="patternmode-datagrid__status-row">
    <td className="patternmode-datagrid__status-cell" colSpan={Math.max(1, span)}>
      <div className="patternmode-datagrid__status-inner">{children}</div>
    </td>
  </tr>
);

const SpacerRow = ({ height, span }: { height: number; span: number }) => (
  <tr aria-hidden="true" className="patternmode-datagrid__spacer">
    <td aria-hidden="true" colSpan={span} style={{ height: `${height}px`, padding: 0 }}>
      <span className="patternmode-datagrid-sr-only">Spacer</span>
    </td>
  </tr>
);

const renderGridRow = <TData extends RowData>({
  dataIndex,
  fixed,
  getRowHref,
  measureRef,
  onNavigate,
  row,
  rowIndex,
  sectionOf,
  span,
}: {
  dataIndex?: number | undefined;
  fixed: boolean;
  getRowHref?: ((row: TData) => string | null | undefined) | undefined;
  measureRef?: ((node: HTMLTableRowElement | null) => void) | undefined;
  onNavigate?: ((href: string) => void) | undefined;
  row: DataGridRow<TData>;
  rowIndex?: number | undefined;
  sectionOf?: DataGridSectionRender<TData> | undefined;
  span: number;
}) => {
  const heading = sectionOf?.(row.original, row.depth) ?? null;

  return heading === null ? (
    <DataRow
      dataIndex={dataIndex}
      fixed={fixed}
      href={getRowHref?.(row.original)}
      key={row.id}
      measureRef={measureRef}
      onNavigate={onNavigate}
      row={row}
      rowIndex={rowIndex}
    />
  ) : (
    <SectionRow
      dataIndex={dataIndex}
      heading={heading}
      key={row.id}
      measureRef={measureRef}
      row={row}
      rowIndex={rowIndex}
      span={span}
    />
  );
};

const VirtualizedRows = <TData extends RowData>({
  estimateRowHeight,
  fixed,
  getRowHref,
  headerRowCount,
  onNavigate,
  rows,
  scrollRef,
  sectionOf,
  span,
}: {
  estimateRowHeight: number;
  fixed: boolean;
  getRowHref?: ((row: TData) => string | null | undefined) | undefined;
  headerRowCount: number;
  onNavigate?: ((href: string) => void) | undefined;
  rows: readonly DataGridRow<TData>[];
  scrollRef: RefObject<HTMLDivElement | null>;
  sectionOf?: DataGridSectionRender<TData> | undefined;
  span: number;
}) => {
  // oxlint-disable-next-line react/incompatible-library -- file uses "use no memo" to opt out of React Compiler for TanStack Virtual
  const virtualizer = useVirtualizer({
    count: rows.length,
    estimateSize: () => estimateRowHeight,
    getScrollElement: () => scrollRef.current,
    overscan: 10,
  });

  const items = virtualizer.getVirtualItems();
  const topPadding = items.length > 0 ? (items[0]?.start ?? 0) : 0;

  const bottomPadding =
    items.length > 0 ? Math.max(0, virtualizer.getTotalSize() - (items.at(-1)?.end ?? 0)) : 0;

  return (
    <>
      {topPadding > 0 ? <SpacerRow height={topPadding} span={span} /> : null}
      {items.map((virtualRow) => {
        const row = rows[virtualRow.index];

        if (row === undefined) {
          return null;
        }

        return renderGridRow({
          dataIndex: virtualRow.index,
          fixed,
          getRowHref,
          measureRef: virtualizer.measureElement,
          onNavigate,
          row,
          rowIndex: virtualRow.index + headerRowCount + 1,
          sectionOf,
          span,
        });
      })}
      {bottomPadding > 0 ? <SpacerRow height={bottomPadding} span={span} /> : null}
    </>
  );
};

const isErrorPresent = (error: ReactNode): boolean =>
  error !== undefined && error !== null && error !== false && error !== "";

const renderEmptyOrError = ({
  emptyDataMessage,
  emptyMessage,
  error,
  hasActiveFilters,
  onClearFilters,
  onRetry,
  span,
}: {
  emptyDataMessage: ReactNode;
  emptyMessage: ReactNode;
  error: ReactNode;
  hasActiveFilters: boolean;
  onClearFilters?: (() => void) | undefined;
  onRetry?: (() => void) | undefined;
  span: number;
}): ReactNode => {
  if (isErrorPresent(error)) {
    return (
      <StatusRow span={span}>
        <div className="patternmode-datagrid__error-text">{error}</div>
        {onRetry === undefined ? null : (
          <ToolbarControl onClick={onRetry}>
            <RotateCcw aria-hidden="true" className="patternmode-datagrid-icon" />
            Try again
          </ToolbarControl>
        )}
      </StatusRow>
    );
  }

  return (
    <StatusRow span={span}>
      <div className="patternmode-datagrid__empty-text">
        {hasActiveFilters ? emptyMessage : emptyDataMessage}
      </div>
      {hasActiveFilters && onClearFilters !== undefined ? (
        <ToolbarControl onClick={onClearFilters}>Clear filters</ToolbarControl>
      ) : null}
    </StatusRow>
  );
};

export interface DataGridBodyProps<TData extends RowData> {
  columns: readonly DataGridColumn<TData>[];
  emptyDataMessage?: ReactNode | undefined;
  emptyMessage?: ReactNode | undefined;
  error?: ReactNode | undefined;
  estimateRowHeight?: number | undefined;
  fixed: boolean;
  getRowHref?: ((row: TData) => string | null | undefined) | undefined;
  hasActiveFilters?: boolean | undefined;
  headerRowCount?: number | undefined;
  loading?: boolean | undefined;
  onClearFilters?: (() => void) | undefined;
  onNavigate?: ((href: string) => void) | undefined;
  onRetry?: (() => void) | undefined;
  rows: readonly DataGridRow<TData>[];
  scrollRef?: RefObject<HTMLDivElement | null> | undefined;
  sectionOf?: DataGridSectionRender<TData> | undefined;
  skeletonRows?: number | undefined;
  span: number;
  virtualize?: boolean | undefined;
}

const PlainRows = <TData extends RowData>({
  fixed,
  getRowHref,
  onNavigate,
  rows,
  sectionOf,
  span,
}: {
  fixed: boolean;
  getRowHref?: ((row: TData) => string | null | undefined) | undefined;
  onNavigate?: ((href: string) => void) | undefined;
  rows: readonly DataGridRow<TData>[];
  sectionOf?: DataGridSectionRender<TData> | undefined;
  span: number;
}) => (
  <>
    {rows.map((row) =>
      renderGridRow({
        fixed,
        getRowHref,
        onNavigate,
        row,
        sectionOf,
        span,
      }),
    )}
  </>
);

/**
 * The table body: loading skeletons, error/retry, empty states (keeping headers
 * mounted), flat or section/tree rows, and optional `@tanstack/react-virtual`
 * row virtualisation.
 */
export const DataGridBody = <TData extends RowData>(props: DataGridBodyProps<TData>) => {
  const {
    columns,
    emptyDataMessage = "No rows yet",
    emptyMessage = "No matching rows",
    error,
    estimateRowHeight = 41,
    fixed,
    getRowHref,
    hasActiveFilters = false,
    headerRowCount = 1,
    loading = false,
    onClearFilters,
    onNavigate,
    onRetry,
    rows,
    scrollRef,
    sectionOf,
    skeletonRows = 8,
    span,
    virtualize = false,
  } = props;

  if (loading && rows.length === 0) {
    return (
      <tbody className="patternmode-datagrid__tbody">
        <SkeletonRows columns={columns} count={skeletonRows} fixed={fixed} />
      </tbody>
    );
  }

  if (isErrorPresent(error) || rows.length === 0) {
    return (
      <tbody className="patternmode-datagrid__tbody">
        {renderEmptyOrError({
          emptyDataMessage,
          emptyMessage,
          error,
          hasActiveFilters,
          onClearFilters,
          onRetry,
          span,
        })}
      </tbody>
    );
  }

  return (
    <tbody className="patternmode-datagrid__tbody">
      {virtualize && scrollRef !== undefined ? (
        <VirtualizedRows
          estimateRowHeight={estimateRowHeight}
          fixed={fixed}
          getRowHref={getRowHref}
          headerRowCount={headerRowCount}
          onNavigate={onNavigate}
          rows={rows}
          scrollRef={scrollRef}
          sectionOf={sectionOf}
          span={span}
        />
      ) : (
        <PlainRows
          fixed={fixed}
          getRowHref={getRowHref}
          onNavigate={onNavigate}
          rows={rows}
          sectionOf={sectionOf}
          span={span}
        />
      )}
    </tbody>
  );
};

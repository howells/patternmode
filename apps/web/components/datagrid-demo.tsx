"use client";

import "@patternmode/filters/styles.css";
import "@patternmode/datagrid/styles.css";
import "@patternmode/status/styles.css";
import "./datagrid-demo.css";
import { DataGrid, DataGridCellText } from "@patternmode/datagrid";
import type { DataGridColumnDef, DataGridSelectionContext } from "@patternmode/datagrid";
import { ToolbarControl } from "@patternmode/filters";
import { StatusMark } from "@patternmode/status";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";

import { SPEC_ROWS, STATUS } from "@/lib/schedule";
import type { SpecRow } from "@/lib/schedule";

const day = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const pounds = new Intl.NumberFormat("en-GB", {
  currency: "GBP",
  maximumFractionDigits: 0,
  style: "currency",
});

const Quiet = ({ children }: { children: ReactNode }) => (
  <span className="text-muted-foreground">{children}</span>
);

const widths = {
  approved: 100,
  delivery: 92,
  lead: 72,
  notes: 160,
  price: 104,
  status: 128,
  supplier: 144,
};

// Let Item fill the space up to the next whole column. Price stays at the
// right edge on large screens and scrolls with the other columns on phones.
const scheduleColumns = (width: number, phone: boolean): DataGridColumnDef<SpecRow>[] => {
  const statusWidth = phone ? 120 : widths.status;
  const minimum = phone ? 112 : 212;
  let item = width - 40 - (phone ? statusWidth : widths.price);

  const remaining = phone
    ? [widths.price]
    : [statusWidth, widths.supplier, widths.delivery, widths.lead, widths.approved, widths.notes];

  for (const next of remaining) {
    if (item - next < (phone ? 160 : minimum)) {
      break;
    }

    item -= next;
  }

  return [
    {
      accessorKey: "name",
      cell: ({ getValue }) => (
        <DataGridCellText lines={phone ? 3 : 1}>{getValue<string>()}</DataGridCellText>
      ),
      footer: ({ table }) => {
        const count = table.getFilteredRowModel().rows.length;

        return `${count} ${count === 1 ? "item" : "items"}`;
      },
      header: "Item",
      meta: { minWidth: minimum, pinned: "left", width: item },
    },
    {
      accessorKey: "status",
      cell: ({ getValue }) => {
        const status = STATUS[getValue<SpecRow["status"]>()];

        return (
          <span className="flex items-center gap-2">
            <StatusMark
              size="2xs"
              status={status.step}
              tone={status.tone}
              trackColor="var(--border)"
            />
            {status.label}
          </span>
        );
      },
      header: "Status",
      meta: {
        filter: {
          kind: "option",
          options: [
            { label: "Ordered", value: "ordered" },
            { label: "Spec ready", value: "ready" },
            { label: "Draft", value: "draft" },
          ],
        },
        width: statusWidth,
      },
    },
    {
      accessorKey: "supplier",
      cell: ({ getValue }) => <Quiet>{getValue<string>()}</Quiet>,
      header: "Supplier",
      meta: { hideOnPhone: true, width: widths.supplier },
    },
    {
      accessorKey: "deliveryDate",
      cell: ({ getValue }) => <Quiet>{day.format(new Date(getValue<string>()))}</Quiet>,
      header: "Delivery",
      meta: {
        filter: { kind: "date" },
        hideOnPhone: true,
        width: widths.delivery,
      },
    },
    {
      accessorKey: "leadWeeks",
      cell: ({ getValue }) => <Quiet>{getValue<number>()} wk</Quiet>,
      header: "Lead",
      meta: { align: "right", hideOnPhone: true, width: widths.lead },
    },
    {
      accessorKey: "approved",
      cell: ({ getValue }) => (getValue<boolean>() ? "Approved" : <Quiet>Waiting</Quiet>),
      header: "Client",
      meta: {
        filter: { kind: "boolean" },
        hideOnPhone: true,
        width: widths.approved,
      },
    },
    {
      accessorKey: "notes",
      cell: ({ getValue }) => (
        <DataGridCellText className="text-muted-foreground" lines={1}>
          {getValue<string>()}
        </DataGridCellText>
      ),
      header: "Specification",
      meta: { hideOnPhone: true, width: widths.notes },
    },
    {
      accessorKey: "price",
      cell: ({ getValue }) => pounds.format(getValue<number>()),
      footer: ({ table }) =>
        pounds.format(
          table.getFilteredRowModel().rows.reduce((sum, row) => sum + row.original.price, 0),
        ),
      header: "Price",
      meta: {
        align: "right",
        highlight: true,
        pinned: "right",
        width: widths.price,
      },
    },
  ];
};

const downloadSchedule = (rows: readonly SpecRow[]) => {
  const lines = [
    [
      "Item",
      "Status",
      "Supplier",
      "Delivery",
      "Lead (weeks)",
      "Client",
      "Specification",
      "Price (GBP)",
    ],
    ...rows.map((row) => [
      row.name,
      STATUS[row.status].label,
      row.supplier,
      row.deliveryDate,
      row.leadWeeks,
      row.approved ? "Approved" : "Waiting",
      row.notes,
      row.price,
    ]),
  ];

  const csv = lines
    .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
    .join("\r\n");

  const file = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(file);

  try {
    link.href = url;
    link.download = "schedule.csv";
    link.click();
  } finally {
    URL.revokeObjectURL(url);
  }
};

const ExportSelectedAction = ({ selectedRows, table }: DataGridSelectionContext<SpecRow>) => {
  const [downloaded, setDownloaded] = useState(false);
  const timer = useRef(0);
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
    },
    [],
  );

  const handleExport = () => {
    // Keep visible rows in display order, then include selections hidden by a filter.
    const visible = table.getRowModel().rows.filter((row) => row.getIsSelected());

    const ids = new Set(visible.map((row) => row.id));
    downloadSchedule([
      ...visible.map((row) => row.original),
      ...selectedRows.filter((row) => !ids.has(row.id)),
    ]);
    setDownloaded(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setDownloaded(false);
    }, 2000);
  };

  return (
    <ToolbarControl className="schedule-export" onClick={handleExport}>
      {downloaded ? "Downloaded" : "Export CSV"}
    </ToolbarControl>
  );
};

const renderSelectionActions = (selection: DataGridSelectionContext<SpecRow>) => (
  <ExportSelectedAction {...selection} />
);

export const DataGridDemo = () => {
  const [columns, setColumns] = useState(() => scheduleColumns(1080, false));
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    let previous = 0;

    const observer = new ResizeObserver(([entry]) => {
      if (entry === undefined) {
        return;
      }

      const width = Math.floor(entry.contentRect.width);

      if (width > 0 && previous !== width) {
        previous = width;
        setColumns(scheduleColumns(width, window.matchMedia("(max-width: 767px)").matches));
      }
    });

    if (element !== null) {
      observer.observe(element);
    }

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div className="datagrid-demo" ref={root}>
      <DataGrid
        columns={columns}
        data={SPEC_ROWS}
        defaultSorting={[{ desc: true, id: "price" }]}
        getRowId={(row) => row.id}
        layout="inline"
        resizable
        searchPlaceholder="Search schedule"
        selectable
        selectionActions={renderSelectionActions}
      />
    </div>
  );
};

import {
  type Row,
  type SortingState,
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useEffect, useMemo, useState } from "react";

import { DataTableToolbar } from "@/components/data-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { usePersistedColumnVisibility } from "@/hooks/use-persisted-column-visibility";
import { type NavigateFn, useTableUrlState } from "@/hooks/use-table-url-state";
import { cn } from "@/lib/utils/cn";
import { commaListDeserialize, commaListSerialize } from "@/lib/utils/comma-list-url";

import { emailTemplateSendModeFilterOptions, sendModeLabel } from "../data/data";
import { type EmailTemplateListItem } from "../data/schema";

import { buildEmailTemplatesColumns } from "./email-templates-columns";

const EMAIL_TEMPLATES_TABLE_COLUMN_VISIBILITY_KEY = "admin:table:email-templates:columnVisibility";

function emailTemplatesGlobalFilterFn(
  row: Row<EmailTemplateListItem>,
  _columnId: string,
  filterValue: unknown
): boolean {
  const q = typeof filterValue === "string" ? filterValue.trim().toLowerCase() : "";
  if (!q) {
    return true;
  }
  const t = row.original;
  return (
    t.title.toLowerCase().includes(q) ||
    t.id.toLowerCase().includes(q) ||
    (t.defaultProviderId?.toLowerCase().includes(q) ?? false) ||
    sendModeLabel(t.sendMode).toLowerCase().includes(q)
  );
}

interface EmailTemplatesTableProps {
  data: EmailTemplateListItem[];
  isPending?: boolean;
  navigate: NavigateFn;
  providerFilterOptions: { label: string; value: string }[];
  search: Record<string, unknown>;
}

export function EmailTemplatesTable({
  data,
  isPending,
  navigate,
  providerFilterOptions,
  search,
}: EmailTemplatesTableProps) {
  const [columnVisibility, setColumnVisibility] = usePersistedColumnVisibility(
    EMAIL_TEMPLATES_TABLE_COLUMN_VISIBILITY_KEY,
    { id: false }
  );
  const [sorting, setSorting] = useState<SortingState>([]);

  const columns = useMemo(() => buildEmailTemplatesColumns(), []);

  const {
    columnFilters,
    onColumnFiltersChange,
    globalFilter,
    onGlobalFilterChange,
    pagination,
    onPaginationChange,
    ensurePageInRange,
  } = useTableUrlState({
    columnFilters: [
      {
        columnId: "sendMode",
        deserialize: commaListDeserialize,
        searchKey: "modes",
        serialize: commaListSerialize,
        type: "array",
      },
      {
        columnId: "provider",
        deserialize: commaListDeserialize,
        searchKey: "providers",
        serialize: commaListSerialize,
        type: "array",
      },
    ],
    globalFilter: { enabled: true, key: "q" },
    navigate,
    pagination: { defaultPage: 1, defaultPageSize: 10 },
    search,
  });

  const table = useReactTable({
    columns,
    data,
    getCoreRowModel: getCoreRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    globalFilterFn: emailTemplatesGlobalFilterFn,
    manualPagination: false,
    onColumnFiltersChange,
    onColumnVisibilityChange: setColumnVisibility,
    onGlobalFilterChange,
    onPaginationChange,
    onSortingChange: setSorting,
    state: {
      columnFilters,
      columnVisibility,
      globalFilter: globalFilter ?? "",
      pagination,
      sorting,
    },
  });

  useEffect(() => {
    ensurePageInRange(table.getPageCount());
  }, [ensurePageInRange, table]);

  const toolbarFilters = useMemo(
    () => [
      {
        columnId: "sendMode",
        options: [...emailTemplateSendModeFilterOptions],
        title: "Send mode",
      },
      {
        columnId: "provider",
        options: providerFilterOptions,
        title: "Provider",
      },
    ],
    [providerFilterOptions]
  );

  return (
    <div className={cn('max-sm:has-[div[role="toolbar"]]:mb-16', "flex flex-1 flex-col gap-4")}>
      <DataTableToolbar
        filters={toolbarFilters}
        searchPlaceholder="Filter templates..."
        table={table}
      />
      <div className="overflow-hidden rounded-md border">
        {!isPending && data.length === 0 ? (
          <div className="text-muted-foreground flex h-24 items-center justify-center text-sm">
            No templates registered.
          </div>
        ) : (
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id} className="group/row">
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className={cn(
                        "bg-background group-hover/row:bg-muted group-data-[state=selected]/row:bg-muted",
                        header.column.columnDef.meta?.className,
                        header.column.columnDef.meta?.thClassName
                      )}
                      colSpan={header.colSpan}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {isPending && data.length === 0 ? (
                <TableRow>
                  <TableCell className="h-24 text-center" colSpan={columns.length}>
                    Loading...
                  </TableCell>
                </TableRow>
              ) : table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    className="group/row"
                    data-state={row.getIsSelected() && "selected"}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell
                        key={cell.id}
                        className={cn(
                          "bg-background group-hover/row:bg-muted group-data-[state=selected]/row:bg-muted",
                          cell.column.columnDef.meta?.className,
                          cell.column.columnDef.meta?.tdClassName
                        )}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell className="h-24 text-center" colSpan={columns.length}>
                    No results.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}

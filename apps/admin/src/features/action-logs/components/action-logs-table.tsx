import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  useReactTable,
} from "@tanstack/react-table";
import { adminContractRouter } from "api/admin-contract";
import { useCallback, useEffect, useMemo, useState } from "react";

import { ActorFilter } from "@/components/actor-filter";
import {
  DataTableAutocompleteFilter,
  DataTablePagination,
  DataTableTimeRangeFilter,
  DataTableToolbar,
} from "@/components/data-table";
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
import { orpc } from "@/lib/api/orpc";
import { useCanAccess } from "@/lib/auth/procedure-access";
import { cn } from "@/lib/utils/cn";
import { commaListDeserialize, commaListSerialize } from "@/lib/utils/comma-list-url";
import { type ActionLogListItem } from "~/common/action-log/action-log.models";

import { actionLogLevelFilterOptions } from "../data/levels";

import { ActionLogPayloadDrawer } from "./action-log-payload-drawer";
import { buildActionLogsColumns } from "./action-logs-columns";

const ACTION_LOGS_TABLE_COLUMN_VISIBILITY_KEY = "admin:table:actionLogs:columnVisibility";

interface ActionLogsTableProps {
  data: ActionLogListItem[];
  isPending?: boolean;
  navigate: NavigateFn;
  pageCount: number;
  search: Record<string, unknown>;
  totalRowCount: number;
}

export function ActionLogsTable({
  data,
  isPending,
  navigate,
  pageCount,
  search,
  totalRowCount,
}: ActionLogsTableProps) {
  const canAccess = useCanAccess();
  const canReadActionLogs = canAccess(adminContractRouter.actionLogs.listLabels, {});
  const canReadStaffLabels = canAccess(adminContractRouter.staff.listStaffLabels, {});
  const [payloadDrawerLogId, setPayloadDrawerLogId] = useState<string | null>(null);
  const [sourceOptionsQuery, setSourceOptionsQuery] = useState("");

  const onSourceSearchChange = useCallback((q: string) => {
    setSourceOptionsQuery(q);
  }, []);

  const { data: sourceOptionsRes, isPending: sourceOptionsLoading } = useQuery({
    ...orpc.actionLogs.listLabels.queryOptions({
      input: {
        field: "source",
        limit: 50,
        q: sourceOptionsQuery.trim() || undefined,
      },
    }),
    enabled: canReadActionLogs,
    placeholderData: keepPreviousData,
  });
  const sourceOptions = sourceOptionsRes?.items ?? [];

  const [columnVisibility, setColumnVisibility] = usePersistedColumnVisibility(
    ACTION_LOGS_TABLE_COLUMN_VISIBILITY_KEY,
    { actorType: true }
  );
  const columns = useMemo(() => buildActionLogsColumns(), []);

  const {
    columnFilters,
    onColumnFiltersChange,
    pagination,
    onPaginationChange,
    sorting,
    onSortingChange,
    ensurePageInRange,
  } = useTableUrlState({
    columnFilters: [
      { columnId: "actor", searchKey: "actor", type: "string" },
      { columnId: "source", searchKey: "source", type: "string" },
      {
        columnId: "level",
        deserialize: commaListDeserialize,
        searchKey: "level",
        serialize: commaListSerialize,
        type: "array",
      },
    ],
    globalFilter: { enabled: false },
    navigate,
    pagination: { defaultPage: 1, defaultPageSize: 20 },
    search,
    sorting: {
      defaultSortBy: "createdAt",
      defaultSortDir: "desc",
      validSortBy: ["createdAt", "level", "source", "summary", "actorType"],
    },
  });

  const sourceFilterValue = useMemo(() => {
    const raw = columnFilters.find((f) => f.id === "source")?.value;
    return typeof raw === "string" && raw.trim() !== "" ? raw : undefined;
  }, [columnFilters]);

  const actorFilterValue = useMemo(() => {
    const raw = columnFilters.find((f) => f.id === "actor")?.value;
    return typeof raw === "string" && raw.trim() !== "" ? raw : undefined;
  }, [columnFilters]);

  const onSourceFilterChange = useCallback(
    (next: string | undefined) => {
      onColumnFiltersChange((prev) => {
        const rest = prev.filter((f) => f.id !== "source");
        if (!next?.trim()) {
          return rest;
        }
        return [...rest, { id: "source", value: next }];
      });
    },
    [onColumnFiltersChange]
  );

  const onActorFilterChange = useCallback(
    (next: string | undefined) => {
      onColumnFiltersChange((prev) => {
        const rest = prev.filter((f) => f.id !== "actor");
        if (!next?.trim()) {
          return rest;
        }
        return [...rest, { id: "actor", value: next }];
      });
    },
    [onColumnFiltersChange]
  );

  const hasTimeRange =
    (typeof search.from === "string" && search.from.trim() !== "") ||
    (typeof search.to === "string" && search.to.trim() !== "");

  const table = useReactTable({
    columns,
    data,
    getCoreRowModel: getCoreRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    manualFiltering: true,
    manualPagination: true,
    manualSorting: true,
    onColumnFiltersChange,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange,
    onSortingChange,
    pageCount: pageCount || 1,
    rowCount: totalRowCount,
    state: {
      columnFilters,
      columnVisibility,
      pagination,
      sorting,
    },
  });

  useEffect(() => {
    ensurePageInRange(table.getPageCount());
  }, [table, ensurePageInRange]);

  return (
    <div className={cn('max-sm:has-[div[role="toolbar"]]:mb-16', "flex flex-1 flex-col gap-4")}>
      <ActionLogPayloadDrawer
        logId={payloadDrawerLogId}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setPayloadDrawerLogId(null);
          }
        }}
        open={payloadDrawerLogId !== null}
      />
      <DataTableToolbar
        extraFilters={
          <>
            <ActorFilter
              enabled={canReadStaffLabels}
              onValueChange={onActorFilterChange}
              value={actorFilterValue}
            />
            <DataTableAutocompleteFilter
              emptyMessage="No matching sources."
              isLoading={sourceOptionsLoading}
              onSearchChange={onSourceSearchChange}
              onValueChange={onSourceFilterChange}
              options={sourceOptions}
              searchPlaceholder="Search sources..."
              title="Source"
              value={sourceFilterValue}
            />
            <DataTableTimeRangeFilter
              from={
                typeof search.from === "string" && search.from.trim() !== ""
                  ? search.from
                  : undefined
              }
              navigate={navigate}
              to={typeof search.to === "string" && search.to.trim() !== "" ? search.to : undefined}
            />
          </>
        }
        filters={[
          {
            columnId: "level",
            options: actionLogLevelFilterOptions,
            title: "Level",
          },
        ]}
        hasExternalFilters={hasTimeRange || Boolean(actorFilterValue?.trim())}
        onResetExternalFilters={() => {
          navigate({
            search: (prev) => ({
              ...prev,
              actor: undefined,
              from: undefined,
              page: undefined,
              to: undefined,
            }),
          });
        }}
        table={table}
      />
      <div className="overflow-hidden rounded-md border">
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
                  className={cn(
                    "group/row cursor-pointer",
                    payloadDrawerLogId === row.original.id && "bg-muted/50"
                  )}
                  onClick={() => {
                    if (window.getSelection()?.toString()) {
                      return;
                    }
                    setPayloadDrawerLogId(row.original.id);
                  }}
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
      </div>
      <DataTablePagination className="mt-auto" table={table} />
    </div>
  );
}

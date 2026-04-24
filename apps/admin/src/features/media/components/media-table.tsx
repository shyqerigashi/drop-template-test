import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  useReactTable,
  type Row,
} from "@tanstack/react-table";
import { adminContractRouter } from "api/admin-contract";
import { useCallback, useEffect, useMemo, useState } from "react";

import { ActorFilter } from "@/components/actor-filter";
import {
  AddFilterMenu,
  type AddFilterMenuItem,
  DataTablePagination,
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
import { useCanAccess } from "@/lib/auth/procedure-access";
import { parseActorParam } from "@/lib/utils/actor";
import { cn } from "@/lib/utils/cn";
import { handleServerError } from "@/lib/utils/handle-server-error";
import { openMediaDownloadInNewTab } from "@/lib/utils/media-download";
import { type MediaAdminItem } from "~/common/storage/media/admin/media.admin.models";
import {
  type MediaListLabelsField,
  type MediaNullableColumnFilter as MediaNullableColumnFilterValue,
} from "~/common/storage/media/media.models";

import { MediaAsyncAutocompleteFilter } from "./media-async-autocomplete-filter";
import { buildMediaColumns } from "./media-columns";
import { MediaDetailSheet } from "./media-detail-sheet";
import { MediaNullableColumnFilter } from "./media-nullable-column-filter";
import { MediaProviderFilter } from "./media-provider-filter";

const MEDIA_TABLE_COLUMN_VISIBILITY_KEY = "admin:table:media:columnVisibility";

const MEDIA_OPTIONAL_FILTER_ORDER = [
  "mimeType",
  "provider",
  "resourceRole",
  "resourceType",
  "actor",
  "deleted",
  "uploaded",
  "validated",
] as const;
type MediaOptionalFilterId = (typeof MEDIA_OPTIONAL_FILTER_ORDER)[number];

const MEDIA_ADD_FILTER_ITEMS: AddFilterMenuItem[] = [
  { id: "mimeType", label: "MIME type" },
  { id: "provider", label: "Provider" },
  { id: "resourceRole", label: "Resource role" },
  { id: "resourceType", label: "Resource type" },
  { id: "actor", label: "Actor" },
  { id: "deleted", label: "Deleted" },
  { id: "uploaded", label: "Uploaded" },
  { id: "validated", label: "Validated" },
];

const MEDIA_OPTIONAL_ASYNC: Record<
  Exclude<MediaOptionalFilterId, "actor" | "provider" | "deleted" | "uploaded" | "validated">,
  { field: MediaListLabelsField; searchPlaceholder: string; title: string }
> = {
  mimeType: { field: "mimeType", searchPlaceholder: "Search MIME…", title: "MIME" },
  resourceRole: {
    field: "resourceRole",
    searchPlaceholder: "Search role…",
    title: "Resource role",
  },
  resourceType: {
    field: "resourceType",
    searchPlaceholder: "Search type…",
    title: "Resource type",
  },
};

function isMediaOptionalFilterId(id: string): id is MediaOptionalFilterId {
  return (MEDIA_OPTIONAL_FILTER_ORDER as readonly string[]).includes(id);
}

interface MediaTableProps {
  data: MediaAdminItem[];
  isPending?: boolean;
  navigate: NavigateFn;
  pageCount: number;
  search: Record<string, unknown>;
  totalRowCount: number;
}

function parseNullableColumnFilter(raw: unknown): MediaNullableColumnFilterValue | undefined {
  if (raw === "is_null" || raw === "is_not_null") {
    return raw;
  }
  return undefined;
}

export function MediaTable({
  data,
  isPending,
  navigate,
  pageCount,
  search,
  totalRowCount,
}: MediaTableProps) {
  const canAccess = useCanAccess();
  const canReadMediaLabels = canAccess(adminContractRouter.media.listLabels, {});
  const canReadStaffLabels = canAccess(adminContractRouter.staff.listStaffLabels, {});
  const queryClient = useQueryClient();
  const [detailMediaId, setDetailMediaId] = useState<string | null>(null);
  const [pinnedOptionalFilters, setPinnedOptionalFilters] = useState<Set<MediaOptionalFilterId>>(
    () => new Set()
  );

  const [columnVisibility, setColumnVisibility] = usePersistedColumnVisibility(
    MEDIA_TABLE_COLUMN_VISIBILITY_KEY,
    {
      actions: true,
      actorId: false,
      createdAt: true,
      deletedAt: false,
      id: false,
      mimeType: true,
      originalFileName: true,
      provider: false,
      resourceKey: true,
      resourceRole: false,
      resourceType: false,
      sizeBytes: true,
      uploadedAt: false,
      validatedAt: false,
    }
  );

  const viewMediaMutation = useMutation({
    mutationFn: (mediaId: string) => openMediaDownloadInNewTab(queryClient, mediaId),
    onError: handleServerError,
  });
  const { isPending: viewMediaPending, mutate: viewMediaMutate } = viewMediaMutation;

  const columns = useMemo(
    () =>
      buildMediaColumns({
        onViewMedia: (row) => {
          viewMediaMutate(row.id);
        },
        viewActionPending: viewMediaPending,
      }),
    [viewMediaMutate, viewMediaPending]
  );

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
      { columnId: "mimeType", searchKey: "mimeType", type: "string" },
      { columnId: "resourceType", searchKey: "resourceType", type: "string" },
      { columnId: "resourceRole", searchKey: "resourceRole", type: "string" },
      { columnId: "provider", searchKey: "provider", type: "string" },
      { columnId: "actor", searchKey: "actor", type: "string" },
      { columnId: "deleted", searchKey: "deleted", type: "string" },
      { columnId: "uploaded", searchKey: "uploaded", type: "string" },
      { columnId: "validated", searchKey: "validated", type: "string" },
    ],
    globalFilter: { enabled: false },
    navigate,
    pagination: { defaultPage: 1, defaultPageSize: 20 },
    search,
    sorting: {
      defaultSortBy: "createdAt",
      defaultSortDir: "desc",
      enabled: true,
      sortByKey: "sortBy",
      sortDirKey: "sortDirection",
      validSortBy: [
        "actorId",
        "createdAt",
        "deletedAt",
        "id",
        "mimeType",
        "originalFileName",
        "provider",
        "resourceKey",
        "resourceRole",
        "resourceType",
        "sizeBytes",
        "updatedAt",
        "uploadedAt",
        "validatedAt",
      ],
    },
  });

  const mimeFilter = columnFilters.find((f) => f.id === "mimeType")?.value as string | undefined;
  const rtFilter = columnFilters.find((f) => f.id === "resourceType")?.value as string | undefined;
  const rrFilter = columnFilters.find((f) => f.id === "resourceRole")?.value as string | undefined;
  const provFilter = columnFilters.find((f) => f.id === "provider")?.value as string | undefined;
  const actorFilter = columnFilters.find((f) => f.id === "actor")?.value as string | undefined;

  const deletedValue = parseNullableColumnFilter(
    columnFilters.find((f) => f.id === "deleted")?.value
  );
  const uploadedValue = parseNullableColumnFilter(
    columnFilters.find((f) => f.id === "uploaded")?.value
  );
  const validatedValue = parseNullableColumnFilter(
    columnFilters.find((f) => f.id === "validated")?.value
  );

  const setColumnFilter = useCallback(
    (id: string, value: string | undefined) => {
      onColumnFiltersChange((prev) => {
        const rest = prev.filter((f) => f.id !== id);
        if (value == null || value === "") {
          return rest;
        }
        return [...rest, { id, value }];
      });
    },
    [onColumnFiltersChange]
  );

  const setOptionalColumnFilter = useCallback(
    (id: MediaOptionalFilterId, value: string | undefined) => {
      setColumnFilter(id, value);
      if (value == null || value === "") {
        setPinnedOptionalFilters((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }
    },
    [setColumnFilter]
  );

  const activeOptionalFilterIds = useMemo(() => {
    const s = new Set<string>();
    if (mimeFilter?.trim()) {
      s.add("mimeType");
    }
    if (provFilter?.trim()) {
      s.add("provider");
    }
    if (rtFilter?.trim()) {
      s.add("resourceType");
    }
    if (rrFilter?.trim()) {
      s.add("resourceRole");
    }
    if (actorFilter?.trim()) {
      s.add("actor");
    }
    if (deletedValue !== undefined) {
      s.add("deleted");
    }
    if (uploadedValue !== undefined) {
      s.add("uploaded");
    }
    if (validatedValue !== undefined) {
      s.add("validated");
    }
    pinnedOptionalFilters.forEach((id) => {
      s.add(id);
    });
    return s;
  }, [
    actorFilter,
    deletedValue,
    mimeFilter,
    pinnedOptionalFilters,
    provFilter,
    rtFilter,
    rrFilter,
    uploadedValue,
    validatedValue,
  ]);

  const optionalFilterValues = useMemo(
    (): Pick<
      Record<MediaOptionalFilterId, string | undefined>,
      "actor" | "mimeType" | "provider" | "resourceRole" | "resourceType"
    > => ({
      actor: actorFilter,
      mimeType: mimeFilter,
      provider: provFilter,
      resourceRole: rrFilter,
      resourceType: rtFilter,
    }),
    [actorFilter, mimeFilter, provFilter, rrFilter, rtFilter]
  );

  const table = useReactTable({
    columns,
    data,
    getCoreRowModel: getCoreRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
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
  }, [ensurePageInRange, table]);

  const onRowClick = useCallback((row: Row<MediaAdminItem>) => {
    setDetailMediaId(row.original.id);
  }, []);

  const hasFilters =
    Boolean(mimeFilter?.trim()) ||
    Boolean(rtFilter?.trim()) ||
    Boolean(provFilter?.trim()) ||
    Boolean(actorFilter?.trim()) ||
    Boolean(rrFilter?.trim()) ||
    deletedValue !== undefined ||
    uploadedValue !== undefined ||
    validatedValue !== undefined;

  return (
    <>
      <MediaDetailSheet
        mediaId={detailMediaId}
        onOpenChange={(next) => {
          if (!next) {
            setDetailMediaId(null);
          }
        }}
        open={detailMediaId !== null}
      />
      <div className={cn('max-sm:has-[div[role="toolbar"]]:mb-16', "flex flex-1 flex-col gap-4")}>
        <DataTableToolbar
          extraFilters={
            <>
              {MEDIA_OPTIONAL_FILTER_ORDER.map((id) => {
                if (!activeOptionalFilterIds.has(id)) {
                  return null;
                }
                if (id === "provider") {
                  return (
                    <MediaProviderFilter
                      key={id}
                      enabled={canReadMediaLabels}
                      onValueChange={(v) => setOptionalColumnFilter("provider", v)}
                      value={optionalFilterValues.provider}
                    />
                  );
                }
                if (id === "deleted") {
                  return (
                    <MediaNullableColumnFilter
                      key={id}
                      defaultLabel="Default (not deleted)"
                      onChange={(v) => setOptionalColumnFilter("deleted", v)}
                      title="Deleted"
                      value={deletedValue}
                    />
                  );
                }
                if (id === "uploaded") {
                  return (
                    <MediaNullableColumnFilter
                      key={id}
                      defaultLabel="Any"
                      onChange={(v) => setOptionalColumnFilter("uploaded", v)}
                      title="Uploaded"
                      value={uploadedValue}
                    />
                  );
                }
                if (id === "validated") {
                  return (
                    <MediaNullableColumnFilter
                      key={id}
                      defaultLabel="Any"
                      onChange={(v) => setOptionalColumnFilter("validated", v)}
                      title="Validated"
                      value={validatedValue}
                    />
                  );
                }
                if (id === "actor") {
                  return (
                    <ActorFilter
                      key={id}
                      enabled={canReadStaffLabels}
                      onValueChange={(v) => setOptionalColumnFilter("actor", v)}
                      value={optionalFilterValues.actor}
                    />
                  );
                }
                const cfg = MEDIA_OPTIONAL_ASYNC[id];
                return (
                  <MediaAsyncAutocompleteFilter
                    key={id}
                    enabled={canReadMediaLabels}
                    field={cfg.field}
                    onValueChange={(v) => setOptionalColumnFilter(id, v)}
                    searchPlaceholder={cfg.searchPlaceholder}
                    title={cfg.title}
                    value={optionalFilterValues[id]}
                  />
                );
              })}
              <AddFilterMenu
                activeIds={activeOptionalFilterIds}
                disabled={!canReadMediaLabels}
                items={MEDIA_ADD_FILTER_ITEMS}
                onAdd={(id) => {
                  if (isMediaOptionalFilterId(id)) {
                    setPinnedOptionalFilters((prev) => new Set(prev).add(id));
                  }
                }}
              />
            </>
          }
          hasExternalFilters={hasFilters}
          onResetExternalFilters={() => {
            setPinnedOptionalFilters(new Set());
            navigate({
              search: (prev) => ({
                ...prev,
                actor: undefined,
                deleted: undefined,
                mimeType: undefined,
                page: undefined,
                provider: undefined,
                resourceRole: undefined,
                resourceType: undefined,
                uploaded: undefined,
                validated: undefined,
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
                      colSpan={header.colSpan}
                      className={cn(
                        "bg-background group-hover/row:bg-muted group-data-[state=selected]/row:bg-muted",
                        header.column.columnDef.meta?.className,
                        header.column.columnDef.meta?.thClassName
                      )}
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
                  <TableCell colSpan={columns.length} className="h-24 text-center">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    className={cn("group/row cursor-pointer")}
                    onClick={() => onRowClick(row)}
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
                  <TableCell colSpan={columns.length} className="h-24 text-center">
                    No media.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <DataTablePagination table={table} className="mt-auto" />
      </div>
    </>
  );
}

export function mediaSearchToListParams(search: Record<string, unknown>): {
  actorId?: string;
  actorType?: string;
  deleted?: MediaNullableColumnFilterValue;
  mimeType?: string;
  provider?: string;
  resourceType?: string;
  resourceRole?: string;
  uploaded?: MediaNullableColumnFilterValue;
  validated?: MediaNullableColumnFilterValue;
} {
  const mimeType =
    typeof search.mimeType === "string" && search.mimeType.trim()
      ? search.mimeType.trim()
      : undefined;
  const resourceType =
    typeof search.resourceType === "string" && search.resourceType.trim()
      ? search.resourceType.trim()
      : undefined;
  const resourceRole =
    typeof search.resourceRole === "string" && search.resourceRole.trim()
      ? search.resourceRole.trim()
      : undefined;
  const provider =
    typeof search.provider === "string" && search.provider.trim()
      ? search.provider.trim()
      : undefined;
  const actorRaw =
    typeof search.actor === "string" && search.actor.trim() ? search.actor.trim() : undefined;
  const { actorId, actorType } = actorRaw ? parseActorParam(actorRaw) : {};

  return {
    actorId,
    actorType,
    deleted: parseNullableColumnFilter(search.deleted),
    mimeType,
    provider,
    resourceRole,
    resourceType,
    uploaded: parseNullableColumnFilter(search.uploaded),
    validated: parseNullableColumnFilter(search.validated),
  };
}

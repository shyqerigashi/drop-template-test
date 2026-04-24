import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import {
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
  type Row,
} from "@tanstack/react-table";
import { adminContractRouter } from "api/admin-contract";
import { Eye } from "lucide-react";
import { useMemo, useState } from "react";

import {
  DataTableColumnHeader,
  DataTablePagination,
  DataTableToolbar,
} from "@/components/data-table";
import { DefaultHeader } from "@/components/layout/default-header";
import { Main } from "@/components/layout/main";
import { PageTitleBar } from "@/components/layout/page-title-bar";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ForbiddenError } from "@/features/errors/forbidden";
import { type NavigateFn, useTableUrlState } from "@/hooks/use-table-url-state";
import { orpc } from "@/lib/api/orpc";
import { useCanAccess } from "@/lib/auth/procedure-access";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format-date-time";
import { parseSortBy, parseSortDirection } from "@/lib/utils/table-url-sort";

import { type Rocket, RocketPaginateSortBySchema } from "./data/schema";
import { RocketEditorSheet } from "./rocket-editor-sheet";
import { RocketCompanyFilter, RocketModelFilter } from "./rocket-filters";
import { RocketModelsDrawer } from "./rocket-models-drawer";

const route = getRouteApi("/rockets/");

function buildRocketColumns(onView: (rocketId: string) => void): ColumnDef<Rocket>[] {
  return [
    {
      accessorKey: "name",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Name" />,
      meta: { label: "Name" },
    },
    {
      accessorFn: (row) => row.model.name,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Model" />,
      id: "model",
      meta: { label: "Model" },
    },
    {
      accessorFn: (row) => row.model.company,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Company" />,
      id: "company",
      meta: { label: "Company" },
    },
    {
      accessorFn: (row) => (row.director ? row.director.name : (row.actorId ?? "—")),
      header: ({ column }) => <DataTableColumnHeader column={column} title="Director" />,
      id: "director",
      meta: { label: "Director" },
    },
    {
      accessorKey: "createdAt",
      cell: ({ row }) => (
        <span className="text-muted-foreground">{formatDateTime(row.original.createdAt)}</span>
      ),
      header: ({ column }) => <DataTableColumnHeader column={column} title="Created" />,
      meta: { label: "Created" },
    },
    {
      cell: ({ row }) => (
        <div className="inline-flex shrink-0 items-center justify-end gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={(event) => {
              event.stopPropagation();
              onView(row.original.id);
            }}
          >
            <Eye className="size-4" />
            View
          </Button>
        </div>
      ),
      enableHiding: false,
      enableSorting: false,
      header: () => <div className="text-end">Actions</div>,
      id: "actions",
      meta: {
        className: "w-[1%] whitespace-nowrap",
        label: "Actions",
        tdClassName: "text-end whitespace-nowrap",
        thClassName: "text-end whitespace-nowrap",
      },
    },
  ];
}

export function RocketsTable({
  data,
  isPending,
  navigate,
  pageCount,
  search,
  totalRowCount,
  onView,
  modelFilterOptions,
  companyFilterOptions,
  onModelSearchChange,
  onCompanySearchChange,
  onModelFilterOpenChange,
  onCompanyFilterOpenChange,
}: {
  data: Rocket[];
  isPending?: boolean;
  navigate: NavigateFn;
  pageCount: number;
  search: Record<string, unknown>;
  totalRowCount: number;
  onView: (rocketId: string) => void;
  modelFilterOptions: { label: string; value: string }[];
  companyFilterOptions: { label: string; value: string }[];
  onModelSearchChange: (q: string) => void;
  onCompanySearchChange: (q: string) => void;
  onModelFilterOpenChange: (open: boolean) => void;
  onCompanyFilterOpenChange: (open: boolean) => void;
}) {
  const columns = useMemo(() => buildRocketColumns(onView), [onView]);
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
      { columnId: "name", searchKey: "name", type: "string" },
      { columnId: "model", searchKey: "model", type: "string" },
      { columnId: "company", searchKey: "company", type: "string" },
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
      validSortBy: ["name", "createdAt", "updatedAt"],
    },
  });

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
    onPaginationChange,
    onSortingChange,
    pageCount: pageCount || 1,
    rowCount: totalRowCount,
    state: { columnFilters, pagination, sorting },
  });

  ensurePageInRange(table.getPageCount());

  return (
    <div className={cn('max-sm:has-[div[role="toolbar"]]:mb-16', "flex flex-1 flex-col gap-4")}>
      <DataTableToolbar
        table={table}
        searchKey="name"
        searchPlaceholder="Search rocket name..."
        extraFilters={
          <>
            <RocketModelFilter
              options={modelFilterOptions}
              value={typeof search.model === "string" ? search.model : undefined}
              onSearchChange={onModelSearchChange}
              onOpenChange={onModelFilterOpenChange}
              onValueChange={(value) =>
                navigate({ search: (prev) => ({ ...prev, model: value, page: 1 }) })
              }
            />
            <RocketCompanyFilter
              options={companyFilterOptions}
              value={typeof search.company === "string" ? search.company : undefined}
              onSearchChange={onCompanySearchChange}
              onOpenChange={onCompanyFilterOpenChange}
              onValueChange={(value) =>
                navigate({ search: (prev) => ({ ...prev, company: value, page: 1 }) })
              }
            />
          </>
        }
        hasExternalFilters={Boolean(
          (search.name as string)?.trim() ||
          (search.model as string)?.trim() ||
          (search.company as string)?.trim()
        )}
        onResetExternalFilters={() =>
          navigate({
            search: (prev) => ({
              ...prev,
              company: undefined,
              model: undefined,
              name: undefined,
              page: 1,
            }),
          })
        }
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
              table.getRowModel().rows.map((row: Row<Rocket>) => (
                <TableRow
                  key={row.id}
                  className="group/row cursor-pointer"
                  onClick={() => {
                    if (window.getSelection()?.toString()) {
                      return;
                    }
                    onView(row.original.id);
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
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  No rockets.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <DataTablePagination table={table} className="mt-auto" />
    </div>
  );
}

export function RocketsTablePage() {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const canAccess = useCanAccess();
  const canRead = canAccess(adminContractRouter.rockets.paginateRockets, {});
  const canWrite = canAccess(adminContractRouter.rockets.createRocket, {});
  const [modelsOpen, setModelsOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [detailRocketId, setDetailRocketId] = useState<string | null>(null);
  const [modelFilterSearch, setModelFilterSearch] = useState("");
  const [companyFilterSearch, setCompanyFilterSearch] = useState("");
  const [modelFilterOpen, setModelFilterOpen] = useState(false);
  const [companyFilterOpen, setCompanyFilterOpen] = useState(false);

  const page = search.page ?? 1;
  const pageSize = search.pageSize ?? 20;
  const sortBy = parseSortBy(search.sortBy, RocketPaginateSortBySchema);
  const sortDirection = parseSortDirection(search.sortDirection);

  const listQuery = useQuery({
    ...orpc.rockets.paginateRockets.queryOptions({
      input: {
        company: typeof search.company === "string" ? search.company : undefined,
        limit: pageSize,
        model: typeof search.model === "string" ? search.model : undefined,
        name: typeof search.name === "string" ? search.name : undefined,
        page,
        sortBy,
        sortDirection,
      },
    }),
    enabled: canRead,
    placeholderData: keepPreviousData,
  });
  const modelLabelsQuery = useQuery({
    ...orpc.rockets.listRocketLabels.queryOptions({
      input: { field: "model", limit: 10, q: modelFilterSearch.trim() || undefined },
    }),
    enabled: canRead && modelFilterOpen,
  });
  const companyLabelsQuery = useQuery({
    ...orpc.rockets.listRocketLabels.queryOptions({
      input: { field: "company", limit: 10, q: companyFilterSearch.trim() || undefined },
    }),
    enabled: canRead && companyFilterOpen,
  });
  const pageCount = Math.max(1, Math.ceil((listQuery.data?.totalItems ?? 0) / pageSize));

  if (!canRead) {
    return <ForbiddenError />;
  }

  return (
    <>
      <DefaultHeader />
      <RocketModelsDrawer open={modelsOpen} onOpenChange={setModelsOpen} />
      <RocketEditorSheet
        open={editorOpen}
        rocketId={detailRocketId}
        onOpenChange={(next) => {
          setEditorOpen(next);
          if (!next) {
            setDetailRocketId(null);
          }
        }}
        onRocketCreated={(rocketId) => {
          setDetailRocketId(rocketId);
          setEditorOpen(true);
        }}
      />
      <Main className="flex flex-1 flex-col gap-4 sm:gap-6">
        <PageTitleBar
          title="Rockets"
          actions={
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setModelsOpen(true)}>
                Manage models
              </Button>
              {canWrite ? (
                <Button
                  type="button"
                  onClick={() => {
                    setDetailRocketId(null);
                    setEditorOpen(true);
                  }}
                >
                  New rocket
                </Button>
              ) : null}
            </div>
          }
        />
        <RocketsTable
          data={listQuery.data?.items ?? []}
          isPending={listQuery.isPending}
          navigate={navigate}
          onView={(rocketId) => {
            setDetailRocketId(rocketId);
            setEditorOpen(true);
          }}
          pageCount={pageCount}
          search={search}
          totalRowCount={listQuery.data?.totalItems ?? 0}
          modelFilterOptions={modelLabelsQuery.data?.items ?? []}
          companyFilterOptions={companyLabelsQuery.data?.items ?? []}
          onModelSearchChange={setModelFilterSearch}
          onCompanySearchChange={setCompanyFilterSearch}
          onModelFilterOpenChange={setModelFilterOpen}
          onCompanyFilterOpenChange={setCompanyFilterOpen}
        />
      </Main>
    </>
  );
}

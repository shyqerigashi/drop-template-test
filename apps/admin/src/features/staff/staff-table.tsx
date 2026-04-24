import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import { Trash2, UserPen, UserPlus } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import {
  DataTableColumnHeader,
  DataTablePagination,
  DataTableToolbar,
} from "@/components/data-table";
import { DefaultHeader } from "@/components/layout/default-header";
import { Main } from "@/components/layout/main";
import { PageTitleBar } from "@/components/layout/page-title-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ForbiddenError } from "@/features/errors/forbidden";
import { usePersistedColumnVisibility } from "@/hooks/use-persisted-column-visibility";
import { type NavigateFn, useTableUrlState } from "@/hooks/use-table-url-state";
import { orpc } from "@/lib/api/orpc";
import { useSession } from "@/lib/auth/client";
import { useCanAccess, type CanAccess } from "@/lib/auth/procedure-access";
import { cn } from "@/lib/utils/cn";
import {
  commaListDeserialize,
  commaListSerialize,
  commaSeparatedParamToList,
} from "@/lib/utils/comma-list-url";
import { formatDateTime } from "@/lib/utils/format-date-time";
import { handleServerError } from "@/lib/utils/handle-server-error";
import { parseSortBy, parseSortDirection } from "@/lib/utils/table-url-sort";
import { StaffListSortBySchema, StaffRoleSchema } from "~/modules/staff/staff.models";

import {
  connectedAccountProviderOptions,
  staffDirectoryRoleDisplay,
  staffDirectoryRoleOptions,
} from "./data/data";
import { type Staff } from "./data/schema";
import { StaffEditorSheet } from "./staff-editor-sheet";

const route = getRouteApi("/staff/");

const STAFF_TABLE_COLUMN_VISIBILITY_KEY = "admin:table:staff:columnVisibility";

/** Staff index directory: URL + toolbar column filters for this table only. */
const STAFF_DIRECTORY_TABLE_URL_COLUMN_FILTERS = [
  { columnId: "email", searchKey: "email", type: "string" as const },
  {
    columnId: "roles",
    deserialize: commaListDeserialize,
    searchKey: "roles",
    serialize: commaListSerialize,
    type: "array" as const,
  },
  {
    columnId: "connectedAccounts",
    deserialize: commaListDeserialize,
    searchKey: "accounts",
    serialize: commaListSerialize,
    type: "array" as const,
  },
];

const STAFF_DIRECTORY_TOOLBAR_FACETED_FILTERS = [
  {
    columnId: "roles",
    options: [...staffDirectoryRoleOptions],
    title: "Roles",
  },
  {
    columnId: "connectedAccounts",
    options: [...connectedAccountProviderOptions],
    title: "Accounts",
  },
];

function StaffPrimaryButtons({ canEdit, onInvite }: { canEdit: boolean; onInvite: () => void }) {
  if (!canEdit) {
    return null;
  }

  return (
    <div className="flex gap-2">
      <Button className="space-x-1" onClick={onInvite}>
        <span>Invite staff</span> <UserPlus size={18} />
      </Button>
    </div>
  );
}

function StaffRowActions({
  canAccess,
  onDeleteRow,
  onEditRow,
  row,
}: {
  canAccess: CanAccess;
  onDeleteRow: (rowData: Staff) => void;
  onEditRow: (rowData: Staff) => void;
  row: Row<Staff>;
}) {
  const { staffId } = row.original;
  const canEditStaff = canAccess(adminContractRouter.staff.updateStaff, {
    staffId,
  });
  const canDeleteStaff = canAccess(adminContractRouter.staff.deleteStaff, {
    staffId,
  });

  if (!canEditStaff && !canDeleteStaff) {
    return null;
  }

  return (
    <div
      className="inline-flex shrink-0 items-center justify-end gap-2"
      onClick={(event) => {
        event.stopPropagation();
      }}
    >
      {canEditStaff ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            onEditRow(row.original);
          }}
        >
          <UserPen />
          Edit
        </Button>
      ) : null}
      {canDeleteStaff ? (
        <Button
          type="button"
          size="sm"
          variant="destructive"
          onClick={() => {
            onDeleteRow(row.original);
          }}
        >
          <Trash2 />
          Delete
        </Button>
      ) : null}
    </div>
  );
}

function buildStaffColumns(
  canAccess: CanAccess,
  rowActions: {
    onDeleteRow: (rowData: Staff) => void;
    onEditRow: (rowData: Staff) => void;
  }
): ColumnDef<Staff>[] {
  return [
    {
      accessorKey: "email",
      cell: ({ row }) => {
        const verified = row.original.emailVerified;
        return (
          <div className="flex w-fit items-center gap-1.5 ps-2 text-nowrap">
            <span>{row.getValue("email")}</span>
            {!verified ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span
                    className="text-muted-foreground cursor-help text-sm font-medium"
                    aria-label="Email not verified"
                  >
                    ?
                  </span>
                </TooltipTrigger>
                <TooltipContent>Email not verified</TooltipContent>
              </Tooltip>
            ) : null}
          </div>
        );
      },
      enableHiding: false,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Email" />,
    },
    {
      accessorKey: "name",
      cell: ({ row }) => (
        <div className="max-w-48 truncate ps-2 text-sm">{row.getValue("name")}</div>
      ),
      enableHiding: false,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Name" />,
    },
    {
      accessorFn: (row) => row.roles,
      cell: ({ row }) => {
        const list = row.original.roles;
        return (
          <div className="flex max-w-md flex-wrap gap-1 ps-2">
            {list.length === 0 ? (
              <span className="text-muted-foreground text-sm">—</span>
            ) : (
              list.map((role) => {
                const { Icon, label } = staffDirectoryRoleDisplay(role);
                return (
                  <Badge
                    key={role}
                    variant="secondary"
                    className="inline-flex items-center gap-1.5 font-normal"
                  >
                    <Icon className="text-muted-foreground size-3.5 shrink-0" aria-hidden />
                    {label}
                  </Badge>
                );
              })
            )}
          </div>
        );
      },
      enableSorting: false,
      filterFn: (row, _columnId, filterValue) => {
        const selected = filterValue as string[] | undefined;
        if (!selected?.length) {
          return true;
        }
        return row.original.roles.some((role) => selected.includes(role));
      },
      getUniqueValues: (row) => row.roles,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Roles" />,
      id: "roles",
    },
    {
      accessorKey: "staffId",
      cell: ({ row }) => (
        <div className="text-muted-foreground max-w-40 truncate ps-2 font-mono text-xs">
          {row.getValue("staffId")}
        </div>
      ),
      header: ({ column }) => <DataTableColumnHeader column={column} title="ID" />,
      meta: { label: "ID" },
    },
    {
      accessorKey: "createdAt",
      cell: ({ row }) => (
        <div className="text-muted-foreground ps-2 text-sm">
          {formatDateTime(row.original.createdAt)}
        </div>
      ),
      header: ({ column }) => <DataTableColumnHeader column={column} title="Created" />,
      meta: { label: "Created" },
    },
    {
      accessorKey: "updatedAt",
      cell: ({ row }) => (
        <div className="text-muted-foreground ps-2 text-sm">
          {formatDateTime(row.original.updatedAt)}
        </div>
      ),
      header: ({ column }) => <DataTableColumnHeader column={column} title="Updated" />,
      meta: { label: "Updated" },
    },
    {
      accessorFn: (row) => row.connectedAccounts.map((a) => a.providerId).join(", "),
      cell: ({ row }) => {
        const accounts = row.original.connectedAccounts;
        return (
          <div className="flex max-w-xs flex-wrap gap-1 ps-2">
            {accounts.length === 0 ? (
              <span className="text-muted-foreground text-sm">—</span>
            ) : (
              accounts.map((a) => (
                <Badge key={a.providerId} variant="outline" className="font-mono text-xs">
                  {a.providerId}
                </Badge>
              ))
            )}
          </div>
        );
      },
      filterFn: (row, _columnId, filterValue) => {
        const selected = filterValue as string[] | undefined;
        if (!selected?.length) {
          return true;
        }
        const ids = new Set(row.original.connectedAccounts.map((a) => a.providerId));
        return selected.some((s) => ids.has(s));
      },
      getUniqueValues: (row) => row.connectedAccounts.map((a) => a.providerId),
      header: ({ column }) => <DataTableColumnHeader column={column} title="Accounts" />,
      id: "connectedAccounts",
      meta: { label: "Connected accounts" },
    },
    {
      cell: ({ row }) => (
        <StaffRowActions
          canAccess={canAccess}
          onDeleteRow={rowActions.onDeleteRow}
          onEditRow={rowActions.onEditRow}
          row={row}
        />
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

function StaffTableInner({
  canAccess,
  data,
  isPending,
  onDeleteRow,
  onEditRow,
  pageCount,
  search,
  navigate,
  totalRowCount,
}: {
  canAccess: CanAccess;
  data: Staff[];
  isPending?: boolean;
  onDeleteRow: (rowData: Staff) => void;
  onEditRow: (rowData: Staff) => void;
  pageCount?: number;
  search: Record<string, unknown>;
  navigate: NavigateFn;
  totalRowCount: number;
}) {
  const [columnVisibility, setColumnVisibility] = usePersistedColumnVisibility(
    STAFF_TABLE_COLUMN_VISIBILITY_KEY,
    {
      connectedAccounts: true,
      createdAt: false,
      staffId: false,
      updatedAt: false,
    }
  );
  const rowActions = useMemo(() => ({ onDeleteRow, onEditRow }), [onDeleteRow, onEditRow]);
  const columns = useMemo(() => buildStaffColumns(canAccess, rowActions), [canAccess, rowActions]);

  const {
    columnFilters,
    onColumnFiltersChange,
    pagination,
    onPaginationChange,
    sorting,
    onSortingChange,
    ensurePageInRange,
  } = useTableUrlState({
    columnFilters: [...STAFF_DIRECTORY_TABLE_URL_COLUMN_FILTERS],
    globalFilter: { enabled: false },
    navigate,
    pagination: { defaultPage: 1, defaultPageSize: 10 },
    search,
    sorting: {
      defaultSortBy: "email",
      defaultSortDir: "asc",
      validSortBy: ["createdAt", "email", "name", "updatedAt", "staffId"],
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
    manualPagination: true,
    manualSorting: true,
    onColumnFiltersChange,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange,
    onSortingChange,
    pageCount: pageCount ?? 1,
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
      <DataTableToolbar
        table={table}
        searchPlaceholder="Filter by email..."
        searchKey="email"
        filters={[...STAFF_DIRECTORY_TOOLBAR_FACETED_FILTERS]}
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
              table.getRowModel().rows.map((row) => {
                const canOpenEditor = canAccess(adminContractRouter.staff.updateStaff, {
                  staffId: row.original.staffId,
                });
                return (
                  <TableRow
                    key={row.id}
                    className={cn("group/row", canOpenEditor && "cursor-pointer")}
                    onClick={
                      canOpenEditor
                        ? () => {
                            if (window.getSelection()?.toString()) {
                              return;
                            }
                            onEditRow(row.original);
                          }
                        : undefined
                    }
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
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  No results.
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

function StaffDeleteConfirm({
  currentRow,
  onClosed,
  onOpenChange,
  open,
}: {
  currentRow: Staff;
  onClosed?: () => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}) {
  const queryClient = useQueryClient();

  const deleteMutation = useMutation(
    orpc.staff.deleteStaff.mutationOptions({
      onError: handleServerError,
      onSuccess: () => {
        toast.success("Staff member deleted");
        void queryClient.invalidateQueries({
          queryKey: orpc.staff.key({ type: "query" }),
        });
        onOpenChange(false);
      },
    })
  );

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      onClosed={onClosed}
      title="Delete staff member"
      desc={
        <>
          This permanently deletes{" "}
          <span className="text-foreground font-medium">{currentRow.email}</span> and their sign-in
          accounts and sessions. This cannot be undone.
        </>
      }
      confirmText={deleteMutation.isPending ? "Deleting…" : "Delete"}
      destructive
      handleConfirm={() => {
        deleteMutation.mutate({ staffId: currentRow.staffId });
      }}
      isLoading={deleteMutation.isPending}
    />
  );
}

type StaffOverlayOpen = "add" | "edit" | "delete" | null;

export function StaffDirectory() {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const canAccess = useCanAccess();
  const canReadStaff = canAccess(adminContractRouter.staff.paginateStaff, {});
  const canInviteStaff = canAccess(adminContractRouter.staff.createStaff, {});

  const [overlayOpen, setOverlayOpen] = useState<StaffOverlayOpen>(null);
  const [overlayRow, setOverlayRow] = useState<Staff | null>(null);
  const pendingOverlayRowClearRef = useRef(false);

  const requestCloseRowOverlay = useCallback(() => {
    pendingOverlayRowClearRef.current = true;
    setOverlayOpen(null);
  }, []);

  const flushOverlayRowAfterExit = useCallback(() => {
    if (!pendingOverlayRowClearRef.current) {
      return;
    }
    pendingOverlayRowClearRef.current = false;
    setOverlayRow(null);
  }, []);

  const openInvite = useCallback(() => {
    pendingOverlayRowClearRef.current = false;
    setOverlayRow(null);
    setOverlayOpen("add");
  }, []);

  const session = useSession();
  const isLoggedIn = Boolean(session?.data?.user);

  const accountProviderIdsAnyOf = commaSeparatedParamToList(search.accounts);
  const rolesAnyOf = useMemo(() => {
    const raw = commaSeparatedParamToList(search.roles);
    if (!raw?.length) {
      return undefined;
    }
    const parsed = raw.flatMap((value) => {
      const p = StaffRoleSchema.safeParse(value);
      return p.success ? [p.data] : [];
    });
    return parsed.length ? parsed : undefined;
  }, [search.roles]);

  const { data, isPending } = useQuery({
    ...orpc.staff.paginateStaff.queryOptions({
      input: {
        accountProviderIdsAnyOf: accountProviderIdsAnyOf?.length
          ? accountProviderIdsAnyOf
          : undefined,
        emailFilter:
          typeof search.email === "string" ? search.email.trim() || undefined : undefined,
        limit: search.pageSize ?? 10,
        page: search.page ?? 1,
        populate: ["connectedAccounts"],
        rolesAnyOf,
        sortBy: parseSortBy(search.sortBy, StaffListSortBySchema),
        sortDirection: parseSortDirection(search.sortDir),
      },
    }),
    enabled: canReadStaff && isLoggedIn,
    placeholderData: keepPreviousData,
  });

  if (!canReadStaff) {
    return <ForbiddenError />;
  }

  const staffRows = data?.items ?? [];
  const totalItems = data?.totalItems ?? 0;

  return (
    <>
      <DefaultHeader />

      <Main className="flex flex-1 flex-col gap-4 sm:gap-6">
        <PageTitleBar
          actions={
            canInviteStaff ? <StaffPrimaryButtons canEdit onInvite={openInvite} /> : undefined
          }
          title="Staff"
        />
        <StaffTableInner
          canAccess={canAccess}
          data={staffRows}
          isPending={isPending}
          onDeleteRow={(rowData) => {
            pendingOverlayRowClearRef.current = false;
            setOverlayRow(rowData);
            setOverlayOpen("delete");
          }}
          onEditRow={(rowData) => {
            pendingOverlayRowClearRef.current = false;
            setOverlayRow(rowData);
            setOverlayOpen("edit");
          }}
          pageCount={Math.ceil(totalItems / (search.pageSize ?? 10)) || 1}
          search={search}
          navigate={navigate}
          totalRowCount={totalItems}
        />
      </Main>

      <StaffEditorSheet
        key="staff-add"
        open={overlayOpen === "add"}
        onOpenChange={(next) => {
          if (!next) {
            setOverlayOpen(null);
          }
        }}
      />

      {overlayRow ? (
        <StaffEditorSheet
          key={`staff-edit-${overlayRow.staffId}`}
          currentRow={overlayRow}
          open={overlayOpen === "edit"}
          onClosed={flushOverlayRowAfterExit}
          onOpenChange={(next) => {
            if (!next) {
              requestCloseRowOverlay();
            }
          }}
        />
      ) : null}

      {overlayRow ? (
        <StaffDeleteConfirm
          key={`staff-delete-${overlayRow.staffId}`}
          currentRow={overlayRow}
          open={overlayOpen === "delete"}
          onClosed={flushOverlayRowAfterExit}
          onOpenChange={(next) => {
            if (!next) {
              requestCloseRowOverlay();
            }
          }}
        />
      ) : null}
    </>
  );
}

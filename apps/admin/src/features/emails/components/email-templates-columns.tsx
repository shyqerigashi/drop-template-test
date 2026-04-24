import { Link } from "@tanstack/react-router";
import { type ColumnDef } from "@tanstack/react-table";

import { DataTableColumnHeader } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

import { sendModeLabel } from "../data/data";
import { type EmailTemplateListItem } from "../data/schema";

export function buildEmailTemplatesColumns(): ColumnDef<EmailTemplateListItem>[] {
  return [
    {
      accessorKey: "title",
      cell: ({ row }) => <span className="font-medium">{row.getValue("title")}</span>,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Title" />,
      meta: { label: "Title" },
    },
    {
      accessorKey: "id",
      cell: ({ row }) => (
        <span className="text-muted-foreground font-mono text-sm">{row.getValue("id")}</span>
      ),
      header: ({ column }) => <DataTableColumnHeader column={column} title="Id" />,
      meta: {
        className: cn("hidden md:table-cell"),
        label: "Id",
        thClassName: "hidden md:table-cell",
      },
    },
    {
      accessorFn: (row) => row.defaultProviderId ?? "__none__",
      cell: ({ row }) => (
        <span className="text-muted-foreground">{row.original.defaultProviderId ?? "—"}</span>
      ),
      filterFn: (row, _columnId, filterValue) => {
        const selected = filterValue as string[] | undefined;
        if (!selected?.length) {
          return true;
        }
        const normalized = row.original.defaultProviderId ?? "__none__";
        return selected.includes(normalized);
      },
      getUniqueValues: (row) => [row.defaultProviderId ?? "__none__"],
      header: ({ column }) => <DataTableColumnHeader column={column} title="Default provider" />,
      id: "provider",
      meta: {
        className: cn("hidden lg:table-cell"),
        label: "Default provider",
        thClassName: "hidden lg:table-cell",
      },
    },
    {
      accessorKey: "sendMode",
      cell: ({ row }) => (
        <span className="text-muted-foreground text-sm">
          {sendModeLabel(row.original.sendMode)}
        </span>
      ),
      filterFn: (row, columnId, filterValue) => {
        const selected = filterValue as string[] | undefined;
        if (!selected?.length) {
          return true;
        }
        return selected.includes(row.getValue(columnId));
      },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Send mode" />,
      meta: {
        className: cn("hidden sm:table-cell"),
        label: "Send mode",
        thClassName: "hidden sm:table-cell",
      },
    },
    {
      cell: ({ row }) => (
        <div className="text-end">
          <Button asChild size="sm">
            <Link params={{ templateId: row.original.id }} to="/emails/$templateId/send">
              Use
            </Link>
          </Button>
        </div>
      ),
      enableHiding: false,
      enableSorting: false,
      header: () => <div className="text-end">Actions</div>,
      id: "actions",
      meta: { className: "w-[120px]", label: "Actions" },
    },
  ];
}

import { type ColumnDef } from "@tanstack/react-table";
import { ExternalLink } from "lucide-react";

import { ActorCell } from "@/components/actor-cell";
import { DataTableColumnHeader } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/utils/format-date-time";
import { type MediaAdminItem } from "~/common/storage/media/admin/media.admin.models";

function formatBytes(n: number | undefined): string {
  if (n == null) {
    return "—";
  }
  if (n < 1024) {
    return `${n} B`;
  }
  if (n < 1024 * 1024) {
    return `${(n / 1024).toFixed(1)} KB`;
  }
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function shortenId(id: string): string {
  return id.length > 14 ? `${id.slice(0, 10)}…` : id;
}

export interface BuildMediaColumnsOptions {
  onViewMedia: (row: MediaAdminItem) => void;
  viewActionPending: boolean;
}

export function buildMediaColumns({
  onViewMedia,
  viewActionPending,
}: BuildMediaColumnsOptions): ColumnDef<MediaAdminItem>[] {
  return [
    {
      accessorKey: "resourceKey",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Resource key" />,
      id: "resourceKey",
      meta: { label: "Resource key" },
    },
    {
      accessorKey: "originalFileName",
      cell: ({ row }) => (
        <span className="max-w-[200px] truncate" title={row.original.originalFileName}>
          {row.original.originalFileName ?? "—"}
        </span>
      ),
      header: ({ column }) => <DataTableColumnHeader column={column} title="Original file" />,
      id: "originalFileName",
      meta: { label: "Original file" },
    },
    {
      accessorKey: "mimeType",
      cell: ({ row }) => (
        <span className="max-w-[180px] truncate" title={row.original.mimeType}>
          {row.original.mimeType ?? "—"}
        </span>
      ),
      header: ({ column }) => <DataTableColumnHeader column={column} title="MIME" />,
      id: "mimeType",
      meta: { label: "MIME" },
    },
    {
      accessorKey: "sizeBytes",
      cell: ({ row }) => (
        <span className="text-right tabular-nums">{formatBytes(row.original.sizeBytes)}</span>
      ),
      header: ({ column }) => <DataTableColumnHeader column={column} title="Size" />,
      id: "sizeBytes",
      meta: { label: "Size" },
    },
    {
      accessorKey: "createdAt",
      cell: ({ row }) => (
        <span className="text-muted-foreground tabular-nums">
          {formatDateTime(row.original.createdAt)}
        </span>
      ),
      header: ({ column }) => <DataTableColumnHeader column={column} title="Created" />,
      id: "createdAt",
      meta: { label: "Created" },
    },
    {
      accessorKey: "id",
      cell: ({ row }) => (
        <span className="font-mono text-xs" title={row.original.id}>
          {shortenId(row.original.id)}
        </span>
      ),
      header: ({ column }) => <DataTableColumnHeader column={column} title="Id" />,
      id: "id",
      meta: { label: "Id" },
    },
    {
      accessorKey: "resourceRole",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Resource role" />,
      id: "resourceRole",
      meta: { label: "Resource role" },
    },
    {
      accessorKey: "resourceType",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Resource type" />,
      id: "resourceType",
      meta: { label: "Resource type" },
    },
    {
      accessorKey: "actorId",
      cell: ({ row }) => (
        <ActorCell actorId={row.original.actorId} actorType={row.original.actorType} />
      ),
      header: ({ column }) => <DataTableColumnHeader column={column} title="Actor" />,
      id: "actorId",
      meta: { label: "Actor" },
    },
    {
      accessorKey: "provider",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Provider" />,
      id: "provider",
      meta: { label: "Provider" },
    },
    {
      accessorKey: "deletedAt",
      cell: ({ row }) => {
        const v = row.original.deletedAt;
        return (
          <span className="text-muted-foreground tabular-nums" title={v}>
            {v ? formatDateTime(v) : "—"}
          </span>
        );
      },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Deleted" />,
      id: "deletedAt",
      meta: { label: "Deleted" },
    },
    {
      accessorKey: "validatedAt",
      cell: ({ row }) => {
        const v = row.original.validatedAt;
        return (
          <span className="text-muted-foreground tabular-nums" title={v}>
            {v ? formatDateTime(v) : "—"}
          </span>
        );
      },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Validated" />,
      id: "validatedAt",
      meta: { label: "Validated" },
    },
    {
      accessorKey: "uploadedAt",
      cell: ({ row }) => {
        const v = row.original.uploadedAt;
        return (
          <span className="text-muted-foreground tabular-nums" title={v}>
            {v ? formatDateTime(v) : "—"}
          </span>
        );
      },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Uploaded" />,
      id: "uploadedAt",
      meta: { label: "Uploaded" },
    },
    {
      cell: ({ row }) => {
        const canView = Boolean(row.original.uploadedAt && row.original.mimeType);
        return (
          <div className="flex justify-end gap-2">
            <Button
              className="gap-1.5"
              disabled={!canView || viewActionPending}
              onClick={(e) => {
                e.stopPropagation();
                onViewMedia(row.original);
              }}
              size="sm"
              type="button"
              variant="outline"
            >
              <ExternalLink className="size-4" aria-hidden />
              View
            </Button>
          </div>
        );
      },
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

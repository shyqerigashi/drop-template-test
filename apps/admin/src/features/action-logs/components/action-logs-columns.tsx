import { type ColumnDef } from "@tanstack/react-table";

import { ActorCell } from "@/components/actor-cell";
import { DataTableColumnHeader } from "@/components/data-table";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format-date-time";
import { type ActionLogListItem } from "~/common/action-log/action-log.models";

function levelVariant(level: string): "default" | "destructive" | "outline" | "secondary" {
  if (level === "error" || level === "fatal") {
    return "destructive";
  }
  if (level === "warn") {
    return "secondary";
  }
  return "outline";
}

export function buildActionLogsColumns(): ColumnDef<ActionLogListItem>[] {
  return [
    {
      accessorKey: "createdAt",
      cell: ({ row }) => (
        <span className="text-muted-foreground tabular-nums">
          {formatDateTime(row.getValue("createdAt"))}
        </span>
      ),
      header: ({ column }) => <DataTableColumnHeader column={column} title="Time" />,
      id: "createdAt",
      meta: { label: "Time" },
    },
    {
      accessorKey: "level",
      cell: ({ row }) => (
        <Badge variant={levelVariant(row.original.level)}>{row.original.level}</Badge>
      ),
      header: ({ column }) => <DataTableColumnHeader column={column} title="Level" />,
      id: "level",
      meta: { label: "Level" },
    },
    {
      accessorKey: "source",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Source" />,
      id: "source",
      meta: { label: "Source" },
    },
    {
      accessorKey: "summary",
      cell: ({ row }) => <span className="font-medium">{row.original.summary}</span>,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Summary" />,
      id: "summary",
      meta: { label: "Summary" },
    },
    {
      accessorKey: "actorType",
      cell: ({ row }) => (
        <ActorCell actorId={row.original.actorId} actorType={row.original.actorType} />
      ),
      header: ({ column }) => <DataTableColumnHeader column={column} title="Actor" />,
      id: "actorType",
      meta: {
        className: cn("hidden lg:table-cell"),
        label: "Actor",
        tdClassName: "hidden lg:table-cell",
        thClassName: "hidden lg:table-cell",
      },
    },
  ];
}

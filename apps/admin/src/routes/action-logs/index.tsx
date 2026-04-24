import { createFileRoute } from "@tanstack/react-router";
import z from "zod";

import { ActionLogsListPage } from "@/features/action-logs/action-logs-list-page";

const actionLogsSearchSchema = z.object({
  actor: z.string().optional().catch(""),
  from: z.string().optional().catch(""),
  level: z.string().optional().catch(""),
  page: z.number().optional().catch(1),
  pageSize: z.number().optional().catch(20),
  source: z.string().optional().catch(""),
  sortBy: z.string().optional().catch(""),
  sortDir: z.string().optional().catch(""),
  to: z.string().optional().catch(""),
});

export const Route = createFileRoute("/action-logs/")({
  component: ActionLogsListPage,
  validateSearch: actionLogsSearchSchema,
});

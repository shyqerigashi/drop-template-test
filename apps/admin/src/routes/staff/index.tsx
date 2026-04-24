import { createFileRoute } from "@tanstack/react-router";
import z from "zod";

import { StaffDirectory } from "@/features/staff/staff-table";

const staffSearchSchema = z.object({
  accounts: z.string().optional().catch(""),
  email: z.string().optional().catch(""),
  page: z.number().optional().catch(1),
  pageSize: z.number().optional().catch(10),
  roles: z.string().optional().catch(""),
  sortBy: z.string().optional().catch(""),
  sortDir: z.string().optional().catch(""),
});

export const Route = createFileRoute("/staff/")({
  component: StaffDirectory,
  validateSearch: staffSearchSchema,
});

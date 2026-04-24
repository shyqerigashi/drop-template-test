import { createFileRoute } from "@tanstack/react-router";
import z from "zod";

import { RocketsTablePage } from "@/features/rockets/rockets-table";

const rocketsSearchSchema = z.object({
  page: z.number().optional().catch(1),
  pageSize: z.number().optional().catch(20),
  sortBy: z.string().optional().catch(""),
  sortDirection: z.string().optional().catch(""),
  name: z.string().optional().catch(""),
  model: z.string().optional().catch(""),
  company: z.string().optional().catch(""),
});

export const Route = createFileRoute("/rockets/")({
  component: RocketsTablePage,
  validateSearch: rocketsSearchSchema,
});

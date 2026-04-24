import { createFileRoute } from "@tanstack/react-router";
import z from "zod";

import { MediaListPage } from "@/features/media/media-list-page";

const nullableColumnSearch = z
  .union([z.enum(["is_null", "is_not_null"]), z.literal("")])
  .optional()
  .transform((v) => (v === "" || v === undefined ? undefined : v));

const mediaSearchSchema = z.object({
  actor: z.string().optional().catch(""),
  deleted: nullableColumnSearch,
  mimeType: z.string().optional().catch(""),
  page: z.number().optional().catch(1),
  pageSize: z.number().optional().catch(20),
  provider: z.string().optional().catch(""),
  resourceRole: z.string().optional().catch(""),
  resourceType: z.string().optional().catch(""),
  sortBy: z.string().optional().catch(""),
  sortDirection: z.string().optional().catch(""),
  uploaded: nullableColumnSearch,
  validated: nullableColumnSearch,
});

export const Route = createFileRoute("/media/")({
  component: MediaListPage,
  validateSearch: mediaSearchSchema,
});

import { z } from "zod";

import { ListLabelsInputSchema } from "~/common/database/utils/labels.models";
import {
  ListSortDirectionSchema,
  PaginationInputSchema,
} from "~/common/database/utils/pagination.models";

export const MediaFieldFetchSchema = z.object({
  mediaId: z.string(),
  procedure: z.literal("media.getMediaDownloadUrl"),
});
export type MediaFieldFetch = z.infer<typeof MediaFieldFetchSchema>;

export const MediaFieldValueSchema = z.object({
  mediaId: z.string(),
  mimeType: z.string().optional(),
  fetch: MediaFieldFetchSchema,
});
export type MediaFieldValue = z.infer<typeof MediaFieldValueSchema>;

/** Fields supported by **media** `listLabels` (distinct values / provider list). */
export const MediaListLabelsFieldSchema = z.enum([
  "mimeType",
  "provider",
  "resourceType",
  "resourceRole",
]);
export type MediaListLabelsField = z.infer<typeof MediaListLabelsFieldSchema>;

export const MediaListLabelsInputSchema = ListLabelsInputSchema.extend({
  field: MediaListLabelsFieldSchema,
});
export type MediaListLabelsInput = z.infer<typeof MediaListLabelsInputSchema>;

/**
 * Per nullable timestamp column: **`is_null`** → `IS NULL`, **`is_not_null`** → `IS NOT NULL`.
 * Omitted **`uploaded`** / **`validated`**: no predicate. Omitted **`deleted`**: default **`deleted_at IS NULL`**
 * (non–soft-deleted rows only).
 */
export const MediaNullableColumnFilterSchema = z.enum(["is_null", "is_not_null"]);
export type MediaNullableColumnFilter = z.infer<typeof MediaNullableColumnFilterSchema>;

export const MediaPaginateSortBySchema = z.enum([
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
]);

export type MediaPaginateSortBy = z.infer<typeof MediaPaginateSortBySchema>;

export const MediaPaginateInputSchema = PaginationInputSchema.extend({
  actorId: z.string().optional(),
  actorType: z.string().optional(),
  deleted: MediaNullableColumnFilterSchema.optional(),
  mimeType: z.string().optional(),
  provider: z.string().optional(),
  resourceRole: z.string().optional(),
  resourceId: z.string().optional(),
  resourceType: z.string().optional(),
  sortBy: MediaPaginateSortBySchema.optional(),
  sortDirection: ListSortDirectionSchema.optional(),
  uploaded: MediaNullableColumnFilterSchema.optional(),
  validated: MediaNullableColumnFilterSchema.optional(),
});
export type MediaPaginateInput = z.infer<typeof MediaPaginateInputSchema>;

export const MediaProviderKeySchema = z
  .string()
  .trim()
  .min(1)
  .max(255)
  .regex(/^[a-z0-9._/-]+$/)
  .refine(
    (value) =>
      value
        .split("/")
        .filter((segment) => segment.length > 0)
        .every((segment) => !/^\.+$/.test(segment)),
    { message: "provider key contains invalid dot-only path segment" }
  );
export type MediaProviderKey = z.infer<typeof MediaProviderKeySchema>;

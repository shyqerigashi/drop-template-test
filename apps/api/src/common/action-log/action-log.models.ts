import { z } from "zod";

import { ListLabelsInputSchema } from "~/common/database/utils/labels.models";
import {
  ListSortDirectionSchema,
  PaginationInputSchema,
  createPaginatedResponseSchema,
} from "~/common/database/utils/pagination.models";

export const ACTION_LOG_LEVEL_VALUES = [
  "trace",
  "debug",
  "info",
  "warn",
  "error",
  "fatal",
] as const;

export const ActionLogLevelSchema = z.enum(ACTION_LOG_LEVEL_VALUES);
export type ActionLogLevel = z.infer<typeof ActionLogLevelSchema>;

/** Query param / JSON: invalid or empty → dropped so list calls are not rejected. */
const ActionLogOptionalIsoInstantSchema = z.preprocess((val: unknown) => {
  if (val == null || val === "") {
    return undefined;
  }
  if (typeof val !== "string") {
    return undefined;
  }
  const t = Date.parse(val);
  return Number.isNaN(t) ? undefined : val;
}, z.string().optional());

export const ActionLogListItemSchema = z.object({
  actorId: z.string().optional(),
  actorType: z.string().optional(),
  createdAt: z.string(),
  id: z.string(),
  level: ActionLogLevelSchema,
  source: z.string(),
  summary: z.string(),
});
export type ActionLogListItem = z.infer<typeof ActionLogListItemSchema>;

export const ActionLogDetailSchema = ActionLogListItemSchema.extend({
  payload: z.record(z.string(), z.unknown()),
});
export type ActionLogDetail = z.infer<typeof ActionLogDetailSchema>;

export const ActionLogListSortBySchema = z.enum([
  "createdAt",
  "level",
  "source",
  "summary",
  "actorType",
]);
export type ActionLogListSortBy = z.infer<typeof ActionLogListSortBySchema>;

export const ActionLogListInputSchema = PaginationInputSchema.extend({
  actorId: z.string().optional(),
  actorType: z.string().optional(),
  createdAfter: ActionLogOptionalIsoInstantSchema,
  createdBefore: ActionLogOptionalIsoInstantSchema,
  level: ActionLogLevelSchema.optional(),
  sortBy: ActionLogListSortBySchema.optional(),
  sortDirection: ListSortDirectionSchema.optional(),
  /** Exact match when filtering by a known source (e.g. autocomplete selection). */
  source: z.string().optional(),
});
export type ActionLogListInput = z.infer<typeof ActionLogListInputSchema>;

/** Fields supported by action-log **`listLabels`** (distinct **`source`** values today). */
export const ActionLogListLabelsFieldSchema = z.enum(["source"]);
export type ActionLogListLabelsField = z.infer<typeof ActionLogListLabelsFieldSchema>;

export const ActionLogListLabelsInputSchema = ListLabelsInputSchema.extend({
  field: ActionLogListLabelsFieldSchema,
});
export type ActionLogListLabelsInput = z.infer<typeof ActionLogListLabelsInputSchema>;

export const ActionLogListOutputSchema = createPaginatedResponseSchema(ActionLogListItemSchema);
export type ActionLogListOutput = z.infer<typeof ActionLogListOutputSchema>;

export const GetActionLogInputSchema = z.object({
  logId: z.string().min(1),
});
export type GetActionLogInput = z.infer<typeof GetActionLogInputSchema>;

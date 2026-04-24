import { z } from "zod";

import {
  ListSortDirectionSchema,
  PaginationInputSchema,
  createPaginatedResponseSchema,
} from "~/common/database/utils/pagination.models";

export const STAFF_ROLES = {
  SUPER_ADMIN: "super_admin",
  STAFF_ADMIN: "staff_admin",
} as const;

export const StaffRoleSchema = z.enum(Object.values(STAFF_ROLES));
export type StaffRole = z.infer<typeof StaffRoleSchema>;

export const StaffConnectedAccountSchema = z.object({
  providerId: z.string(),
});
export type StaffConnectedAccount = z.infer<typeof StaffConnectedAccountSchema>;

/** Staff directory row; optional columns only when the client passes `populate`. */
export const StaffSchema = z.object({
  staffId: z.string(),
  connectedAccounts: z.array(StaffConnectedAccountSchema),
  createdAt: z.string(),
  email: z.string(),
  emailVerified: z.boolean(),
  name: z.string(),
  /** May include legacy or future role ids not in {@link StaffRoleSchema}. */
  roles: z.array(z.string()),
  updatedAt: z.string(),
});
export type Staff = z.infer<typeof StaffSchema>;

export const StaffListPopulateItemSchema = z.enum(["connectedAccounts"]);
export type StaffListPopulateItem = z.infer<typeof StaffListPopulateItemSchema>;

export const StaffListSortBySchema = z.enum(["email", "name", "staffId", "createdAt", "updatedAt"]);
export type StaffListSortBy = z.infer<typeof StaffListSortBySchema>;

/** Optional on each procedure: omit, `null`, or `[]` loads no optional columns; request e.g. `["connectedAccounts"]` explicitly. */
export const StaffPopulateSchema = z.array(StaffListPopulateItemSchema).nullish();

export const CreateStaffInputSchema = z.object({
  email: z.email(),
  name: z.string().min(1, "Name is required."),
  populate: StaffPopulateSchema,
  roles: z.array(StaffRoleSchema).default([]),
});
export type CreateStaffInput = z.infer<typeof CreateStaffInputSchema>;

export const StaffIdInputSchema = z.object({
  staffId: z.string(),
});
export type StaffIdInput = z.infer<typeof StaffIdInputSchema>;

export const DeleteStaffInputSchema = StaffIdInputSchema;
export type DeleteStaffInput = z.infer<typeof DeleteStaffInputSchema>;

export const DeleteStaffOutputSchema = z.object({ deleted: z.literal(true) });
export type DeleteStaffOutput = z.infer<typeof DeleteStaffOutputSchema>;

export const GetStaffInputSchema = StaffIdInputSchema.extend({
  populate: StaffPopulateSchema,
});
export type GetStaffInput = z.infer<typeof GetStaffInputSchema>;

export const UpdateStaffInputSchema = z.object({
  populate: StaffPopulateSchema,
  /** Same openness as {@link StaffSchema.shape.roles} so unknown roles round-trip. */
  roles: z.array(z.string()).optional(),
  staffId: z.string(),
});
export type UpdateStaffInput = z.infer<typeof UpdateStaffInputSchema>;

export const StaffListInputSchema = PaginationInputSchema.extend({
  /** Match staff whose linked accounts include any of these provider ids (OR). */
  accountProviderIdsAnyOf: z.array(z.string()).optional(),
  emailFilter: z.string().optional(),
  populate: StaffPopulateSchema,
  /** Match staff whose `roles` array overlaps any of these values (OR). */
  rolesAnyOf: z.array(StaffRoleSchema).optional(),
  sortBy: StaffListSortBySchema.optional(),
  sortDirection: ListSortDirectionSchema.optional(),
});
export type StaffListInput = z.infer<typeof StaffListInputSchema>;

export const StaffListOutputSchema = createPaginatedResponseSchema(StaffSchema);
export type StaffListOutput = z.infer<typeof StaffListOutputSchema>;

/** Whether typeahead **`q`** matches **`id`** or **`email`**. */
export const StaffListLabelsListSchema = z.enum(["id", "email"]);
export type StaffListLabelsList = z.infer<typeof StaffListLabelsListSchema>;

/** Option **`label`**: display **`name`** or **`email`**. */
export const StaffListLabelsLabelsSchema = z.enum(["name", "email"]);
export type StaffListLabelsLabels = z.infer<typeof StaffListLabelsLabelsSchema>;

/** Option **`value`**: stable **`id`** or **`email`**. */
export const StaffListLabelsValuesSchema = z.enum(["id", "email"]);
export type StaffListLabelsValues = z.infer<typeof StaffListLabelsValuesSchema>;

export const StaffListLabelsInputSchema = z.object({
  labels: StaffListLabelsLabelsSchema,
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  list: StaffListLabelsListSchema,
  q: z.string().optional(),
  values: StaffListLabelsValuesSchema,
});
export type StaffListLabelsInput = z.infer<typeof StaffListLabelsInputSchema>;

export const StaffListLabelsOptionSchema = z.object({
  label: z.string(),
  value: z.string(),
});
export type StaffListLabelsOption = z.infer<typeof StaffListLabelsOptionSchema>;

export const StaffListLabelsOutputSchema = z.object({
  items: z.array(StaffListLabelsOptionSchema),
});
export type StaffListLabelsOutput = z.infer<typeof StaffListLabelsOutputSchema>;

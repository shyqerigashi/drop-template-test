import { z } from "zod";

import {
  ListSortDirectionSchema,
  PaginationInputSchema,
  createPaginatedResponseSchema,
} from "~/common/database/utils/pagination.models";
import { MediaFieldValueSchema } from "~/common/storage/media/media.models";

export const RocketModelSchema = z.object({
  id: z.string(),
  name: z.string(),
  company: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type RocketModel = z.infer<typeof RocketModelSchema>;

export const RocketImageSchema = MediaFieldValueSchema;
export type RocketImage = z.infer<typeof RocketImageSchema>;

export const RocketSchema = z.object({
  id: z.string(),
  name: z.string(),
  model: RocketModelSchema,
  actorType: z.string().optional(),
  actorId: z.string().optional(),
  director: z
    .object({
      staffId: z.string(),
      name: z.string(),
      email: z.string(),
    })
    .nullable(),
  image: RocketImageSchema.nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Rocket = z.infer<typeof RocketSchema>;

export const GetRocketSchema = RocketSchema.extend({
  gallery: z.array(MediaFieldValueSchema),
});
export type GetRocket = z.infer<typeof GetRocketSchema>;

export const RocketPaginateSortBySchema = z.enum(["name", "createdAt", "updatedAt"]);
export type RocketPaginateSortBy = z.infer<typeof RocketPaginateSortBySchema>;

export const RocketPaginateInputSchema = PaginationInputSchema.extend({
  name: z.string().optional(),
  modelId: z.string().optional(),
  model: z.string().optional(),
  company: z.string().optional(),
  sortBy: RocketPaginateSortBySchema.optional(),
  sortDirection: ListSortDirectionSchema.optional(),
});
export type RocketPaginateInput = z.infer<typeof RocketPaginateInputSchema>;

export const RocketPaginateOutputSchema = createPaginatedResponseSchema(RocketSchema);
export type RocketPaginateOutput = z.infer<typeof RocketPaginateOutputSchema>;

export const RocketListLabelsFieldSchema = z.enum(["model", "modelOption", "company"]);
export const RocketListLabelsInputSchema = z.object({
  field: RocketListLabelsFieldSchema,
  q: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
});
export type RocketListLabelsInput = z.infer<typeof RocketListLabelsInputSchema>;

export const RocketByIdInputSchema = z.object({
  rocketId: z.string().min(1),
});
export type RocketByIdInput = z.infer<typeof RocketByIdInputSchema>;

export const CreateRocketInputSchema = z.object({
  name: z.string().min(1),
  modelId: z.string().min(1),
  actorType: z.string().optional(),
  actorId: z.string().optional(),
  imageMediaId: z.string().optional(),
});
export type CreateRocketInput = z.infer<typeof CreateRocketInputSchema>;

export const UpdateRocketInputSchema = RocketByIdInputSchema.extend({
  name: z.string().min(1).optional(),
  modelId: z.string().min(1).optional(),
  actorType: z.string().optional(),
  actorId: z.string().optional(),
  imageMediaId: z.string().optional(),
});
export type UpdateRocketInput = z.infer<typeof UpdateRocketInputSchema>;

export const RocketModelByIdInputSchema = z.object({
  modelId: z.string().min(1),
});
export type RocketModelByIdInput = z.infer<typeof RocketModelByIdInputSchema>;

export const CreateRocketModelInputSchema = z.object({
  name: z.string().min(1),
  company: z.string().min(1),
});
export type CreateRocketModelInput = z.infer<typeof CreateRocketModelInputSchema>;

export const UpdateRocketModelInputSchema = RocketModelByIdInputSchema.extend({
  name: z.string().min(1).optional(),
  company: z.string().min(1).optional(),
});
export type UpdateRocketModelInput = z.infer<typeof UpdateRocketModelInputSchema>;

export const RocketModelPaginateInputSchema = PaginationInputSchema.extend({
  name: z.string().optional(),
  company: z.string().optional(),
});
export type RocketModelPaginateInput = z.infer<typeof RocketModelPaginateInputSchema>;
export const RocketModelPaginateOutputSchema = createPaginatedResponseSchema(RocketModelSchema);

export const RocketDeleteOutputSchema = z.object({ deleted: z.literal(true) });
export type RocketDeleteOutput = z.infer<typeof RocketDeleteOutputSchema>;

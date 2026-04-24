import { z } from "zod";

/**
 * Default pagination values
 */
export const PAGINATION_DEFAULTS = {
  limit: 20,
  limitMax: 100,
  limitMin: 1,
  page: 1,
} as const;

/**
 * Base pagination input schema
 * Use .extend() to add additional filter fields
 * Uses coerce for GET query params (strings -> numbers)
 */
export const PaginationInputSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce
    .number()
    .int()
    .min(PAGINATION_DEFAULTS.limitMin)
    .max(PAGINATION_DEFAULTS.limitMax)
    .optional()
    .default(PAGINATION_DEFAULTS.limit),
  page: z.coerce.number().int().min(1).optional().default(PAGINATION_DEFAULTS.page),
});

export type PaginationInput = z.infer<typeof PaginationInputSchema>;

/** Shared list **`sortDirection`** (URL query / JSON). */
export const ListSortDirectionSchema = z.enum(["asc", "desc"]);
export type ListSortDirection = z.infer<typeof ListSortDirectionSchema>;

/**
 * Pagination metadata schema
 */
export const PaginationMetaSchema = z.object({
  cursor: z.string().optional(),
  limit: z.number().int(),
  nextCursor: z.string().optional(),
  page: z.number().int().optional(),
  totalItems: z.number().int(),
});

export type PaginationMeta = z.infer<typeof PaginationMetaSchema>;

/**
 * Factory function to create a paginated response schema for any data type
 * @param dataSchema - Zod schema for the data items
 * @returns Zod schema for paginated response
 */
export function createPaginatedResponseSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  return PaginationMetaSchema.extend({
    items: z.array(dataSchema),
  });
}

/**
 * Type helper for paginated responses
 */
export interface PaginatedResponse<T> {
  page?: number;
  cursor?: string;
  nextCursor?: string;
  limit: number;
  items: T[];
  totalItems: number;
}

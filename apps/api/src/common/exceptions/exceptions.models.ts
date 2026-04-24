import { z } from "zod";

/** Structured `data` for `NOT_FOUND` when a resource is keyed by id (used in `.errors({ NOT_FOUND: { data } })`). */
export const ResourceNotFoundDataSchema = z.object({
  id: z.string(),
  resource: z.string(),
});

export type ResourceNotFoundData = z.infer<typeof ResourceNotFoundDataSchema>;

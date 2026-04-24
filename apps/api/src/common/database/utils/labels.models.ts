import { z } from "zod";

/** Shared query shape for **`listLabels`**-style autocomplete endpoints (extend with a domain **`field`** schema). */
export const ListLabelsInputSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  q: z.string().optional(),
});
export type ListLabelsInput = z.infer<typeof ListLabelsInputSchema>;

export const ListLabelsOptionItemSchema = z.object({
  label: z.string(),
  value: z.string(),
});
export type ListLabelsOptionItem = z.infer<typeof ListLabelsOptionItemSchema>;

/** Generic **`listLabels`** response (domain modules alias or extend this schema). */
export const ListLabelsOutputSchema = z.object({
  items: z.array(ListLabelsOptionItemSchema),
});
export type ListLabelsOutput = z.infer<typeof ListLabelsOutputSchema>;

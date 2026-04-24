import { z } from "zod";

import { ProviderStatusSchema } from "~/common/utils/provider-status.models";

export const StorageProviderStatusItemSchema = z.object({
  label: z.string(),
  slug: z.string(),
  status: ProviderStatusSchema,
});
export type StorageProviderStatusItem = z.infer<typeof StorageProviderStatusItemSchema>;

export const ListStatusesOutputSchema = z.object({
  providers: z.array(StorageProviderStatusItemSchema),
});
export type ListStatusesOutput = z.infer<typeof ListStatusesOutputSchema>;

export const ListStatusesInputSchema = z.object({});
export type ListStatusesInput = z.infer<typeof ListStatusesInputSchema>;

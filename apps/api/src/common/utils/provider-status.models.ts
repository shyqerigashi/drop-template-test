import { z } from "zod";

/**
 * Generic connectivity / config probe result for pluggable backends (media storage, email, …).
 * Align API responses and admin UI without duplicating shapes per domain.
 */
export const ProviderHealthStateSchema = z.enum(["disabled", "error", "ok", "warning"]);
export type ProviderHealthState = z.infer<typeof ProviderHealthStateSchema>;

export const ProviderStatusDetailSchema = z.object({
  key: z.string(),
  label: z.string(),
  value: z.string(),
});
export type ProviderStatusDetail = z.infer<typeof ProviderStatusDetailSchema>;

export const ProviderStatusSchema = z.object({
  checkedAt: z.string(),
  details: z.array(ProviderStatusDetailSchema),
  message: z.string().optional(),
  ok: ProviderHealthStateSchema,
});
export type ProviderStatus = z.infer<typeof ProviderStatusSchema>;

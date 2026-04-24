import { z } from "zod";

export const StorageConfigSchema = z
  .object({
    storage: z.object({
      /** Must match one of the provider instances passed to `StorageService` at init. */
      defaultProvider: z.string().min(1),
      /** Shared secret for media crypto (e.g. signing download JWTs). Min 32 characters. */
      secret: z.string().min(32),
    }),
  })
  .describe("storage");

export type StorageConfig = z.infer<typeof StorageConfigSchema>;

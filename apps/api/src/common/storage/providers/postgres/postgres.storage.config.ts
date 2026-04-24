import { z } from "zod";

/**
 * Resolved-config slice for {@link PostgresStorageProvider}. Use with `getConfig(PostgresStorageProviderConfigSchema)`.
 *
 * YAML: `media.postgres.enabled` — **defaults to disabled** (same idea as `media.filesystem`).
 */
export const PostgresStorageProviderConfigSchema = z
  .object({
    storage: z.object({
      postgres: z
        .union([
          z.object({
            enabled: z.literal(true),
            /** Defaults to **`postgres`**. */
            slug: z.string().min(1).optional(),
            /** Defaults to **`Postgres`**. */
            label: z.string().min(1).optional(),
          }),
          z.object({
            enabled: z.literal(false),
          }),
        ])
        .default({ enabled: false }),
    }),
  })
  .describe("media provider: postgres");

export type PostgresStorageProviderConfig = z.infer<typeof PostgresStorageProviderConfigSchema>;

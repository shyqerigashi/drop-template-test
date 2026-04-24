import { z } from "zod";

export const FilesystemStorageProviderConfigSchema = z
  .object({
    storage: z.object({
      filesystem: z
        .union([
          z.object({
            enabled: z.boolean().default(true),
            root: z.string().min(1).optional(),
          }),
          z.object({
            enabled: z.literal(false),
          }),
        ])
        .default({ enabled: false }),
    }),
  })
  .describe("media provider: filesystem");

export type FilesystemStorageProviderConfig = z.infer<typeof FilesystemStorageProviderConfigSchema>;

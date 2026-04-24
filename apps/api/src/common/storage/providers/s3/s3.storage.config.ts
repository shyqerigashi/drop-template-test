import { z } from "zod";

export const S3StorageProviderConfigSchema = z
  .object({
    storage: z.object({
      s3: z
        .object({
          /** When false, status reports `ok: "disabled"`; storage methods throw. */
          enabled: z.boolean().default(true),
          bucket: z.string().min(1).optional(),
          keyPrefix: z.string().optional(),
          /** When set, overrides `AWS_REGION` / `AWS_DEFAULT_REGION` for this provider’s client. */
          region: z.string().min(1).optional(),
          /** Custom endpoint (e.g. LocalStack, MinIO). Omit to use the default AWS endpoint for `region`. */
          endpoint: z.string().min(1).optional(),
          /** If both are set, they override the default credential provider chain (e.g. env, instance role). */
          accessKeyId: z.string().min(1).optional(),
          secretAccessKey: z.string().min(1).optional(),
        })
        .optional(),
    }),
  })
  .describe("media provider: s3");

export type S3StorageProviderConfig = z.infer<typeof S3StorageProviderConfigSchema>;

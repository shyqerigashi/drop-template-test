import { z } from "zod";

export const SesEmailProviderConfigSchema = z
  .object({
    emails: z.object({
      sesv2: z
        .union([
          z.object({
            enabled: z.literal(true),
            region: z.string().min(1),
            accessKeyId: z.string().min(1).optional(),
            endpoint: z.string().min(1).optional(),
            secretAccessKey: z.string().min(1).optional(),
          }),
          z.object({
            enabled: z.literal(false),
          }),
        ])
        .default({ enabled: false }),
    }),
  })
  .describe("email provider: ses");

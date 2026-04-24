import { z } from "zod";

export const SmtpEmailProviderConfigSchema = z
  .object({
    host: z.string().min(1),
    port: z.number().int().positive(),
    secure: z.boolean().default(false),
    auth: z
      .object({
        user: z.string().min(1),
        pass: z.string().min(1),
      })
      .optional(),
  })
  .describe("email provider: smtp");

import { z } from "zod";

export const HttpConfigSchema = z
  .object({
    http: z.object({
      port: z.coerce.number().default(3000),
      apiDomain: z.string().min(1),

      apiTitle: z.string().default("API"),
      apiDocsPrefix: z.string().default("/docs"),
      apiAuthPrefix: z.string().default("/auth"),

      webUrl: z.string().min(1),

      // admin
      apiAdminPrefix: z.string().default("/admin/api"),
      adminUrl: z.string().min(1),
      log: z
        .object({
          abort: z.boolean().default(false),
          pretty: z.boolean().default(false),
          response: z.boolean().default(false),
        })
        .default({ abort: false, pretty: false, response: false }),
      debug: z.boolean().default(false),
    }),
  })
  .describe("http");

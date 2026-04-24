import { z } from "zod";

export const DrizzleConfigSchema = z
  .object({
    drizzle: z.object({
      allowEphemeral: z.boolean().default(false),
      allowReset: z.boolean().default(false),
      log: z
        .object({
          query: z.boolean().default(false),
        })
        .default({ query: false }),
      type: z.string().min(1),
      url: z.string().min(1),
    }),
  })
  .describe("drizzle");

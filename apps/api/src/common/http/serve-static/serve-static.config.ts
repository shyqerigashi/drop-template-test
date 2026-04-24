import { z } from "zod";

export const ServeStaticConfigSchema = z.object({
  serveStatic: z
    .object({
      enabled: z.boolean().default(false),
      items: z
        .array(
          z.object({
            url: z.string().min(1),
            file: z.string().min(1).optional(),
            files: z.string().min(1).optional(),
            redirect: z.string().min(1).optional(),
            cache: z.string().min(1).optional(),
            status: z.enum(["404", "403", "401", "500", "444", "200"]).optional(),
          })
        )
        .default([]),
    })
    .default({ enabled: false, items: [] }),
});

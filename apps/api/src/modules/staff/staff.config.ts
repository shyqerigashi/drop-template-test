import { z } from "zod";

import { HttpConfigSchema } from "~/common/http/http.config";

export const StaffConfigSchema = HttpConfigSchema.extend({
  staff: z.object({
    issuer: z.string().optional(),
    google: z
      .union([
        z.object({
          enabled: z.literal(true),
          clientId: z.string().min(1),
          clientSecret: z.string().min(1),
        }),
        z.object({
          enabled: z.literal(false),
        }),
      ])
      .default({ enabled: false }),
    secret: z.string().min(32, "Should be at least 32 characters"),
    signUpDomain: z.string().optional(),
    signUpRoles: z.array(z.string()).optional(),
  }),
})
  .transform((config) => ({
    ...config,
    staff: {
      ...config.staff,
      issuer:
        config.staff.issuer ||
        `${new URL(config.http.apiDomain).origin}${config.http.apiAdminPrefix}${config.http.apiAuthPrefix}`,
    },
  }))
  .describe("staff");

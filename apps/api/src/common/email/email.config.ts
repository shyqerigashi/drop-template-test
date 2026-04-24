import { z } from "zod";

import { ActionLogLevelSchema } from "~/common/action-log/action-log.models";

const emailsSectionSchema = z.object({
  defaultProvider: z.string().min(1),
  defaultFrom: z.string().min(1),
  maxAttachmentBytes: z.number().int().positive().default(10_485_760),
  maxAttachmentCount: z.number().int().positive().default(10),
  /** Minimum severity for persisted action logs for email sends (pino-style levels). */
  logLevel: ActionLogLevelSchema.default("info"),
  /** `simple`: template id + recipients; `detailed`: includes from, provider, payload, etc. */
  logDetail: z.enum(["simple", "detailed"]).default("simple"),
});

export const EmailConfigSchema = z
  .object({
    /** Defaulted when omitted (e.g. test config resolution without an `emails` YAML block). */
    emails: emailsSectionSchema.default({
      defaultFrom: "noreply@localhost",
      defaultProvider: "noop",
      logDetail: "simple",
      logLevel: "info",
      maxAttachmentBytes: 10_485_760,
      maxAttachmentCount: 10,
    }),
  })
  .describe("emails");

export type EmailConfig = z.infer<typeof EmailConfigSchema>;

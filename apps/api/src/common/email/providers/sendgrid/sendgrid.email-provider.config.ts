import { z } from "zod";

export const SendgridEmailProviderConfigSchema = z
  .object({
    apiKey: z.string().min(1),
    /** Registry template id → SendGrid dynamic template id (e.g. `d-xxxxxxxx`). */
    templateIdMap: z.record(z.string().min(1), z.string().min(1)).optional(),
  })
  .describe("email provider: sendgrid");

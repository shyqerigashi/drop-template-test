import { z } from "zod";

export const EmailAttachmentInputSchema = z.object({
  filename: z.string().min(1),
  contentType: z.string().optional(),
  contentBase64: z.string().min(1),
  contentId: z.string().optional(),
  disposition: z.enum(["attachment", "inline"]).optional(),
});

export type EmailAttachmentInput = z.infer<typeof EmailAttachmentInputSchema>;

import { z } from "zod";

import { EmailAttachmentInputSchema } from "~/common/email/email.models";
import { ProviderStatusSchema } from "~/common/utils/provider-status.models";

export const EmailTemplateListItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  /** Preferred provider id when the send request omits `providerId` (keys under `email.providers`). */
  defaultProviderId: z.string().optional(),
  /** JSON Schema for the template's Zod input (for admin tooling). */
  inputJsonSchema: z.unknown(),
  /** Sample payload for admin preview and form defaults (from template registration). */
  adminPreviewPayload: z.unknown().optional(),
  /** Fixed per template: local `mjml` / `html` compile vs provider `template_id`. */
  sendMode: z.enum(["mjml", "html", "template_id"]),
});

export type EmailTemplateListItem = z.infer<typeof EmailTemplateListItemSchema>;

export const EmailProviderListItemSchema = z.object({
  id: z.string(),
  label: z.string(),
  isDefault: z.boolean(),
  supportsCompiledEmail: z.boolean(),
  supportsTemplateReferenceEmail: z.boolean(),
  status: ProviderStatusSchema,
});

export const PreviewTemplateEmailInputSchema = z.object({
  templateId: z.string().min(1),
  templatePayload: z.unknown(),
});

export const PreviewTemplateEmailOutputSchema = z.object({
  html: z.string(),
  subject: z.string(),
});

export const SendTemplateEmailInputSchema = z.object({
  templateId: z.string().min(1),
  to: z.array(z.email()).min(1),
  templatePayload: z.unknown(),
  providerId: z.string().nullish(),
  fromOverride: z.string().nullish(),
  attachments: z.array(EmailAttachmentInputSchema).optional(),
});

export const EmailSendOutputSchema = z.object({
  messageId: z.string().optional(),
  providerId: z.string(),
});

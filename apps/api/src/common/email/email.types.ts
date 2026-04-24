export type EmailAttachmentDisposition = "attachment" | "inline";

/** Internal attachment after API/base64 decoding. */
export interface EmailAttachment {
  filename: string;
  contentType?: string;
  content: Buffer;
  contentId?: string;
  disposition?: EmailAttachmentDisposition;
  description?: string;
}

export interface EmailSendPayload {
  from: string;
  to: string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
}

export interface EmailSendResult {
  messageId?: string;
  providerId: string;
}

/**
 * Argument to {@link EmailProvider.sendTemplate} after Zod validation only (no local MJML/Eta compile).
 * Used for `template_id` registry templates and ESP-managed layouts.
 */
export interface EmailValidatedTemplatePayload {
  templateId: string;
  /** Output of the template registry entry's `inputSchema`. */
  data: unknown;
  from: string;
  to: string[];
  text?: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
  templateTitle: string;
  templateDescription?: string;
}

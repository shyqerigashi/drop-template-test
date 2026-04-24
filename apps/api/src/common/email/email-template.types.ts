import type { ZodType } from "zod";

/** How a registry template is turned into mail before the provider sends it. */
export type EmailTemplateSendMode = "mjml" | "html" | "template_id";

interface EmailTemplateBase {
  id: string;
  title: string;
  description?: string;
  /** When set, template sends use this provider unless the caller passes `providerId`. Must match a key under `email.providers`. */
  defaultProviderId?: string;
  inputSchema: ZodType;
  /** Sample payload for the admin emails UI; must satisfy {@link inputSchema}. */
  adminPreviewPayload?: unknown;
}

/** Local Eta + MJML → HTML, then {@link EmailSendPayload} on a compiled-capable provider. */
export interface EmailTemplateMjml extends EmailTemplateBase {
  sendMode: "mjml";
  mjml: string;
  /** Eta template; data is exposed as `it` (same object as Zod output). */
  subjectTemplate?: string;
}

/** Local Eta on HTML source only, then {@link EmailSendPayload}. */
export interface EmailTemplateHtml extends EmailTemplateBase {
  sendMode: "html";
  html: string;
  subjectTemplate?: string;
}

/** Provider-native template id + validated data → {@link EmailValidatedTemplatePayload}. */
export interface EmailTemplateByProviderId extends EmailTemplateBase {
  sendMode: "template_id";
}

/**
 * Declarative template in the email registry. {@link sendMode} is fixed per template; callers
 * (e.g. admin) must not override it.
 */
export type RegisteredEmailTemplate =
  | EmailTemplateMjml
  | EmailTemplateHtml
  | EmailTemplateByProviderId;

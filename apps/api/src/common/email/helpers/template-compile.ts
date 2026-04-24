import mjml2html from "mjml";

import type { RegisteredEmailTemplate } from "../email-template.types";

import { etaMjml, etaSubject } from "./eta";

export function parseTemplatePayload(template: RegisteredEmailTemplate, rawInput: unknown): object {
  const parsed = template.inputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => i.message).join("; ");
    throw new Error(`Invalid template payload: ${msg}`);
  }
  return parsed.data as object;
}

function subjectForLocalTemplate(
  template: RegisteredEmailTemplate & { sendMode: "mjml" | "html" },
  data: object
): string {
  return template.subjectTemplate
    ? etaSubject.renderString(template.subjectTemplate, data)
    : template.title;
}

/** Eta + optional MJML for registry templates with `sendMode` `mjml` or `html`. */
export async function renderLocalTemplateEmail(
  template: RegisteredEmailTemplate & { sendMode: "mjml" | "html" },
  data: object
): Promise<{ subject: string; html: string }> {
  const subject = subjectForLocalTemplate(template, data);
  if (template.sendMode === "mjml") {
    const mjmlRendered = etaMjml.renderString(template.mjml, data);
    interface MjmlCompileRow {
      formattedMessage: string;
    }
    const { html, errors } = await Promise.resolve(
      mjml2html(mjmlRendered, { validationLevel: "soft" }) as unknown as Promise<{
        errors?: MjmlCompileRow[];
        html: string;
      }>
    );
    if (errors?.length) {
      const detail = errors.map((err) => err.formattedMessage).join("; ");
      throw new Error(`MJML compile failed: ${detail}`);
    }
    return { subject, html };
  }
  const html = etaMjml.renderString(template.html, data);
  return { subject, html };
}

export async function compileEmailTemplate(
  template: RegisteredEmailTemplate,
  rawInput: unknown
): Promise<{ subject: string; html: string; data: unknown }> {
  const data = parseTemplatePayload(template, rawInput);
  if (template.sendMode === "template_id") {
    return {
      data,
      html: "",
      subject: template.title,
    };
  }
  const { subject, html } = await renderLocalTemplateEmail(template, data);
  return { subject, html, data };
}

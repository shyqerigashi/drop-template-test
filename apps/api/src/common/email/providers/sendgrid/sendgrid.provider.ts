import { getConfig } from "~/common/config";
import type { ProviderStatus, ProviderStatusDetail } from "~/common/utils/provider-status.models";

import type {
  EmailAttachment,
  EmailSendPayload,
  EmailSendResult,
  EmailValidatedTemplatePayload,
} from "../../email.types";
import { EmailProvider } from "../email-provider";

import { SendgridEmailProviderConfigSchema } from "./sendgrid.email-provider.config";

function toSendGridAttachments(attachments: EmailAttachment[] | undefined) {
  if (!attachments?.length) {
    return undefined;
  }
  return attachments.map((a) => {
    const row: Record<string, string> = {
      content: a.content.toString("base64"),
      disposition: a.disposition ?? "attachment",
      filename: a.filename,
      type: a.contentType ?? "application/octet-stream",
    };
    if (a.contentId) {
      row.content_id = a.contentId;
    }
    return row;
  });
}

/**
 * Parses `Name <email@domain>` or a plain address into the shape SendGrid Mail Send v3 expects for
 * `from` and `reply_to` (`email` plus optional `name`).
 */
export function sendGridEmailAddress(from: string): { email: string; name?: string } {
  const trimmed = from.trim();
  const angle = trimmed.match(/^(?:"?([^"]*)"?\s*)?<([^>]+)>$/);
  if (angle?.[2]) {
    const email = angle[2].trim();
    const rawName = angle[1]?.trim();
    const name = rawName && rawName.length > 0 ? rawName : undefined;
    return name ? { email, name } : { email };
  }
  return { email: trimmed };
}

async function postSendGridMail(
  apiKey: string,
  body: Record<string, unknown>
): Promise<string | undefined> {
  const res = await fetch("https://api.sendgrid.com/v3/mail/send", {
    body: JSON.stringify(body),
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    method: "POST",
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`SendGrid HTTP ${res.status}: ${text}`);
  }
  return res.headers.get("x-message-id") ?? undefined;
}

/**
 * SendGrid dynamic templates: registry sends use {@link sendTemplate} with
 * `template_id` + `dynamic_template_data` (Zod-validated `data`). Custom / compiled HTML uses
 * {@link sendCompiled}.
 *
 * Map app template ids to SendGrid ids (e.g. `d-…`) via config `templateIdMap`; otherwise the
 * registry `templateId` string is sent as-is.
 */
export class SendgridEmailProvider extends EmailProvider {
  constructor(private readonly config = getConfig(SendgridEmailProviderConfigSchema)) {
    super("sendgrid", "SendGrid");
  }

  override async status(): Promise<ProviderStatus> {
    const checkedAt = new Date().toISOString();
    const details: ProviderStatusDetail[] = [
      { key: "api", label: "API", value: "api.sendgrid.com" },
    ];
    try {
      const res = await fetch("https://api.sendgrid.com/v3/user/profile", {
        headers: { Authorization: `Bearer ${this.config.apiKey}` },
      });
      if (!res.ok) {
        const text = await res.text();
        return {
          checkedAt,
          details,
          message: `HTTP ${res.status}: ${text}`,
          ok: "error",
        };
      }
      return { checkedAt, details, ok: "ok" };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { checkedAt, details, message, ok: "error" };
    }
  }

  private asDynamicTemplateData(data: unknown): Record<string, unknown> {
    if (data !== null && typeof data === "object" && !Array.isArray(data)) {
      return data as Record<string, unknown>;
    }
    return { data };
  }

  async sendTemplate(payload: EmailValidatedTemplatePayload): Promise<EmailSendResult> {
    const templateId = this.config.templateIdMap?.[payload.templateId] ?? payload.templateId;
    const body: Record<string, unknown> = {
      from: sendGridEmailAddress(payload.from),
      personalizations: [
        {
          dynamic_template_data: this.asDynamicTemplateData(payload.data),
          to: payload.to.map((email) => ({ email })),
        },
      ],
      template_id: templateId,
    };
    if (payload.replyTo) {
      body.reply_to = sendGridEmailAddress(payload.replyTo);
    }
    const attachments = toSendGridAttachments(payload.attachments);
    if (attachments) {
      body.attachments = attachments;
    }
    const messageId = await postSendGridMail(this.config.apiKey, body);
    return { messageId, providerId: this.id };
  }

  async sendCompiled(payload: EmailSendPayload): Promise<EmailSendResult> {
    const body: Record<string, unknown> = {
      content: [
        { type: "text/html", value: payload.html },
        ...(payload.text ? [{ type: "text/plain", value: payload.text }] : []),
      ],
      from: sendGridEmailAddress(payload.from),
      personalizations: [
        {
          subject: payload.subject,
          to: payload.to.map((email) => ({ email })),
        },
      ],
    };
    if (payload.replyTo) {
      body.reply_to = sendGridEmailAddress(payload.replyTo);
    }
    const attachments = toSendGridAttachments(payload.attachments);
    if (attachments) {
      body.attachments = attachments;
    }
    const messageId = await postSendGridMail(this.config.apiKey, body);
    return { messageId, providerId: this.id };
  }
}

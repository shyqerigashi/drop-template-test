import { logger } from "~/common/logger/plugin";
import type { ProviderStatus } from "~/common/utils/provider-status.models";

import type { EmailSendPayload, EmailSendResult } from "../../email.types";
import { EmailProvider } from "../email-provider";

/** Does not send mail; logs the compiled payload for local development. */
export class NoopEmailProvider extends EmailProvider {
  constructor() {
    super("noop", "Noop (console)");
  }

  override async status(): Promise<ProviderStatus> {
    const checkedAt = new Date().toISOString();
    return {
      checkedAt,
      details: [
        { key: "transport", label: "Transport", value: "log only (no mail)" },
        { key: "id", label: "Provider", value: this.id },
      ],
      message: "No email is delivered; use a real transport in production.",
      ok: "warning",
    };
  }

  async sendCompiled(payload: EmailSendPayload): Promise<EmailSendResult> {
    const htmlPreview = payload.html.length > 500 ? `${payload.html.slice(0, 500)}…` : payload.html;
    logger.info(
      {
        attachments: payload.attachments?.map((a) => ({
          filename: a.filename,
          size: a.content.length,
        })),
        from: payload.from,
        htmlPreview,
        replyTo: payload.replyTo,
        subject: payload.subject,
        text: payload.text,
        to: payload.to,
      },
      "[email:noop] sendCompiled"
    );
    return { messageId: "noop", providerId: this.id };
  }
}

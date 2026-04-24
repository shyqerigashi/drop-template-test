import nodemailer from "nodemailer";

import { getConfig } from "~/common/config";
import type { ProviderStatus, ProviderStatusDetail } from "~/common/utils/provider-status.models";

import type { EmailSendPayload, EmailSendResult } from "../../email.types";
import { EmailProvider } from "../email-provider";

import { SmtpEmailProviderConfigSchema } from "./smtp.email-provider.config";

export class SmtpEmailProvider extends EmailProvider {
  private readonly transport: nodemailer.Transporter;
  private readonly smtpHost: string;
  private readonly smtpPort: number;

  constructor(config = getConfig(SmtpEmailProviderConfigSchema)) {
    super("smtp", `SMTP (${config.host})`);
    this.smtpHost = config.host;
    this.smtpPort = config.port;
    this.transport = nodemailer.createTransport({
      auth: config.auth,
      host: config.host,
      port: config.port,
      secure: config.secure,
    });
  }

  override async status(): Promise<ProviderStatus> {
    const checkedAt = new Date().toISOString();
    const details: ProviderStatusDetail[] = [
      { key: "host", label: "Host", value: `${this.smtpHost}:${this.smtpPort}` },
    ];
    try {
      await this.transport.verify();
      details.push({ key: "verify", label: "SMTP verify", value: "ok" });
      return { checkedAt, details, ok: "ok" };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { checkedAt, details, message, ok: "error" };
    }
  }

  async sendCompiled(payload: EmailSendPayload): Promise<EmailSendResult> {
    const attachments = (payload.attachments ?? []).map((a) => ({
      filename: a.filename,
      content: a.content,
      contentType: a.contentType,
      cid: a.contentId,
      contentDisposition: a.disposition,
    }));

    const info = await this.transport.sendMail({
      from: payload.from,
      to: payload.to.join(", "),
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
      replyTo: payload.replyTo,
      attachments: attachments.length > 0 ? attachments : undefined,
    });

    return {
      messageId: typeof info.messageId === "string" ? info.messageId : undefined,
      providerId: this.id,
    };
  }
}

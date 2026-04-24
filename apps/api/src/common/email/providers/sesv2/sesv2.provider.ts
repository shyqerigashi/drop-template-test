import { GetAccountCommand, SendEmailCommand, SESv2Client } from "@aws-sdk/client-sesv2";

import { getConfig } from "~/common/config";
import type { ProviderStatus, ProviderStatusDetail } from "~/common/utils/provider-status.models";

import type { EmailSendPayload, EmailSendResult } from "../../email.types";
import { EmailProvider } from "../email-provider";

import { SesEmailProviderConfigSchema } from "./sesv2.email-provider.config";

export class SesV2EmailProvider extends EmailProvider {
  private readonly client?: SESv2Client;
  private readonly region?: string;

  constructor({ emails: { sesv2: config } } = getConfig(SesEmailProviderConfigSchema)) {
    if (!config.enabled) {
      super("ses", `SES (disabled)`);
    } else {
      super("ses", `SES (${config.region})`);
      this.region = config.region;
      this.client = new SESv2Client({
        ...(config.endpoint ? { endpoint: config.endpoint } : {}),
        ...(config.accessKeyId && config.secretAccessKey
          ? {
              credentials: {
                accessKeyId: config.accessKeyId,
                secretAccessKey: config.secretAccessKey,
              },
            }
          : {}),
        region: config.region,
      });
    }
  }

  override async status(): Promise<ProviderStatus> {
    const checkedAt = new Date().toISOString();
    if (!this.client) {
      return {
        checkedAt,
        details: [{ key: "enabled", label: "Enabled", value: "no" }],
        ok: "disabled",
      };
    }
    const details: ProviderStatusDetail[] = [];
    if (this.region) {
      details.push({ key: "region", label: "Region", value: this.region });
    }
    try {
      await this.client.send(new GetAccountCommand({}));
      return { checkedAt, details, ok: "ok" };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { checkedAt, details, message, ok: "error" };
    }
  }

  async sendCompiled(payload: EmailSendPayload): Promise<EmailSendResult> {
    if (!this.client) {
      throw new Error("SES client not enabled");
    }
    const out = await this.client.send(
      new SendEmailCommand({
        FromEmailAddress: payload.from,
        Destination: { ToAddresses: payload.to },
        ReplyToAddresses: payload.replyTo ? [payload.replyTo] : undefined,
        Content: {
          Simple: {
            Subject: { Data: payload.subject, Charset: "utf8" },
            Body: {
              Html: { Data: payload.html, Charset: "utf8" },
              ...(payload.text ? { Text: { Data: payload.text, Charset: "utf8" } } : {}),
            },
            Attachments: payload.attachments?.map((a) => ({
              FileName: a.filename,
              ContentId: a.contentId,
              ContentType: a.contentType,
              ContentDescription: a.description,
              ContentDisposition: a.disposition === "attachment" ? "ATTACHMENT" : "INLINE",
              RawContent: new Uint8Array(a.content),
              ContentTransferEncoding: "BASE64",
            })),
          },
        },
      })
    );
    return { messageId: out.MessageId, providerId: this.id };
  }
}

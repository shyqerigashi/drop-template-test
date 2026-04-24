import type { ProviderStatus } from "~/common/utils/provider-status.models";

import type {
  EmailSendPayload,
  EmailSendResult,
  EmailValidatedTemplatePayload,
} from "../email.types";

/**
 * Email transport: **compiled** = pre-built HTML ({@link EmailSendPayload}); **template_ref** =
 * registry template id + validated data ({@link EmailValidatedTemplatePayload}). Implement
 * {@link sendCompiled} and/or {@link sendTemplate} on concrete providers; omit what the transport
 * does not support.
 */
export class EmailProvider {
  constructor(
    public readonly id: string,
    public readonly label: string
  ) {}

  /**
   * Lightweight connectivity / credentials probe for admin status UIs. Implementations should avoid
   * sending mail; override for transport-specific checks.
   */
  async status(): Promise<ProviderStatus> {
    const checkedAt = new Date().toISOString();
    return {
      checkedAt,
      details: [{ key: "id", label: "Provider", value: this.id }],
      ok: "ok",
    };
  }

  sendCompiled?(payload: EmailSendPayload): Promise<EmailSendResult>;

  sendTemplate?(payload: EmailValidatedTemplatePayload): Promise<EmailSendResult>;
}

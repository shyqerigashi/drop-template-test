import type { z } from "zod";

import { actionLogLevelMeetsMinimum } from "~/common/action-log/action-log-level-severity";
import type { ActionLogLevel } from "~/common/action-log/action-log.models";
import { type ActionLogService } from "~/common/action-log/action-log.service";
import { getConfig } from "~/common/config";
import { BadRequestError, NotFoundError } from "~/common/exceptions";
import type { ProviderStatus } from "~/common/utils/provider-status.models";

import { getGlobalEmailTemplateRegistry } from "./email-registry";
import type { EmailTemplateSendMode, RegisteredEmailTemplate } from "./email-template.types";
import { EmailConfigSchema } from "./email.config";
import type { EmailSendPayload, EmailSendResult } from "./email.types";
import { type EmailAttachmentInput, parseAndValidateAttachments } from "./helpers/attachments";
import {
  compileEmailTemplate,
  parseTemplatePayload,
  renderLocalTemplateEmail,
} from "./helpers/template-compile";
import type { EmailProvider } from "./providers/email-provider";

interface SendTemplateShared {
  /** When set, successful/failed sends may be recorded via {@link ActionLogService} per email config. */
  actionLog?: { actorId?: string; actorType: "staff" | "system" };
  to: string | string[];
  providerId?: string | null;
  from?: string | null;
  text?: string | null;
  replyTo?: string | null;
  attachments?: EmailAttachmentInput[];
}

export class EmailService {
  private readonly providersById: ReadonlyMap<string, EmailProvider>;

  constructor(
    private readonly providers: readonly EmailProvider[],
    private readonly config = getConfig(EmailConfigSchema),
    private readonly templates = getGlobalEmailTemplateRegistry(),
    private readonly actionLog?: ActionLogService
  ) {
    this.providersById = (Array.isArray(providers) ? providers : []).reduce((map, p) => {
      if (map.has(p.id)) {
        throw new Error(`Duplicate email provider id: ${p.id}`);
      }
      map.set(p.id, p);
      return map;
    }, new Map<string, EmailProvider>());
  }

  private async maybeLogEmailSend(params: {
    actionLog: { actorId?: string; actorType: string };
    data: unknown;
    errorMessage?: string;
    from: string;
    level: ActionLogLevel;
    messageId?: string;
    outcome: "failure" | "success";
    providerId: string;
    templateId: string;
    to: string[];
  }) {
    if (!this.actionLog) {
      return;
    }
    const { logDetail, logLevel: minLevel } = this.config.emails;
    if (!actionLogLevelMeetsMinimum(params.level, minLevel)) {
      return;
    }

    const payload: Record<string, unknown> =
      logDetail === "detailed"
        ? {
            data: params.data,
            from: params.from,
            outcome: params.outcome,
            providerId: params.providerId,
            templateId: params.templateId,
            to: params.to,
            ...(params.errorMessage ? { errorMessage: params.errorMessage } : {}),
            ...(params.messageId ? { messageId: params.messageId } : {}),
          }
        : {
            outcome: params.outcome,
            recipients: params.to,
            templateId: params.templateId,
            ...(params.errorMessage ? { errorMessage: params.errorMessage } : {}),
          };

    await this.actionLog.record({
      actorId: params.actionLog.actorId,
      actorType: params.actionLog.actorType,
      level: params.level,
      payload,
      source: "email.send",
      summary:
        params.outcome === "success"
          ? `Email sent: ${params.templateId}`
          : `Email send failed: ${params.templateId}`,
    });
  }

  private resolveRegisteredTemplate(
    template: string | RegisteredEmailTemplate
  ): RegisteredEmailTemplate {
    const resolved =
      typeof template === "string" ? this.templates.get(template) : this.templates.get(template.id);

    if (!resolved) {
      const id = typeof template === "string" ? template : template.id;
      throw new NotFoundError({ id, resource: "emailTemplate" });
    }

    if (typeof template !== "string" && resolved !== template) {
      throw new BadRequestError(`Email template "${template.id}" is not the registered instance`);
    }

    return resolved;
  }

  listTemplates(): {
    id: string;
    title: string;
    description?: string;
    defaultProviderId?: string;
    inputJsonSchema: unknown;
    adminPreviewPayload?: unknown;
    sendMode: EmailTemplateSendMode;
  }[] {
    return [...this.templates.values()].map((t) => ({
      adminPreviewPayload: t.adminPreviewPayload,
      defaultProviderId: t.defaultProviderId,
      description: t.description,
      id: t.id,
      inputJsonSchema: t.inputSchema.toJSONSchema(),
      sendMode: t.sendMode,
      title: t.title,
    }));
  }

  /**
   * Local MJML/Eta compile for admin preview. Does not send mail or use provider-specific remote templates.
   * Pass a registered template object to type {@link templatePayload} from its `inputSchema`.
   */
  previewTemplate<T extends RegisteredEmailTemplate>(input: {
    template: T;
    templatePayload: z.infer<T["inputSchema"]>;
  }): Promise<{ html: string; subject: string }>;
  previewTemplate(input: { template: string; templatePayload: unknown }): Promise<{
    html: string;
    subject: string;
  }>;
  async previewTemplate(input: {
    template: string | RegisteredEmailTemplate;
    templatePayload: unknown;
  }): Promise<{ html: string; subject: string }> {
    const template = this.resolveRegisteredTemplate(input.template);
    try {
      const { html, subject } = await compileEmailTemplate(template, input.templatePayload);
      return { html, subject };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      throw new BadRequestError(msg);
    }
  }

  async listProviders(): Promise<
    {
      id: string;
      isDefault: boolean;
      label: string;
      status: ProviderStatus;
      supportsCompiledEmail: boolean;
      supportsTemplateReferenceEmail: boolean;
    }[]
  > {
    const { defaultProvider } = this.config.emails;
    const ordered = [...this.providersById.values()].toSorted((a, b) => a.id.localeCompare(b.id));
    const statuses = await Promise.all(ordered.map((p) => p.status()));
    return ordered.map((p, i) => ({
      id: p.id,
      isDefault: p.id === defaultProvider,
      label: p.label,
      status: statuses[i],
      supportsCompiledEmail: typeof p.sendCompiled === "function",
      supportsTemplateReferenceEmail: typeof p.sendTemplate === "function",
    }));
  }

  /**
   * Send a registered template: Zod-validated, then path follows {@link RegisteredEmailTemplate.sendMode}
   * and whether the provider implements {@link EmailProvider.sendTemplate} / {@link EmailProvider.sendCompiled}.
   * Pass a registered template object to type {@link data} from its `inputSchema`; pass an id string for
   * untyped payloads (e.g. admin API).
   */
  sendTemplate<T extends RegisteredEmailTemplate>(
    options: SendTemplateShared & { template: T; data: z.infer<T["inputSchema"]> }
  ): Promise<EmailSendResult>;
  sendTemplate(
    options: SendTemplateShared & { template: string; data: unknown }
  ): Promise<EmailSendResult>;
  async sendTemplate(
    options: SendTemplateShared & {
      template: string | RegisteredEmailTemplate;
      data: unknown;
    }
  ): Promise<EmailSendResult> {
    const { defaultProvider, defaultFrom, maxAttachmentBytes, maxAttachmentCount } =
      this.config.emails;

    const template = this.resolveRegisteredTemplate(options.template);
    let parsedData: object;
    try {
      parsedData = parseTemplatePayload(template, options.data);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      throw new BadRequestError(msg);
    }
    const to = Array.isArray(options.to) ? options.to : [options.to];
    if (to.length === 0) {
      throw new BadRequestError("At least one recipient is required");
    }
    const attachments = parseAndValidateAttachments(options.attachments, {
      maxAttachmentBytes,
      maxAttachmentCount,
    });
    const resolvedProviderId =
      options.providerId?.trim() || template.defaultProviderId?.trim() || defaultProvider;

    const provider = this.providersById.get(resolvedProviderId);
    if (!provider) {
      throw new BadRequestError(`Unknown email provider: ${resolvedProviderId}`);
    }

    let from: string;
    if (options.from?.trim()) {
      from = options.from.trim();
    } else {
      if (!defaultFrom) {
        throw new Error("No from address configured");
      }
      from = defaultFrom.trim();
    }

    const actionLogCtx = options.actionLog ?? { actorType: "system" };

    try {
      if (template.sendMode === "template_id") {
        if (typeof provider.sendTemplate !== "function") {
          throw new BadRequestError(
            `Provider "${resolvedProviderId}" does not support template-id sends (template "${template.id}")`
          );
        }
        const result = await provider.sendTemplate({
          attachments: attachments.length > 0 ? attachments : undefined,
          data: parsedData,
          from,
          replyTo: options.replyTo ?? undefined,
          templateDescription: template.description,
          templateId: template.id,
          templateTitle: template.title,
          text: options.text ?? undefined,
          to,
        });
        await this.maybeLogEmailSend({
          actionLog: actionLogCtx,
          data: parsedData,
          from,
          level: "info",
          messageId: result.messageId,
          outcome: "success",
          providerId: result.providerId,
          templateId: template.id,
          to,
        });
        return result;
      }

      if (typeof provider.sendCompiled !== "function") {
        throw new BadRequestError(
          `Provider "${resolvedProviderId}" does not support compiled HTML sends (template "${template.id}" uses ${template.sendMode})`
        );
      }

      let compiled: { subject: string; html: string };
      try {
        compiled = await renderLocalTemplateEmail(template, parsedData);
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        throw new BadRequestError(msg);
      }
      const payload: EmailSendPayload = {
        attachments: attachments.length > 0 ? attachments : undefined,
        from,
        html: compiled.html,
        replyTo: options.replyTo ?? undefined,
        subject: compiled.subject,
        text: options.text ?? undefined,
        to,
      };
      const result = await provider.sendCompiled(payload);
      await this.maybeLogEmailSend({
        actionLog: actionLogCtx,
        data: parsedData,
        from,
        level: "info",
        messageId: result.messageId,
        outcome: "success",
        providerId: result.providerId,
        templateId: template.id,
        to,
      });
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      await this.maybeLogEmailSend({
        actionLog: actionLogCtx,
        data: parsedData,
        errorMessage,
        from,
        level: "error",
        outcome: "failure",
        providerId: resolvedProviderId,
        templateId: template.id,
        to,
      });
      throw error;
    }
  }
}

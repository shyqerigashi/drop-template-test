import { describe, it, vi } from "vitest";
import { z } from "zod";

import type { ActionLogService } from "~/common/action-log/action-log.service";

import { getGlobalEmailTemplateRegistry, registerEmailTemplate } from "../email-registry";
import type { EmailConfig } from "../email.config";
import { EmailService } from "../email.service";
import type {
  EmailSendPayload,
  EmailSendResult,
  EmailValidatedTemplatePayload,
} from "../email.types";
import { EmailProvider } from "../providers/email-provider";

class MockEmailProvider extends EmailProvider {
  sendCompiledMock = vi.fn();

  constructor(id = "mock") {
    super(id, "Mock");
    this.sendCompiledMock.mockResolvedValue({ messageId: `mid-${id}`, providerId: id });
  }

  sendCompiled(payload: EmailSendPayload): Promise<EmailSendResult> {
    return this.sendCompiledMock(payload) as Promise<EmailSendResult>;
  }
}

const magicLinkPayload = {
  email: "ada@example.com",
  magicLinkUrl: "https://app.example/sign-in?token=abc",
  token: "abc",
};

const magicTemplate = registerEmailTemplate({
  id: "my-magic",
  title: "Magic",
  adminPreviewPayload: magicLinkPayload,
  mjml: "<mjml><mj-body><mj-section><mj-column><mj-text>Your sign-in link: <%= it.magicLinkUrl %></mj-text></mj-column></mj-section></mj-body></mjml>",
  sendMode: "mjml",
  inputSchema: z.object({
    email: z.string().email(),
    magicLinkUrl: z.string().min(1),
    token: z.string().min(1),
  }),
  subjectTemplate: "Your sign-in link",
});

describe("EmailService", () => {
  const config: EmailConfig = {
    emails: {
      defaultFrom: "app@example.com",
      defaultProvider: "mock",
      logDetail: "simple",
      logLevel: "info",
      maxAttachmentBytes: 1024,
      maxAttachmentCount: 2,
    },
  };

  const emailTemplateRegistry = getGlobalEmailTemplateRegistry();

  it("listProviders includes status per provider", async ({ expect }) => {
    const mock = new MockEmailProvider();
    const svc = new EmailService([mock], config);
    const list = await svc.listProviders();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({
      id: "mock",
      isDefault: true,
      label: "Mock",
      supportsCompiledEmail: true,
      supportsTemplateReferenceEmail: false,
    });
    expect(list[0]?.status.ok).toBe("ok");
    expect(list[0]?.status.checkedAt).toEqual(expect.any(String));
    expect(list[0]?.status.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ key: "id", label: "Provider", value: "mock" }),
      ])
    );
  });

  it("listTemplates includes registered template", ({ expect }) => {
    const mock = new MockEmailProvider();
    const svc = new EmailService([mock], config);
    const list = svc.listTemplates();
    expect(list).toContainEqual(
      expect.objectContaining({
        adminPreviewPayload: magicLinkPayload,
        id: "my-magic",
        title: "Magic",
        sendMode: "mjml",
      })
    );
  });

  it("previewTemplateEmail returns compiled subject and html", async ({ expect }) => {
    const mock = new MockEmailProvider();
    const svc = new EmailService([mock], config);
    const out = await svc.previewTemplate({
      template: magicTemplate,
      templatePayload: magicLinkPayload,
    });
    expect(out.subject).toBe("Your sign-in link");
    expect(out.html).toContain("https://app.example/sign-in?token=abc");
  });

  it("sendTemplate compiles and calls provider sendCompiled", async ({ expect }) => {
    const mock = new MockEmailProvider();
    const svc = new EmailService([mock], config);
    const result = await svc.sendTemplate({
      data: {
        email: "test@example.com",
        magicLinkUrl: "https://app.example/sign-in?token=x",
        token: "x",
      },
      template: "my-magic",
      to: "u@example.com",
    });
    expect(result.providerId).toBe("mock");
    expect(mock.sendCompiledMock).toHaveBeenCalledTimes(1);
    const arg = mock.sendCompiledMock.mock.calls[0]?.[0] as EmailSendPayload;
    expect(arg?.to).toEqual(["u@example.com"]);
    expect(arg?.subject).toBe("Your sign-in link");
  });

  it("sendTemplate uses provider sendTemplate for template_id mode and template_ref provider", async ({
    expect,
  }) => {
    class RefProvider extends EmailProvider {
      providerSendTemplateMock = vi.fn();

      constructor() {
        super("refp", "Ref");
        this.providerSendTemplateMock.mockResolvedValue({
          messageId: "ref",
          providerId: "refp",
        });
      }

      sendTemplate(payload: EmailValidatedTemplatePayload): Promise<EmailSendResult> {
        return this.providerSendTemplateMock(payload) as Promise<EmailSendResult>;
      }
    }

    const remoteTemplate = registerEmailTemplate({
      id: "test.template_id",
      inputSchema: z.object({ name: z.string() }),
      sendMode: "template_id",
      title: "Remote",
    });

    const ref = new RefProvider();
    const svc = new EmailService([ref], {
      ...config,
      emails: { ...config.emails, defaultProvider: "refp" },
    });
    const result = await svc.sendTemplate({
      data: { name: "X" },
      template: remoteTemplate,
      to: "x@example.com",
    });
    expect(result.messageId).toBe("ref");
    expect(ref.providerSendTemplateMock).toHaveBeenCalledTimes(1);
    const arg = ref.providerSendTemplateMock.mock.calls[0]?.[0] as EmailValidatedTemplatePayload;
    expect(arg.templateId).toBe("test.template_id");
    expect(arg.data).toEqual({ name: "X" });
  });

  it("throws for unknown template id", async ({ expect }) => {
    const mock = new MockEmailProvider();
    const svc = new EmailService([mock], config);
    await expect(
      svc.sendTemplate({ template: "missing", to: "u@example.com", data: {} })
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
      data: { id: "missing", resource: "emailTemplate" },
    });
  });

  it("sendTemplate uses template defaultProviderId when providerId is omitted", async ({
    expect,
  }) => {
    const magic = emailTemplateRegistry.get("my-magic");
    expect(magic).toBeDefined();
    const templates = new Map(emailTemplateRegistry);
    templates.set("my-magic", { ...magic!, defaultProviderId: "other" });

    const dualConfig: EmailConfig = {
      ...config,
      emails: { ...config.emails, defaultProvider: "mock" },
    };
    const mockP = new MockEmailProvider("mock");
    const otherP = new MockEmailProvider("other");
    const svc = new EmailService([mockP, otherP], dualConfig, templates);

    await svc.sendTemplate({
      data: {
        email: "t@example.com",
        magicLinkUrl: "https://app.example/sign-in?token=z",
        token: "z",
      },
      template: "my-magic",
      to: "u@example.com",
    });

    expect(mockP.sendCompiledMock).not.toHaveBeenCalled();
    expect(otherP.sendCompiledMock).toHaveBeenCalledTimes(1);
  });

  it("sendTemplate explicit providerId overrides template defaultProviderId", async ({
    expect,
  }) => {
    const magic = emailTemplateRegistry.get("my-magic");
    expect(magic).toBeDefined();
    const templates = new Map(emailTemplateRegistry);
    templates.set("my-magic", { ...magic!, defaultProviderId: "other" });

    const mockP = new MockEmailProvider("mock");
    const otherP = new MockEmailProvider("other");
    const svc = new EmailService(
      [mockP, otherP],
      {
        ...config,
        emails: { ...config.emails, defaultProvider: "mock" },
      },
      templates
    );

    await svc.sendTemplate({
      data: {
        email: "t@example.com",
        magicLinkUrl: "https://app.example/sign-in?token=z",
        token: "z",
      },
      providerId: "mock",
      template: "my-magic",
      to: "u@example.com",
    });

    expect(otherP.sendCompiledMock).not.toHaveBeenCalled();
    expect(mockP.sendCompiledMock).toHaveBeenCalledTimes(1);
  });

  it("sendTemplate records action log when ActionLogService is configured", async ({ expect }) => {
    const mock = new MockEmailProvider();
    const record = vi.fn();
    const actionLog = { record } as unknown as ActionLogService;
    const svc = new EmailService([mock], config, emailTemplateRegistry, actionLog);
    await svc.sendTemplate({
      actionLog: { actorId: "adm1", actorType: "staff" },
      data: {
        email: "test@example.com",
        magicLinkUrl: "https://app.example/sign-in?token=x",
        token: "x",
      },
      template: "my-magic",
      to: "u@example.com",
    });
    expect(record).toHaveBeenCalledTimes(1);
    const call = record.mock.calls[0]?.[0];
    expect(call?.source).toBe("email.send");
    expect(call?.level).toBe("info");
    expect(call?.actorType).toBe("staff");
    expect(call?.actorId).toBe("adm1");
    expect(call?.payload).toMatchObject({
      outcome: "success",
      recipients: ["u@example.com"],
      templateId: "my-magic",
    });
  });

  it("sendTemplate skips action log when event level is below configured logLevel", async ({
    expect,
  }) => {
    const mock = new MockEmailProvider();
    const record = vi.fn();
    const actionLog = { record } as unknown as ActionLogService;
    const cfg: EmailConfig = {
      emails: { ...config.emails, logLevel: "error" },
    };
    const svc = new EmailService([mock], cfg, emailTemplateRegistry, actionLog);
    await svc.sendTemplate({
      data: {
        email: "test@example.com",
        magicLinkUrl: "https://app.example/sign-in?token=x",
        token: "x",
      },
      template: "my-magic",
      to: "u@example.com",
    });
    expect(record).not.toHaveBeenCalled();
  });

  it("sendTemplate records detailed payload when logDetail is detailed", async ({ expect }) => {
    const mock = new MockEmailProvider();
    const record = vi.fn();
    const actionLog = { record } as unknown as ActionLogService;
    const cfg: EmailConfig = {
      emails: { ...config.emails, logDetail: "detailed" },
    };
    const svc = new EmailService([mock], cfg, emailTemplateRegistry, actionLog);
    await svc.sendTemplate({
      data: {
        email: "test@example.com",
        magicLinkUrl: "https://app.example/sign-in?token=x",
        token: "x",
      },
      template: "my-magic",
      to: "u@example.com",
    });
    const call = record.mock.calls[0]?.[0];
    expect(call?.payload).toMatchObject({
      data: {
        email: "test@example.com",
        magicLinkUrl: "https://app.example/sign-in?token=x",
        token: "x",
      },
      from: "app@example.com",
      outcome: "success",
      providerId: "mock",
      templateId: "my-magic",
      to: ["u@example.com"],
    });
  });
});

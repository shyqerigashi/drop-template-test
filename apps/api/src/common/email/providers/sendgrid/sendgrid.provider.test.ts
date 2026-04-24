import { afterEach, describe, expect, it, vi } from "vitest";

import { getConfig } from "~/common/config";

import type { EmailValidatedTemplatePayload } from "../../email.types";

import { SendgridEmailProviderConfigSchema } from "./sendgrid.email-provider.config";
import { SendgridEmailProvider } from "./sendgrid.provider";

describe("SendgridEmailProvider", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("status calls profile endpoint and returns ok when API key is valid", async () => {
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url === "https://api.sendgrid.com/v3/user/profile") {
        return Promise.resolve({ ok: true, text: async () => "{}" });
      }
      return Promise.resolve({
        headers: { get: () => null },
        ok: true,
        text: async () => "",
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const provider = new SendgridEmailProvider(
      getConfig(SendgridEmailProviderConfigSchema, { apiKey: "secret" })
    );
    const s = await provider.status();
    expect(s.ok).toBe("ok");
    expect(fetchMock).toHaveBeenCalledWith("https://api.sendgrid.com/v3/user/profile", {
      headers: { Authorization: "Bearer secret" },
    });
  });

  it("sends dynamic template with mapped template_id and dynamic_template_data", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      headers: { get: () => "sg-msg-1" },
      ok: true,
      text: async () => "",
    });
    vi.stubGlobal("fetch", fetchMock);

    const provider = new SendgridEmailProvider(
      getConfig(SendgridEmailProviderConfigSchema, {
        apiKey: "secret",
        templateIdMap: { "app.welcome": "d-abc123" },
      })
    );
    const payload: EmailValidatedTemplatePayload = {
      data: { name: "Ada" },
      from: "noreply@example.com",
      templateId: "app.welcome",
      templateTitle: "Welcome",
      to: ["user@example.com"],
    };
    const result = await provider.sendTemplate(payload);

    expect(result.messageId).toBe("sg-msg-1");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init?.headers).toMatchObject({
      Authorization: "Bearer secret",
    });
    const body = JSON.parse(init?.body as string) as {
      personalizations: { dynamic_template_data: unknown; to: unknown }[];
      template_id: string;
    };
    expect(body.template_id).toBe("d-abc123");
    expect(body.personalizations[0]?.dynamic_template_data).toEqual({ name: "Ada" });
    expect(body.personalizations[0]?.to).toEqual([{ email: "user@example.com" }]);
  });

  it("sendCompiled sends HTML mail with subject", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      headers: { get: () => null },
      ok: true,
      text: async () => "",
    });
    vi.stubGlobal("fetch", fetchMock);

    const provider = new SendgridEmailProvider(
      getConfig(SendgridEmailProviderConfigSchema, { apiKey: "secret" })
    );
    await provider.sendCompiled({
      from: "App <app@example.com>",
      html: "<p>Hi</p>",
      subject: "Hello",
      to: ["a@example.com"],
    });

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    const body = JSON.parse(init?.body as string) as {
      content: { type: string; value: string }[];
      from: { email: string; name?: string };
      personalizations: { subject: string }[];
    };
    expect(body.from).toEqual({ email: "app@example.com", name: "App" });
    expect(body.personalizations[0]?.subject).toBe("Hello");
    expect(body.content.some((c) => c.type === "text/html")).toBe(true);
  });
});

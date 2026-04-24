import { describe, expect, it } from "vitest";
import { z } from "zod";

import { getGlobalEmailTemplateRegistry, registerEmailTemplate } from "./email-registry";

describe("email-registry", () => {
  it("registerEmailTemplate stores template and returns the same object", () => {
    const id = `registry.html.${Date.now()}`;
    const def = registerEmailTemplate({
      html: "<p>x</p>",
      id,
      inputSchema: z.object({ a: z.string() }),
      sendMode: "html",
      title: "t",
    });
    expect(getGlobalEmailTemplateRegistry().get(id)).toBe(def);
  });

  it("validates adminPreviewPayload when present", () => {
    const id = `registry.preview.${Date.now()}`;
    registerEmailTemplate({
      adminPreviewPayload: { a: "ok" },
      html: "<p>x</p>",
      id,
      inputSchema: z.object({ a: z.string() }),
      sendMode: "html",
      title: "t",
    });
  });

  it("throws on duplicate id", () => {
    const id = `registry.dup.${Date.now()}`;
    const base = {
      html: "<p>x</p>",
      id,
      inputSchema: z.object({ a: z.string() }),
      sendMode: "html" as const,
      title: "t",
    };
    registerEmailTemplate(base);
    expect(() => registerEmailTemplate(base)).toThrow(/Duplicate email template id/);
  });

  it("throws when adminPreviewPayload fails inputSchema", () => {
    expect(() =>
      registerEmailTemplate({
        adminPreviewPayload: { a: 1 },
        html: "<p>x</p>",
        id: `registry.bad-preview.${Date.now()}`,
        inputSchema: z.object({ a: z.string() }),
        sendMode: "html",
        title: "t",
      })
    ).toThrow();
  });
});

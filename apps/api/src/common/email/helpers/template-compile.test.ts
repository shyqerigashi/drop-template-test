import { describe, expect, it } from "vitest";
import { z } from "zod";

import { registerEmailTemplate } from "../email-registry";

import { compileEmailTemplate } from "./template-compile";

const systemWelcomeEmailTemplate = registerEmailTemplate({
  id: "system.welcome",
  inputSchema: z.object({
    items: z.array(z.object({ label: z.string() })),
    name: z.string().min(1),
  }),
  sendMode: "mjml",
  subjectTemplate: "Welcome, <%= it.name %>",
  title: "Welcome",
  mjml: "<mjml><mj-body><mj-section><mj-column><mj-text>Welcome, <%= it.name %>! <%= it.items.map(i => i.label).join(', ') %></mj-text></mj-column></mj-section></mj-body></mjml>",
});

describe("compileEmailTemplate", () => {
  it("renders subject, validates input, and produces HTML", async () => {
    const out = await compileEmailTemplate(systemWelcomeEmailTemplate, {
      name: "Ada",
      items: [{ label: "One" }],
    });
    expect(out.subject).toBe("Welcome, Ada");
    expect(out.html).toContain("Ada");
    expect(out.html).toContain("One");
  });

  it("rejects invalid payload", async () => {
    await expect(compileEmailTemplate(systemWelcomeEmailTemplate, { name: "" })).rejects.toThrow(
      /Invalid template payload/
    );
  });

  it("template_id mode returns placeholder preview HTML", async () => {
    const t = registerEmailTemplate({
      id: "r",
      inputSchema: z.object({ x: z.number() }),
      sendMode: "template_id",
      title: "Remote only",
    });
    const out = await compileEmailTemplate(t, { x: 1 });
    expect(out.subject).toBe("Remote only");
  });
});

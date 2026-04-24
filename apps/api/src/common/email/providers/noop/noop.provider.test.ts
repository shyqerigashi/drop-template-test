import { describe, expect, it, vi } from "vitest";

import { logger } from "~/common/logger/plugin";

import { NoopEmailProvider } from "./noop.provider";

vi.mock("~/common/logger/plugin", () => ({
  logger: { info: vi.fn() },
}));

describe("NoopEmailProvider", () => {
  it("status is warning because mail is not sent", async () => {
    const p = new NoopEmailProvider();
    const s = await p.status();
    expect(s.ok).toBe("warning");
    expect(s.message).toContain("No email");
  });

  it("returns a noop result and logs a short html preview", async () => {
    const p = new NoopEmailProvider();
    const result = await p.sendCompiled({
      from: "a@b.c",
      html: "<p>hi</p>",
      subject: "s",
      text: "t",
      to: ["x@y.z"],
    });
    expect(result).toEqual({ messageId: "noop", providerId: "noop" });
    expect(logger.info).toHaveBeenCalled();
  });

  it("logs attachment metadata when present", async () => {
    const p = new NoopEmailProvider();
    await p.sendCompiled({
      attachments: [{ content: Buffer.from("a"), filename: "f.txt" }],
      from: "a@b.c",
      html: "<p>x</p>",
      subject: "s",
      to: ["x@y.z"],
    });
    const payload = vi.mocked(logger.info).mock.calls.at(-1)?.[0] as {
      attachments?: { filename: string; size: number }[];
    };
    expect(payload.attachments?.[0]).toEqual({ filename: "f.txt", size: 1 });
  });

  it("truncates long html in the logged preview", async () => {
    const p = new NoopEmailProvider();
    const long = "x".repeat(600);
    await p.sendCompiled({
      from: "a@b.c",
      html: long,
      subject: "s",
      to: ["x@y.z"],
    });
    const payload = vi.mocked(logger.info).mock.calls.at(-1)?.[0] as { htmlPreview: string };
    expect(payload.htmlPreview.endsWith("…")).toBe(true);
    expect(payload.htmlPreview.length).toBeLessThanOrEqual(501);
  });
});

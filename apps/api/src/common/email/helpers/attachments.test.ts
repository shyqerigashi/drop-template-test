import { describe, expect, it } from "vitest";

import { parseAndValidateAttachments } from "./attachments";

describe("parseAndValidateAttachments", () => {
  const limits = { maxAttachmentBytes: 100, maxAttachmentCount: 2 };

  it("returns empty array when undefined", () => {
    expect(parseAndValidateAttachments(undefined, limits)).toEqual([]);
  });

  it("decodes base64 and enforces count", () => {
    const one = parseAndValidateAttachments(
      [{ filename: "a.txt", contentBase64: Buffer.from("hi").toString("base64") }],
      limits
    );
    expect(one).toHaveLength(1);
    expect(one[0]?.content.toString()).toBe("hi");

    expect(() =>
      parseAndValidateAttachments(
        [
          { filename: "a.txt", contentBase64: "YQ==" },
          { filename: "b.txt", contentBase64: "Yg==" },
          { filename: "c.txt", contentBase64: "Yw==" },
        ],
        limits
      )
    ).toThrow(/Too many attachments/);
  });

  it("enforces total size", () => {
    expect(() =>
      parseAndValidateAttachments(
        [{ filename: "big.bin", contentBase64: Buffer.alloc(101).toString("base64") }],
        limits
      )
    ).toThrow(/exceed max total size/);
  });
});

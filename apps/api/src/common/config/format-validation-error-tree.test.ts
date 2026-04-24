import assert from "node:assert";

import { describe, expect, it } from "vitest";
import { z } from "zod";

import { formatValidationErrorTree } from "./format-validation-error-tree";

describe("formatValidationErrorTree", () => {
  it("renders treeified Zod errors as indented JSON", () => {
    const schema = z.object({
      name: z.string(),
      nested: z.object({ x: z.number() }),
    });
    const result = schema.safeParse({ name: 1, nested: { x: "bad" } });
    assert(!result.success);
    const text = formatValidationErrorTree(result.error);
    expect(text.length).toBeGreaterThan(0);
    expect(text).not.toBe("{}");
    expect(text).toContain("nested");
  });

  it("formats a simple type error as JSON (message array when root has only issues)", () => {
    const schema = z.string();
    const result = schema.safeParse(123);
    assert(!result.success);
    const text = formatValidationErrorTree(result.error);
    expect(text).toContain("Invalid input");
  });
});

import { describe, expect, it } from "vitest";

import { slugify } from "./slugify";

describe("slugify", () => {
  it("lowercases, trims, and replaces non-alphanumerics with single dashes", () => {
    expect(slugify("  Hello World!  ")).toBe("hello-world");
  });

  it("strips leading and trailing dashes", () => {
    expect(slugify("---foo---")).toBe("foo");
  });
});

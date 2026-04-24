import { describe, expect, it } from "vitest";

import { matchesAllowedMimeType } from "../helpers/mime";

describe("matchesAllowedMimeType", () => {
  it("matches exact and wildcard", () => {
    expect(matchesAllowedMimeType(["image/png"], "image/png")).toBe(true);
    expect(matchesAllowedMimeType(["image/*"], "image/webp")).toBe(true);
    expect(matchesAllowedMimeType(["*/*"], "application/zip")).toBe(true);
    expect(matchesAllowedMimeType(["image/png"], "image/jpeg")).toBe(false);
  });
});

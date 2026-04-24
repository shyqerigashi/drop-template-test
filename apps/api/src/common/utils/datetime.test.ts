import { describe, expect, it } from "vitest";

import { toIso } from "./datetime";

describe("toIso", () => {
  it("returns ISO string for Date", () => {
    const d = new Date("2026-03-15T12:00:00.000Z");
    expect(toIso(d)).toBe("2026-03-15T12:00:00.000Z");
  });

  it("parses valid ISO-like strings", () => {
    expect(toIso("2026-01-01T00:00:00.000Z")).toBe("2026-01-01T00:00:00.000Z");
  });

  it("returns String(value) for invalid date strings", () => {
    expect(toIso("not-a-date")).toBe("not-a-date");
  });
});

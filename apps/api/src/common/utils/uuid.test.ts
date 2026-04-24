import { describe, expect, it } from "vitest";

import { toBase62, toUUID, uuid62FromSeed } from "./uuid";

describe("toBase62", () => {
  it("throws on invalid canonical UUID", () => {
    expect(() => toBase62("not-a-uuid")).toThrow("Invalid UUID");
  });
});

describe("toUUID", () => {
  it("returns lowercase hyphenated UUID unchanged when already canonical", () => {
    const u = "550e8400-e29b-41d4-a716-446655440000";
    expect(toUUID(u)).toBe(u);
  });

  it("round-trips uuid62FromSeed through base62 decode", () => {
    const b62 = uuid62FromSeed("uuid-test-seed");
    const canonical = toUUID(b62);
    expect(canonical).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("throws when value is neither canonical nor valid base62 UUID", () => {
    expect(() => toUUID("!!!")).toThrow("Invalid id");
  });
});

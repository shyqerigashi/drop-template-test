import { describe, expect, it } from "vitest";

import { health } from "./health.service";

describe("health", () => {
  it("returns ok and an ISO timestamp", async () => {
    const out = await health();
    expect(out.status).toBe("ok");
    expect(out.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(Number.isNaN(Date.parse(out.timestamp))).toBe(false);
  });
});

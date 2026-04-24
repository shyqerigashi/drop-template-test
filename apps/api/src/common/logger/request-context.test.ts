import { describe, expect, it, vi } from "vitest";

import { getRequestLogger, requestLoggerStorage } from "./request-context";

describe("requestLoggerStorage / getRequestLogger", () => {
  it("returns undefined outside async context", () => {
    expect(getRequestLogger()).toBeUndefined();
  });

  it("returns the store logger when userId is absent", () => {
    const logger = { child: vi.fn() };
    requestLoggerStorage.run({ logger: logger as never }, () => {
      expect(getRequestLogger()).toBe(logger);
    });
  });

  it("returns a child logger with userId when set", () => {
    const child = { info: vi.fn() };
    const logger = { child: vi.fn(() => child) };
    requestLoggerStorage.run({ logger: logger as never, userId: "u-1" }, () => {
      const out = getRequestLogger();
      expect(logger.child).toHaveBeenCalledWith({ userId: "u-1" });
      expect(out).toBe(child);
    });
  });

  it("returns undefined when store exists but logger is missing", () => {
    requestLoggerStorage.run({} as never, () => {
      expect(getRequestLogger()).toBeUndefined();
    });
  });
});

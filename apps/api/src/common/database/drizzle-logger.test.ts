import { describe, expect, it, vi } from "vitest";

import { drizzleLogger } from "./drizzle-logger";

const getRequestLogger = vi.hoisted(() => vi.fn());
const fallbackInfo = vi.hoisted(() => vi.fn());

vi.mock("~/common/logger/request-context", () => ({
  getRequestLogger,
}));

vi.mock("~/common/logger/plugin", () => ({
  logger: { info: fallbackInfo },
}));

describe("drizzleLogger", () => {
  it("logs via request logger when set", () => {
    const info = vi.fn();
    getRequestLogger.mockReturnValueOnce({ info } as never);
    drizzleLogger.logQuery("select 1", []);
    expect(info).toHaveBeenCalled();
    expect(fallbackInfo).not.toHaveBeenCalled();
  });

  it("falls back to global logger when no request logger", () => {
    getRequestLogger.mockReturnValueOnce(undefined);
    drizzleLogger.logQuery("select 2", []);
    expect(fallbackInfo).toHaveBeenCalled();
  });

  it("stringifies params and handles JSON.stringify failure", () => {
    getRequestLogger.mockReturnValueOnce(undefined);
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    drizzleLogger.logQuery("select 3", [circular]);
    const payload = fallbackInfo.mock.calls.at(-1)?.[0] as { query: string };
    expect(payload.query).toContain("select 3");
    expect(payload.query).toContain("[object Object]");
  });
});

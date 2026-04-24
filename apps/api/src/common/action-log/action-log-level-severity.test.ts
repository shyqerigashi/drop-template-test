import { describe, expect, it } from "vitest";

import { actionLogLevelMeetsMinimum, actionLogLevelSeverity } from "./action-log-level-severity";

describe("actionLogLevelSeverity", () => {
  it("returns Pino numeric level for known levels", () => {
    expect(actionLogLevelSeverity("info")).toBeLessThan(actionLogLevelSeverity("error"));
  });
});

describe("actionLogLevelMeetsMinimum", () => {
  it("is true when event severity is at least min", () => {
    expect(actionLogLevelMeetsMinimum("error", "info")).toBe(true);
    expect(actionLogLevelMeetsMinimum("info", "info")).toBe(true);
  });

  it("is false when event is below min", () => {
    expect(actionLogLevelMeetsMinimum("debug", "warn")).toBe(false);
  });
});

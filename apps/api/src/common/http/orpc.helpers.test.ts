import { describe, expect, it } from "vitest";

import { createHandlerOptions } from "./orpc.helpers";

describe("handlerOptions", () => {
  it("registers error logging and plugins", () => {
    const options = createHandlerOptions();
    expect(options.interceptors?.length).toBeGreaterThanOrEqual(1);
    expect(options.plugins?.length).toBeGreaterThanOrEqual(1);
  });
});

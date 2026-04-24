import { describe, expect, it } from "vitest";
import { z } from "zod";

import { getConfig } from "./index";

describe("getConfig", () => {
  const slice = z
    .object({
      port: z.number().int().positive(),
    })
    .describe("SliceSchema");

  it("returns parsed data when source is valid", () => {
    expect(getConfig(slice, { port: 8080 })).toEqual({ port: 8080 });
  });

  it("throws with schema label and formatted validation detail when invalid", () => {
    expect(() => getConfig(slice, { port: -1 })).toThrow(/SliceSchema/);
    expect(() => getConfig(slice, { port: -1 })).toThrow(/invalid configuration/);
  });
});

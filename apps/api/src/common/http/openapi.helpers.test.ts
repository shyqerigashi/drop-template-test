import { implement } from "@orpc/server";
import { describe, expect, it } from "vitest";

import { healthContract } from "~/modules/health/health.contract";
import { healthRouter } from "~/modules/health/health.router";

import { getOpenAPISpec, scalarHtml } from "./openapi.helpers";

const healthOnlyRouter = implement(healthContract).router(healthRouter);

describe("scalarHtml", () => {
  it("embeds title, spec url, and Scalar config JSON", () => {
    const html = scalarHtml("https://api.example/openapi.json", "My API");
    expect(html).toContain("<title>My API</title>");
    expect(html).toContain("https://api.example/openapi.json");
    expect(html).toContain('"url":"https://api.example/openapi.json"');
    expect(html).toContain("Scalar.createApiReference");
  });
});

describe("getOpenAPISpec", () => {
  it("includes servers when baseUrl is non-empty", async () => {
    const spec = await getOpenAPISpec(healthOnlyRouter, "https://api.example.com", "Title");
    expect(spec.info?.title).toBe("Title");
    expect(spec.servers?.[0]?.url).toBe("https://api.example.com");
  });

  it("omits servers when baseUrl is empty", async () => {
    const spec = await getOpenAPISpec(healthOnlyRouter, "", "X");
    expect(spec.servers).toBeUndefined();
  });
});

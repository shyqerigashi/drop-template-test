import { oc } from "@orpc/contract";
import { call } from "@orpc/server";
import { describe, it } from "vitest";
import { z } from "zod";

import { aclMeta, withAuthFactory } from "~/common/auth/auth.helpers";
import { authContextMock, authnMiddlewareMock } from "~/common/auth/authn.mock";
import { authzMiddlewareFactory } from "~/common/auth/authz.middleware";

const echoContract = oc
  .route({ method: "GET", path: "/test-echo" })
  .input(z.object({}))
  .output(
    z.object({
      userId: z.string().optional(),
    })
  );

const securedContract = oc
  .route({ method: "GET", path: "/test-secured" })
  .input(z.object({ resourceId: z.string() }))
  .output(z.object({ resourceId: z.string() }))
  .meta(aclMeta([["gate:pass"], ["gate:pass", { resourceId: "$resourceId" }]]));

describe(withAuthFactory, () => {
  it("checks authn", async ({ expect }) => {
    const withAuth = withAuthFactory(authnMiddlewareMock);
    const proc = withAuth(echoContract).handler(({ context }) => ({
      userId: context.session?.userId,
    }));

    await expect(
      call(proc, {}, authContextMock({ session: { userId: "user-1" } }))
    ).resolves.toEqual({
      userId: "user-1",
    });
  });

  it("returns FORBIDDEN when authz denies", async ({ expect }) => {
    const withAuth = withAuthFactory(
      authnMiddlewareMock,
      authzMiddlewareFactory({
        getAcl: async () => [],
      })
    );
    const proc = withAuth(securedContract).handler((opts) => opts.input);

    await expect(
      call(proc, { resourceId: "r-10" }, authContextMock({ session: { userId: "u" } }))
    ).rejects.toThrow("Insufficient permissions");
  });

  it("runs handler when authz allows", async ({ expect }) => {
    const withAuth = withAuthFactory(
      authnMiddlewareMock,
      authzMiddlewareFactory({
        getAcl: async () => [["gate:pass"]],
      })
    );
    const proc = withAuth(securedContract).handler((opts) => opts.input);

    await expect(
      call(proc, { resourceId: "r-10" }, authContextMock({ session: { userId: "u" } }))
    ).resolves.toEqual({
      resourceId: "r-10",
    });
  });

  it("resolves scoped ACL from procedure input via contract meta", async ({ expect }) => {
    const withAuth = withAuthFactory(
      authnMiddlewareMock,
      authzMiddlewareFactory({
        getAcl: async () => [["gate:pass", { resourceId: "r-9" }]],
      })
    );

    const proc = withAuth(securedContract).handler((opts) => opts.input);

    await expect(
      call(proc, { resourceId: "r-10" }, authContextMock({ session: { userId: "u" } }))
    ).rejects.toThrow("Insufficient permissions");

    await expect(
      call(proc, { resourceId: "r-9" }, authContextMock({ session: { userId: "u" } }))
    ).resolves.toEqual({
      resourceId: "r-9",
    });
  });
});

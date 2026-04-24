import { os } from "@orpc/server";

import { type ORPCContext } from "~/common/contexts/base";
import { UnauthorizedError } from "~/common/exceptions";

import type { AclRequest, AuthnVariables } from "./auth.interfaces";

/**
 * Mock authn middleware that reads AuthnVariables from a Bearer token.
 * The token must be JSON that parses to AuthnVariables.
 * Use in tests instead of authnMiddleware to avoid JWT validation.
 * Pass to authzMiddlewareFactory as the second argument.
 *
 * @example
 * const authz = authzMiddlewareFactory(usersRepo, authnMiddlewareMock().authnMiddleware);
 * await call(router.someProc, {}, authContextMock({ session: { userId: "x", email: "a@b.com" } }));
 */
export function authContextMock(variables: AuthnVariables & AclRequest) {
  return {
    context: {
      reqHeaders: new Headers({
        Authorization: `Bearer ${JSON.stringify(variables)}`,
      }),
    },
  };
}

/**
 * Directly inject AuthnVariables into the context from a Bearer token.
 */
export const authnMiddlewareMock = os
  .$context<ORPCContext>()
  .middleware(async ({ context, next }) => {
    const authHeader = context.reqHeaders?.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      throw new UnauthorizedError({ message: "Authentication required" });
    }
    const token = authHeader.slice(7);
    if (!token) {
      throw new UnauthorizedError({ message: "Authentication required" });
    }
    try {
      const variables = JSON.parse(token) as AuthnVariables;
      return next({
        context: {
          ...context,
          ...variables,
        },
      });
    } catch {
      throw new UnauthorizedError({ message: "Malformed token" });
    }
  });

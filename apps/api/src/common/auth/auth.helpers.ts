import type { AnyContractProcedure } from "@orpc/contract";
import { implement } from "@orpc/server";

import { aclInputResolverFactory } from "~/common/auth/authz.models";
import type { ORPCContext } from "~/common/contexts/base";

import type { AclDefinition, AuthnMiddleware, WithAuth } from "./auth.interfaces";
import { type AuthzMiddleware } from "./authz.middleware";

export { aclMeta, authSpec } from "./auth.contract";

/**
 * Factory function that creates a withAuth function
 *  that applies the authn and optional authz middleware to a contract procedure
 * @example
 * ```ts
 * const withAuth = withAuthFactory(authnMiddleware, authzMiddlewareFactory(authzService));
 * const createStaff = withAuth(staffContract.createStaff).handler(({ input }) => {
 *   return staffService.createStaff(input);
 * });
 * ```
 */
export const withAuthFactory = (
  authnMiddleware: AuthnMiddleware,
  authzMiddleware?: AuthzMiddleware
): WithAuth => {
  function withAuthz(contract: AnyContractProcedure) {
    if (!authzMiddleware) {
      return implement(contract).$context<ORPCContext>().use(authnMiddleware);
    }

    return implement(contract)
      .$context<ORPCContext>()
      .use(authnMiddleware)
      .use(
        authzMiddleware,
        aclInputResolverFactory((contract as { "~orpc"?: { meta?: AclDefinition } })["~orpc"]?.meta)
      );
  }
  return withAuthz as WithAuth;
};

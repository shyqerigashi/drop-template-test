import type { Meta } from "@orpc/contract";
import { os, type DecoratedMiddleware, type ORPCErrorConstructorMap } from "@orpc/server";

import { authzCheck } from "~/common/auth/authz.models";
import type { ORPCContext } from "~/common/contexts/base";
import { BadRequestError, ForbiddenError } from "~/common/exceptions";

import type { AclRequest, AclPermissionString } from "./auth.interfaces";

/** Supplies the caller's effective ACL for {@link AuthzMiddlewareFactory} */
export interface AuthzAclService {
  getAcl: (userId: string) => Promise<AclPermissionString[]>;
}

/** Decorated oRPC middleware returned by {@link AuthzMiddlewareFactory} */
export type AuthzMiddleware = DecoratedMiddleware<
  ORPCContext,
  ORPCContext,
  AclRequest,
  unknown,
  ORPCErrorConstructorMap<Record<never, never>>,
  Meta
>;

/** Builds the authz middleware from an ACL service (typically wired to your repository) */
export type AuthzMiddlewareFactory = (service: AuthzAclService) => AuthzMiddleware;

/** Middleware that checks if the provided ACL satisfies the required ACL */
export const authzMiddlewareFactory: AuthzMiddlewareFactory = (service: AuthzAclService) =>
  os.$context<ORPCContext>().middleware(async ({ context, next }, input: AclRequest) => {
    const userId = context.session?.userId ?? "";
    const acl = context.acl ?? (userId ? await service.getAcl(userId) : []);

    if (input.acl === undefined || !Array.isArray(input.acl)) {
      throw new BadRequestError("ACL is not set");
    }

    if (!authzCheck({ acl }, { acl: input.acl })) {
      throw new ForbiddenError("Insufficient permissions");
    }

    return next({
      context: {
        ...context,
        acl,
      },
    });
  });

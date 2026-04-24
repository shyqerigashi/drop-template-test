import { createRemoteJWKSet, jwtVerify } from "jose";

import { getConfig } from "~/common/config";
import { base } from "~/common/contexts/base";
import { UnauthorizedError } from "~/common/exceptions";
import { HttpConfigSchema } from "~/common/http/http.config";
import { StaffConfigSchema } from "~/modules/staff/staff.config";

/**
 * Validates the Better Auth JWT from the Authorization header (JWT plugin)
 * and attaches `session.userId` (JWT `sub`) to the request context.
 * Does not block unauthenticated requests - procedures can check session themselves.
 */
export function createStaffAuthnMiddleware(
  { http: { apiDomain, apiAdminPrefix, apiAuthPrefix } } = getConfig(HttpConfigSchema),
  { staff: { issuer } } = getConfig(StaffConfigSchema)
) {
  let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;

  function getJwks(): ReturnType<typeof createRemoteJWKSet> {
    if (!jwks) {
      jwks = createRemoteJWKSet(new URL(`${apiDomain}${apiAdminPrefix}${apiAuthPrefix}/jwks`));
    }
    return jwks;
  }

  return base.middleware(async ({ context, next }) => {
    const authHeader = context.reqHeaders?.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      throw new UnauthorizedError({ message: "Authentication required" });
    }
    const token = authHeader.slice(7);
    if (!token) {
      throw new UnauthorizedError({ message: "Malformed token" });
    }
    try {
      const { payload } = await jwtVerify(token, getJwks(), {
        audience: issuer,
        issuer,
      });
      if (!payload.sub) {
        throw new UnauthorizedError({ message: "Malformed token payload" });
      }
      return next({
        context: {
          ...context,
          session: {
            email: typeof payload.email === "string" ? payload.email : undefined,
            userId: payload.sub,
            userType: "staff",
          },
        },
      });
    } catch (error) {
      throw new UnauthorizedError({ cause: error, message: "Invalid token" });
    }
  });
}

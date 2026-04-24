import type { AclDefinition, AclPermissionString } from "./auth.models";

/** OpenAPI operation fragment for `spec` on `oc.route(...)`; bearer security is merged in. */
export type OpenApiRouteSpec = Record<string, unknown>;

/**
 * OpenAPI Bearer auth for contract procedures. Safe to import from browser bundles (no Node config).
 */
export const authSpec = (spec: OpenApiRouteSpec): OpenApiRouteSpec => ({
  ...spec,
  security: [{ bearerAuth: [] }],
});

/**
 * ACL metadata for oRPC procedures. Safe to import from browser bundles (no Node config).
 */
export function aclMeta(permissions?: AclPermissionString[]): AclDefinition {
  return { acl: permissions };
}

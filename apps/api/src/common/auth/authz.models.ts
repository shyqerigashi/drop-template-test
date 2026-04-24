import type { AclDefinition, AclPermissionString, AclRequest } from "./auth.models";

/**
 * Whether `providedAcl` satisfies `requiredAcl` (same semantics as the authz middleware).
 * Returns false when either side’s `acl` is missing or not an array. Safe for SPAs and Node.
 */
export function authzCheck(providedAcl: AclDefinition, requiredAcl: AclDefinition): boolean {
  if (requiredAcl?.acl === undefined || !Array.isArray(requiredAcl.acl)) {
    return false;
  }

  if (providedAcl?.acl === undefined || !Array.isArray(providedAcl.acl)) {
    return false;
  }

  for (const [rPerm, rContext] of requiredAcl.acl) {
    if (
      providedAcl.acl.some(([aPerm, aContext]) => {
        if (aPerm !== rPerm) {
          return false;
        }
        if (!aContext) {
          return true;
        }
        if (!rContext) {
          return false;
        }

        for (const k of Object.keys(rContext)) {
          if (aContext[k] !== rContext[k]) {
            return false;
          }
        }
        return true;
      })
    ) {
      return true;
    }
  }
  return false;
}

/** Use contract input and ACL definition to resolve the ACL Request */
export function aclInputResolverFactory(
  acl: AclDefinition | undefined
): (input: unknown) => AclRequest {
  if (!acl || !acl.acl) {
    // no acl defined
    return () => ({
      acl: [],
    });
  }

  return (input: unknown) => {
    // no input
    if (!input || typeof input !== "object") {
      return {
        acl: [],
      };
    }
    return {
      acl: (acl.acl ?? []).map(([perm, ctx]: AclPermissionString) => {
        if (!ctx) {
          return [perm, undefined] as AclPermissionString;
        }
        const resolved: Record<string, string> = {};
        for (const [k, v] of Object.entries(ctx)) {
          if (typeof v === "string" && v.startsWith("$")) {
            const varName = v.slice(1);
            const val = varName in input ? (input as Record<string, unknown>)[varName] : undefined;
            resolved[k] =
              typeof val === "string"
                ? val
                : val === null || val === undefined
                  ? ""
                  : typeof val === "object"
                    ? JSON.stringify(val)
                    : String(val);
          } else {
            resolved[k] = v ?? "";
          }
        }
        return [perm, resolved] as unknown as AclPermissionString;
      }),
    };
  };
}

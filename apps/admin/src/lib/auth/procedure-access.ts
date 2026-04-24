import { type AnyContractProcedure } from "@orpc/contract";
import { useCallback, useRef } from "react";

import { type AclDefinition, type AclPermissionString } from "~/common/auth/auth.models";
import { aclInputResolverFactory, authzCheck } from "~/common/auth/authz.models";

import { useSession } from "./client";

/** Stable callback from {@link useCanAccess} / {@link useCanAccessFromAcl}. */
export type CanAccess = (
  procedure: AnyContractProcedure,
  input?: Record<string, unknown> | null
) => boolean;

type ProcedureWithOrpcMeta = AnyContractProcedure & {
  "~orpc"?: { meta?: AclDefinition };
};

function getProcedureAclMeta(procedure: AnyContractProcedure): AclDefinition | undefined {
  return (procedure as ProcedureWithOrpcMeta)["~orpc"]?.meta;
}

/**
 * Access check bound to an ACL snapshot (e.g. from the same `useSession()` that produced it).
 * Prefer {@link useCanAccess} when you do not already read the session.
 */
export function useCanAccessFromAcl(acl: AclPermissionString[] | undefined): CanAccess {
  const aclRef = useRef(acl);
  aclRef.current = acl;

  return useCallback((procedure, input) => {
    const meta = getProcedureAclMeta(procedure);
    const required = aclInputResolverFactory(meta)(input ?? {}) as AclDefinition;
    const effectiveAcl = aclRef.current ?? [];

    return authzCheck({ acl: effectiveAcl }, required);
  }, []);
}

/**
 * Reads the current Better Auth session and returns an access checker (contract meta + authz).
 */
export function useCanAccess(): CanAccess {
  const { data } = useSession();
  const sessionAcl = (data as { acl?: AclPermissionString[] } | undefined)?.acl;
  return useCanAccessFromAcl(sessionAcl);
}

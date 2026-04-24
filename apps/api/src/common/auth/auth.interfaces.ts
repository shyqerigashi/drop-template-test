import type { AnyContractProcedure, AnySchema } from "@orpc/contract";
import type {
  ContractProcedure,
  DecoratedMiddleware,
  ErrorMap,
  MergedCurrentContext,
  MergedInitialContext,
  Meta,
  ORPCErrorConstructorMap,
  ProcedureImplementer,
} from "@orpc/server";

import type { ORPCContext } from "~/common/contexts/base";

export type { AclDefinition, AclPermissionString, AclRequest } from "./auth.models";

export interface AuthnVariables {
  session: { userId: string; email?: string; role?: string; userType?: string } | undefined;
}

/**
 * oRPC middleware that runs before handlers: validates session (e.g. JWT) and/or
 * augments {@link ORPCContext}. Uses `unknown` for procedure I/O so the same instance
 * can sit in front of any contract procedure (see router-level `.use` overloads).
 */
export type AuthnMiddleware = DecoratedMiddleware<
  ORPCContext,
  ORPCContext,
  unknown,
  unknown,
  ORPCErrorConstructorMap<Record<never, never>>,
  Meta
>;

/**
 * Result of binding auth middlewares to a contract: `withAuth(contract).handler(...)`.
 * Preserves each procedure’s input/output schemas so handler `input` / return types stay accurate.
 */
export type WithAuth = <TProc extends AnyContractProcedure>(
  contract: TProc
) => TProc extends ContractProcedure<
  infer TInputSchema extends AnySchema,
  infer TOutputSchema extends AnySchema,
  infer TErrorMap extends ErrorMap,
  infer _TMeta extends Meta
>
  ? ProcedureImplementer<
      MergedInitialContext<ORPCContext & Record<never, never>, ORPCContext, ORPCContext>,
      MergedCurrentContext<ORPCContext, ORPCContext>,
      TInputSchema,
      TOutputSchema,
      TErrorMap,
      Meta
    >
  : never;

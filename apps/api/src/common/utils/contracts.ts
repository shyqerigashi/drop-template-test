import type {
  AnySchema,
  ErrorMap,
  Meta,
  ContractProcedure,
  InferSchemaOutput,
} from "@orpc/contract";

/**
 * Extracts the validated input type from a contract procedure
 */
export type ProcedureInput<T> =
  T extends ContractProcedure<infer I, AnySchema, ErrorMap, Meta> ? InferSchemaOutput<I> : never;

/**
 * Extracts input/output schema types from a contract procedure
 */
export type ExtractProcedureSchemas<T> =
  T extends ContractProcedure<infer I, infer O, infer E, infer M>
    ? { input: I; output: O; error: E; meta: M }
    : never;

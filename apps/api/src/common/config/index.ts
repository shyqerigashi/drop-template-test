import { resolveConfigSync } from "@povio/resolve-config";
import { type z } from "zod";

import { formatValidationErrorTree } from "./format-validation-error-tree";

export { getString, getBoolean, getNumber, getPlain } from "@povio/resolve-config";

if (!process.env.STAGE) {
  process.env.STAGE = "local";
}

export const config = resolveConfigSync({
  stage: process.env.STAGE,
  module: `config`,
  target: "resolved",
});

/**
 * Parse and validate a config slice. When `source` is omitted, reads the matching subtree from
 * {@link config} (see `defaultInputForSchema`); unknown schemas receive the full `config`.
 */
export function getConfig<S extends z.ZodType>(schema: S, source?: unknown): z.infer<S> {
  const input = source === undefined ? config : source;
  const result = schema.safeParse(input);
  if (result.success) {
    return result.data;
  }
  const schemaLabel = schema.description ?? schema.constructor.name;
  const humanDetail = formatValidationErrorTree(result.error);
  throw new Error(`${schemaLabel}: invalid configuration\n${humanDetail}`);
}

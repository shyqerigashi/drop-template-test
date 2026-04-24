import type { ErrorMap } from "@orpc/contract";

import { ResourceNotFoundDataSchema } from "./exceptions.models";

/**
 * Reusable `.errors({ … })` fragments. Codes without extra payload omit `data` (message lives on the error itself).
 */
export const orpcErrors = {
  BAD_REQUEST: {},
  CONFLICT: {},
  FORBIDDEN: {},
  NOT_FOUND: { data: ResourceNotFoundDataSchema },
  UNAUTHORIZED: {},
} as const satisfies ErrorMap;

import { AsyncLocalStorage } from "node:async_hooks";

import { type Logger } from "pino";

export interface RequestLoggerContext {
  logger: Logger;
  userId?: string;
}

/**
 * AsyncLocalStorage for the request-scoped Pino logger and optional userId.
 * Set by the RequestContextPlugin when a request is handled.
 */
export const requestLoggerStorage = new AsyncLocalStorage<RequestLoggerContext>();

export function getRequestLogger(): Logger | undefined {
  const ctx = requestLoggerStorage.getStore();
  if (!ctx?.logger) {
    return undefined;
  }
  const { userId } = ctx;
  if (userId === undefined) {
    return ctx.logger;
  }
  return ctx.logger.child({ userId });
}

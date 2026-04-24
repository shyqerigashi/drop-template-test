import { type Logger as DrizzleLogger } from "drizzle-orm/logger";

import { logger as fallbackLogger } from "~/common/logger/plugin";
import { getRequestLogger } from "~/common/logger/request-context";

/**
 * Drizzle logger that uses the request-scoped Pino logger when available.
 * Includes requestId in all query logs for tracing.
 */
export const drizzleLogger: DrizzleLogger = {
  logQuery(query: string, params: unknown[]): void {
    const requestLogger = getRequestLogger();
    const logger = requestLogger ?? fallbackLogger;

    const paramsStr =
      params.length > 0
        ? ` -- params: [${params
            .map((p) => {
              try {
                return JSON.stringify(p);
              } catch {
                return String(p);
              }
            })
            .join(", ")}]`
        : "";

    logger.info({
      params,
      query: `${query}${paramsStr}`,
      sql: query,
    });
  },
};

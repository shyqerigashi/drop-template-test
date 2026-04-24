import { type StandardHandlerPlugin } from "@orpc/server/standard";

import { type ORPCContext } from "~/common/contexts/base";

import { getLogger } from "./index";
import { requestLoggerStorage } from "./request-context";

/**
 * Plugin that propagates request-scoped logger to AsyncLocalStorage
 * so the Drizzle logger can include requestId in query logs.
 * Must be registered after LoggerPlugin to receive the logger in context.
 */
export const RequestContextPlugin: StandardHandlerPlugin<ORPCContext> = {
  init(options) {
    options.rootInterceptors ??= [];
    options.rootInterceptors.push(async (interceptorOptions) => {
      const logger = getLogger(interceptorOptions.context);
      if (!logger) {
        return interceptorOptions.next(interceptorOptions);
      }
      const requestContext = { logger };
      return requestLoggerStorage.run(requestContext, async () =>
        interceptorOptions.next(interceptorOptions)
      );
    });
  },
};

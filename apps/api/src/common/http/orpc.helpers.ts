import { onError } from "@orpc/server";
import { type RPCHandlerOptions } from "@orpc/server/fetch";
import { CORSPlugin, RequestHeadersPlugin } from "@orpc/server/plugins";

import { type ORPCContext } from "~/common/contexts/base";
import { LoggerPlugin, logger } from "~/common/logger/plugin";
import { RequestContextPlugin } from "~/common/logger/request-context-plugin";

export function createHandlerOptions(): RPCHandlerOptions<ORPCContext> {
  return {
    interceptors: [
      onError((error) => {
        logger.error({ err: error }, "Procedure failed");
      }),
    ],
    plugins: [LoggerPlugin, RequestContextPlugin, new RequestHeadersPlugin(), new CORSPlugin()],
  };
}

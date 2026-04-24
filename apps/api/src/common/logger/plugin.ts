import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { LoggingHandlerPlugin } from "@orpc/experimental-pino";
import pino from "pino";

import { getConfig } from "~/common/config";
import { HttpConfigSchema } from "~/common/http/http.config";
import { uuid62 } from "~/common/utils/uuid";

const __dirname = dirname(fileURLToPath(import.meta.url));

export function createLoggerPlugin(
  {
    http: {
      log: { abort, pretty, response },
    },
  } = getConfig(HttpConfigSchema)
) {
  const logger = pino({
    redact: {
      paths: ["pid", "hostname", "rpc.system"],
      remove: true,
    },
    ...(pretty &&
      existsSync(join(__dirname, "pino-pretty-transport.mjs")) && {
        transport: {
          options: {},
          target: join(__dirname, "pino-pretty-transport.mjs"),
        },
      }),
  });

  const LoggerPlugin = new LoggingHandlerPlugin({
    generateId: () => uuid62(),
    logRequestAbort: abort,
    logRequestResponse: response,
    logger,
  });

  return { LoggerPlugin, logger };
}

export const { logger, LoggerPlugin } = createLoggerPlugin();

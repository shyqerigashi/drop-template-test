import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { serveStatic } from "@hono/node-server/serve-static";
import type { Hono } from "hono";
import type { StatusCode } from "hono/utils/http-status";

import { getConfig } from "~/common/config";
import { logger as baseLogger } from "~/common/logger/plugin";

import { ServeStaticConfigSchema } from "./serve-static.config";

const API_PACKAGE_ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../../..");
const logger = baseLogger.child({ module: "serve-static" });

export function honoUseServeStatic(
  app: Hono,
  { serveStatic: { enabled, items } } = getConfig(ServeStaticConfigSchema)
): void {
  if (!enabled || items.length === 0) {
    return;
  }

  for (const item of items) {
    if (item.redirect) {
      app.on(["GET", "HEAD"], item.url, (c) => c.redirect(item.redirect!, 302));
      logger.info(`Redirecting:\t${item.url} -> ${item.redirect}`);
    } else if (item.files) {
      const root = resolve(API_PACKAGE_ROOT, item.files);
      const baseUrl = item.url.endsWith("/*") ? item.url.slice(0, -2) || "/" : item.url;
      const middleware = serveStatic({
        root,
        rewriteRequestPath: (path) => path.replace(baseUrl, ""),
        onFound: item.cache
          ? (_diskPath, c) => {
              c.header("Cache-Control", item.cache);
            }
          : undefined,
      });
      app.use(item.url, middleware);
      if (item.url.endsWith("/*")) {
        app.use(item.url.slice(0, -2) || "/", middleware);
      }
      logger.info(`Serving files:\t${item.url} from ${root}`);
    } else if (item.file) {
      const absFile = resolve(API_PACKAGE_ROOT, item.file);
      app.use(item.url, serveStatic({ path: absFile }));
      logger.info(`Serving file:\t${item.url} from ${absFile}`);
    } else if (item.status) {
      app.use(item.url, async (c) => c.body(null, Number(item.status) as StatusCode));
    } else {
      logger.warn(`Invalid item:\t ${item.url}`);
    }
  }
}

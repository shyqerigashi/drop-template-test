import type { OpenAPIHandler } from "@orpc/openapi/fetch";
import { type implement } from "@orpc/server";
import type { Hono } from "hono";
import { cors } from "hono/cors";

import { getConfig } from "~/common/config";
import { type ORPCContext } from "~/common/contexts/base";
import { HttpConfigSchema } from "~/common/http/http.config";
import { logger } from "~/common/logger/plugin";

import { getOpenAPISpec, scalarHtml } from "./openapi.helpers";

export function honoUseDocs(
  app: Hono,
  options: {
    contractRouter?: ReturnType<typeof implement>;
    title: string;
    docsPrefix: string;
    prefix: string;
  }
) {
  const { contractRouter, prefix, title, docsPrefix } = options;
  app.use(`${prefix}${docsPrefix}/openapi.json`, async (c, _next) => {
    const spec = await getOpenAPISpec(contractRouter, prefix, title);
    return c.json(spec, 200);
  });
  app.use(`${prefix}${docsPrefix}`, async (c, _next) =>
    c.html(scalarHtml(`${prefix}${docsPrefix}/openapi.json`, title))
  );
  logger.info(`OpenAPI spec available at ${prefix}${docsPrefix}`);
}

export function honoUseOrpc(
  app: Hono,
  options: {
    handler: OpenAPIHandler<ORPCContext>;
    prefix: string;
  }
) {
  const { handler, prefix } = options;

  app.use(`${prefix}/*`, async (c) => {
    const { matched, response } = await handler.handle(c.req.raw, {
      context: {},
      prefix: prefix as `/${string}`,
    });
    return matched ? c.newResponse(response.body, response) : c.notFound();
  });
}

function getOrigins({ http: { webUrl, adminUrl } } = getConfig(HttpConfigSchema)) {
  return [webUrl, adminUrl].reduce<string[]>((acc, url) => {
    if (url) {
      acc.push(new URL(url).origin);
    }
    return acc;
  }, []);
}

export function honoUseCors(app: Hono, config = getConfig(HttpConfigSchema)) {
  app.use(
    "*",
    cors({
      allowHeaders: ["Authorization", "Content-Type", "X-Token"],
      allowMethods: ["GET", "HEAD", "PUT", "POST", "DELETE", "PATCH", "OPTIONS"],
      credentials: true,
      origin: getOrigins(config),
    })
  );
}

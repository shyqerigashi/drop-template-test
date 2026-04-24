import { serve } from "@hono/node-server";
import { Hono } from "hono";

import { getConfig } from "~/common/config";
import { getDb } from "~/common/database/db";
import { honoUseDocs, honoUseOrpc, honoUseCors } from "~/common/http/hono.helpers";
import { HttpConfigSchema } from "~/common/http/http.config";
import { honoUseServeStatic } from "~/common/http/serve-static/serve-static.helpers";
import { logger } from "~/common/logger/plugin";

import { adminContractRouter } from "./admin.contract";
import { routerFactory } from "./router";

const db = await getDb();
const httpConfig = getConfig(HttpConfigSchema);

const app = new Hono();

honoUseCors(app);

const { staffAuthHandler, adminHandler } = routerFactory(db);

honoUseDocs(app, {
  contractRouter: adminContractRouter,
  title: httpConfig.http.apiTitle,
  prefix: httpConfig.http.apiAdminPrefix,
  docsPrefix: httpConfig.http.apiDocsPrefix,
});

app.use(`${httpConfig.http.apiAdminPrefix}${httpConfig.http.apiAuthPrefix}/*`, async (c) =>
  staffAuthHandler.handler(c.req.raw)
);

honoUseOrpc(app, {
  handler: adminHandler,
  prefix: httpConfig.http.apiAdminPrefix,
});

honoUseServeStatic(app);

app.use("/", async (c) => c.json({ message: "API is running" }));

serve({ fetch: app.fetch, port: httpConfig.http.port }, () => {
  logger.info(`API server listening on ${httpConfig.http.apiDomain} port ${httpConfig.http.port}`);
});

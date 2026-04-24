import { OpenAPIGenerator } from "@orpc/openapi";
import type { implement } from "@orpc/server";
import { ZodToJsonSchemaConverter } from "@orpc/zod/zod4";

/**
 * Display Scalar API Reference with Supabase JWT Bearer authentication
 */
export function scalarHtml(specUrl: string, title: string): string {
  const scalarConfig: Record<string, unknown> = {
    agent: { disabled: true },
    authentication: {
      preferredSecurityScheme: "bearerAuth",
      securitySchemes: {
        bearerAuth: {
          bearerFormat: "JWT",
          scheme: "bearer",
          type: "http",
        },
      },
    },
    hideClientButton: true,
    persistAuth: true,
    showDeveloperTools: "never",
    telemetry: false,
    url: specUrl,
  };

  return `<!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.44.18/dist/style.min.css" />
  </head>
  <body>
    <div id="app"></div>
    <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.44.18/dist/browser/standalone.min.js"></script>
    <script>
      Scalar.createApiReference('#app', ${JSON.stringify(scalarConfig)});
    </script>
  </body>
  </html>`;
}

const generator = new OpenAPIGenerator({
  schemaConverters: [new ZodToJsonSchemaConverter()],
});

export async function getOpenAPISpec(
  router: ReturnType<typeof implement>,
  baseUrl?: string,
  title?: string
) {
  const spec = await generator.generate(router, {
    components: {
      securitySchemes: {
        bearerAuth: {
          bearerFormat: "JWT",
          description: "Session access token",
          scheme: "bearer" as const,
          type: "http" as const,
        },
      },
    },
    info: { title: title ?? "API", version: "1.0.0" },
    servers:
      baseUrl !== undefined && baseUrl !== null && baseUrl !== "" ? [{ url: baseUrl }] : undefined,
  });
  return spec;
}

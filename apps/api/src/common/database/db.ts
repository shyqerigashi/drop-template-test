import type { Logger } from "drizzle-orm";
import type { drizzle } from "drizzle-orm/postgres-js";

import { getConfig } from "~/common/config";

import { drizzleLogger } from "./drizzle-logger";
import { DrizzleConfigSchema } from "./drizzle.config";

export type Db = ReturnType<typeof drizzle>;

export async function getDb(
  { drizzle: { url, type, log } } = getConfig(DrizzleConfigSchema),
  logger: Logger | null = drizzleLogger
): Promise<Db> {
  if (!url) {
    throw new Error("Drizzle url not set");
  }
  if (type === "neon") {
    const Pool = (await import("@neondatabase/serverless")).Pool;
    const drizzle = (await import("drizzle-orm/neon-serverless")).drizzle;

    const pool = new Pool({ connectionString: url });
    return drizzle({
      client: pool,
      logger: log.query && logger !== null ? logger : undefined,
    }) as unknown as Db;
  }
  const postgres = (await import("postgres")).default;
  const { drizzle } = await import("drizzle-orm/postgres-js");

  return drizzle({
    client: postgres(url),
    logger: log.query && logger !== null ? logger : undefined,
  });
}

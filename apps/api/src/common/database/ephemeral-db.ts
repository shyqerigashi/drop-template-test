import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { getConfig } from "~/common/config";
import { DrizzleConfigSchema } from "~/common/database/drizzle.config";
import { uuid62 } from "~/common/utils/uuid";

import { type Db } from "./db";
import { drizzleLogger } from "./drizzle-logger";

const EPHEMERAL_DB_LOCK_KEY = 110_429_572_657_249;

function parseDatabaseUrl(url: string): {
  baseUrl: string;
  database: string;
  urlForDb: (db: string) => string;
} {
  const parsed = new URL(url);
  const database = decodedPathname(parsed) || "postgres";
  const baseUrl = `${parsed.protocol}//${parsed.username}:${parsed.password}@${parsed.hostname}:${parsed.port || 5432}`;
  const urlForDb = (db: string) => `${baseUrl}/${encodeURIComponent(db)}${parsed.search}`;
  return { baseUrl, database, urlForDb };
}

function decodedPathname(url: URL): string {
  const p = url.pathname;
  if (!p || p === "/") {
    return "";
  }
  return decodeURIComponent(p.slice(1));
}

/** Validate database name is a safe identifier */
function assertValidIdent(name: string): void {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
    throw new Error(`Invalid database identifier: ${name}`);
  }
}

export interface EphemeralDB {
  db: Db;
  client: ReturnType<typeof postgres>;
  cleanup: () => Promise<void>;
}

/**
 * Creates an ephemeral database by cloning the source (from API_DATABASE_URL)
 * After tests complete, call cleanup() to drop the ephemeral database.
 */
export async function createEphemeralDB(
  { drizzle: { allowEphemeral, url, log } } = getConfig(DrizzleConfigSchema)
): Promise<EphemeralDB> {
  if (!allowEphemeral) {
    throw new Error(`Drizzle ephemeral not enabled in STAGE=${process.env.STAGE}`);
  }
  if (!url) {
    throw new Error("Drizzle Url configured");
  }

  const { database: sourceDb, urlForDb } = parseDatabaseUrl(url);
  const ephemeralName = `ephemeral_${uuid62()}`;
  assertValidIdent(sourceDb);
  assertValidIdent(ephemeralName);

  // Connect to "postgres" to run DDL (CREATE/DROP DATABASE)
  const controlUrl = urlForDb("postgres");
  const controlClient = postgres(controlUrl, { max: 1 });

  // Only one database can be created at a time
  await controlClient`SELECT pg_advisory_lock(${EPHEMERAL_DB_LOCK_KEY})`;

  try {
    await controlClient`
      CREATE DATABASE ${controlClient(ephemeralName)} WITH TEMPLATE ${controlClient(sourceDb)}
    `;
  } catch (error) {
    await controlClient.end();
    throw error;
  } finally {
    await controlClient`SELECT pg_advisory_unlock(${EPHEMERAL_DB_LOCK_KEY})`;
  }

  const ephemeralUrl = urlForDb(ephemeralName);
  const client = postgres(ephemeralUrl, { max: 10 });
  const db = drizzle({
    client,
    logger: log.query ? drizzleLogger : undefined,
  });

  const cleanup = async (): Promise<void> => {
    await client.end();
    await controlClient`DROP DATABASE IF EXISTS ${controlClient(ephemeralName)}`;
    await controlClient.end();
  };

  return { cleanup, client, db: db as unknown as Db };
}

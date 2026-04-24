import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname } from "path";

import { migrate } from "drizzle-orm/postgres-js/migrator";

import { getConfig } from "~/common/config";

import { getDb } from "../db";
import { DrizzleConfigSchema } from "../drizzle.config";
import { executeFixture } from "../fixture";
import { createSeedFixtures } from "../seed";

const stage = process.env.STAGE ?? "local";
if (!["local", "test"].includes(stage) && process.env.FORCE_STAGE !== "true") {
  console.log(`Trying to run in STAGE='${stage}'. Use FORCE_STAGE=true to override.`);
  process.exit(1);
}

const {
  drizzle: { allowReset },
} = getConfig(DrizzleConfigSchema);

if (!allowReset) {
  throw new Error(`Resetting drizzle database not enabled for STAGE=${stage}`);
}

const migrationsFolder = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../../../resources/drizzle/migrations"
);

if (!existsSync(migrationsFolder)) {
  throw new Error(`Drizzle migrations not found`);
}

const db = await getDb();

// Delete all tables
await db.execute(`DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;`);
await db.execute(`DROP SCHEMA IF EXISTS drizzle CASCADE;`);

console.log(`Database cleared`);

// Apply migrations
await migrate(db, { migrationsFolder });

console.log(`Database migrated`);

// Seed
await executeFixture(db, createSeedFixtures({ inserted: false }));

console.log(`Database seeded`);

await db.$client.end();

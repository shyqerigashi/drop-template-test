import { resolveConfigSync, getString } from "@povio/resolve-config";
import { defineConfig } from "drizzle-kit";

const stage = process.env.STAGE ?? "local";
if (!["local", "test"].includes(stage) && process.env.FORCE_STAGE !== "true") {
  console.log(`Trying to run in STAGE='${stage}'. Use FORCE_STAGE=true to override.`);
  process.exit(1);
}
process.env.stage = stage;

const env = resolveConfigSync({ module: "config", stage, target: "resolved" });

export default defineConfig({
  dbCredentials: { url: getString(env, "drizzle.url") },
  dialect: "postgresql",
  out: "./resources/drizzle/migrations",
  schema: "./src/drizzle.ts",
});

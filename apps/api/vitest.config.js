import path from "node:path";

import { defineConfig, defaultExclude } from "vitest/config";

const stage = process.env.STAGE ?? "test";
if (!["local", "test"].includes(stage) && process.env.FORCE_STAGE !== "true") {
  console.log(`Trying to run in STAGE='${stage}'. Use FORCE_STAGE=true to override.`);
  process.exit(1);
}
process.env.STAGE = stage;

/** Coverage artifacts: `coverage-summary.json`, `coverage-final.json`, `lcov.info` (tooling / LLM-friendly). */
const coverageDir = path.resolve(import.meta.dirname, ".tmp/coverage");

export default defineConfig({
  resolve: {
    alias: {
      "~": path.resolve(import.meta.dirname, "./src"),
    },
  },
  test: {
    exclude: [...defaultExclude, "**/dist/**", "**/*.test-utils.ts"],
    env: {
      STAGE: stage,
    },
    environment: "node",
    globals: true,
    testTimeout: 10_000,
    coverage: {
      all: true,
      /** json-summary → coverage-summary.json; json → coverage-final.json; lcov → lcov.info */
      reporter: ["json-summary", "json", "lcov", "text-summary"],
      reportsDirectory: coverageDir,
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: [
        "**/*.test.ts",
        "**/*.test-utils.ts",
        "**/*.mock.ts",
        "**/tests/**",
        "**/dist/**",
        "**/node_modules/**",
      ],
    },
  },
});

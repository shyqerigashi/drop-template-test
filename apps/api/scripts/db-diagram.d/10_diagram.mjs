#!/usr/bin/env zx

import { spawn } from "node:child_process";
import { watch } from "node:fs";
import { join } from "node:path";

import { $, path } from "zx";

const PORT = 3500;
const ROOT_DIR = path.resolve(import.meta.dirname, "../..");
const WATCH_DIR = join(ROOT_DIR, "src");
const OUTPUT_DIR = join(ROOT_DIR, ".tmp/drizzle-diagram");

const build = () =>
  $`pnpx @liam-hq/cli erd build --output-dir .tmp/drizzle-diagram --format drizzle --input "src/**/*.drizzle.ts"`;

await build();

spawn("pnpx", ["serve", OUTPUT_DIR, "-l", String(PORT)], {
  detached: true,
  stdio: "ignore",
}).unref();

let debounce;
watch(WATCH_DIR, { recursive: true }, (_, filename) => {
  if (!filename?.endsWith(".drizzle.ts")) return;
  clearTimeout(debounce);
  debounce = setTimeout(() => {
    console.log(`[db:diagram] ${filename} changed, rebuilding...`);
    build().catch((e) => console.error("[db:diagram] build failed:", e));
  }, 100);
});

console.log(`[db:diagram] Watching ${WATCH_DIR} for *.drizzle.ts changes`);
console.log(`[db:diagram] Serving at http://localhost:${PORT}`);

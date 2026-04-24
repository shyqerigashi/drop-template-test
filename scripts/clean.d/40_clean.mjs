#!/usr/bin/env zx

import fs from "node:fs";
import path from "node:path";

import { $ } from "zx";

const SKIP = new Set(["node_modules", ".git", ".cursor"]);

await $`rimraf apps/*/dist apps/*/.turbo apps/*/.tmp apps/*/.tanstack .turbo`;

/** Post-order prune: one readdir per dir; `root` is never removed. */
function pruneEmptyDirs(dir, root) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }

  let occupied = false;
  for (const e of entries) {
    if (!e.isDirectory() || SKIP.has(e.name)) {
      occupied = true;
      continue;
    }
    const child = path.join(dir, e.name);
    pruneEmptyDirs(child, root);
    if (fs.existsSync(child)) occupied = true;
  }

  if (!occupied && dir !== root) {
    try {
      fs.rmdirSync(dir);
    } catch {
      // ENOENT / ENOTEMPTY / race
    }
  }
}

const apps = path.resolve(import.meta.dirname, "../..", "apps");
pruneEmptyDirs(apps, apps);

#!/usr/bin/env zx

import { $ } from "zx";

if ($.env.STAGE !== "local") {
  console.error("STAGE should be 'local'");
  process.exit(1);
}

#!/usr/bin/env zx

import { $ } from "zx";

if ($.env.STAGE !== "test") {
  console.error("STAGE should be 'test'");
  process.exit(1);
}

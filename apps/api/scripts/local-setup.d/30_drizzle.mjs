#!/usr/bin/env zx

import { $ } from "zx";

await $`pnpm db migrate`;

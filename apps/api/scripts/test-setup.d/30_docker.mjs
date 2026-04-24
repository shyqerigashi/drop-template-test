#!/usr/bin/env zx

import os from "os";

import { $, spinner } from "zx";

// Get database URL from config
const DATABASE_URL = (
  await $`pnpm resolve-config get --target resolved --property drizzle.url`
).stdout.trim();
const { hostname: host, port } = new URL(DATABASE_URL);

// Check if database port is accepting connections
const isDatabaseRunning = async () => {
  try {
    if (os.platform() === "win32") {
      const result =
        await $`powershell -Command "Test-NetConnection -ComputerName ${host} -Port ${port} -InformationLevel Quiet"`;
      return result.stdout.trim() === "True";
    }
    return (await $`nc -z ${host} ${port}`.exitCode) === 0;
  } catch {
    return false;
  }
};

if (!(await isDatabaseRunning())) {
  await $`echo "Starting docker compose..."`;
  await $`docker compose --profile test up -d`;
  await spinner("Waiting for database to be ready...", async () => {
    for (let retries = 30; retries > 0; retries--) {
      if (await isDatabaseRunning()) {
        return;
      }
      console.log(`Waiting for database to be ready... ${retries} retries left`);
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
    throw new Error("Database failed to start in time");
  });
}

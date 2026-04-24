import { sql } from "drizzle-orm";

import type { Db } from "~/common/database/db";
import type {
  ProviderHealthState,
  ProviderStatusDetail,
} from "~/common/utils/provider-status.models";

function firstRow(result: unknown): Record<string, unknown> {
  if (Array.isArray(result) && result.length > 0) {
    return result[0] as Record<string, unknown>;
  }
  throw new Error("Expected at least one row from SQL");
}

/** Verifies **`pg_catalog.lo_from_bytea`** exists (required for the Postgres blob backend). */
export async function buildPostgresStorageProviderStatus(
  db: Db,
  provider: string
): Promise<{ details: ProviderStatusDetail[]; message?: string; ok: ProviderHealthState }> {
  const details: ProviderStatusDetail[] = [{ key: "provider", label: "Provider", value: provider }];

  try {
    const row = await db.execute(sql`
      SELECT EXISTS (
        SELECT 1
        FROM pg_catalog.pg_proc
        WHERE proname = 'lo_from_bytea'
          AND pronamespace = (SELECT oid FROM pg_catalog.pg_namespace WHERE nspname = 'pg_catalog')
      ) AS available
    `);
    const raw = (firstRow(row) as { available: unknown }).available;
    const loOk = raw === true || raw === "t" || raw === "true";
    details.push({
      key: "lo_from_bytea",
      label: "lo_from_bytea",
      value: loOk ? "available" : "missing",
    });

    if (!loOk) {
      return {
        details,
        message: "PostgreSQL function pg_catalog.lo_from_bytea is not available",
        ok: "error",
      };
    }

    return { details, ok: "ok" };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    details.push({
      key: "lo_from_bytea",
      label: "lo_from_bytea",
      value: "check failed",
    });
    details.push({
      key: "error",
      label: "Error",
      value: message.slice(0, 500),
    });
    return { details, message, ok: "error" };
  }
}

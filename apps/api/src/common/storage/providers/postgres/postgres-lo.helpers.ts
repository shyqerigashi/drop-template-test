import { sql } from "drizzle-orm";

import type { Db } from "~/common/database/db";

function firstRow(result: unknown): Record<string, unknown> {
  if (Array.isArray(result) && result.length > 0) {
    return result[0] as Record<string, unknown>;
  }
  throw new Error("Expected at least one row from SQL");
}

/** Create a large object from bytes; returns the new OID as a number. */
export async function pgLargeObjectFromBytea(db: Db, bytes: Buffer): Promise<number> {
  const result = await db.execute(sql`SELECT lo_from_bytea(0, ${bytes})::bigint AS loid`);
  const row = firstRow(result) as { loid: string | bigint };
  const loid = row.loid;
  return typeof loid === "bigint" ? Number(loid) : Number(loid);
}

export async function pgLargeObjectUnlink(db: Db, loid: number): Promise<void> {
  await db.execute(sql`SELECT lo_unlink(${loid}::oid)`);
}

/** Read entire large object as bytes (uses single-arg `lo_get`, compatible with Postgres 14+). */
export async function pgLargeObjectToBuffer(db: Db, loid: number): Promise<Buffer> {
  const result = await db.execute(sql`SELECT lo_get(${loid}::oid) AS bytes`);
  const row = firstRow(result) as { bytes: Buffer | null };
  const b = row.bytes;
  if (b == null) {
    return Buffer.alloc(0);
  }
  return Buffer.isBuffer(b) ? b : Buffer.from(b as Uint8Array);
}

import { createHash } from "node:crypto";

import basex from "base-x";
import { v7 } from "uuid";

const BASE62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

const bs62 = basex(BASE62);

const UUID_HYPHENATED = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function bytesToUuid(buf: Buffer): string {
  if (buf.length !== 16) {
    throw new Error("Expected 16 bytes for UUID");
  }
  const hex = buf.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function parseUuidToBytes(uuid: string): Buffer {
  const h = uuid.replace(/-/g, "");
  if (h.length !== 32 || !/^[0-9a-f]{32}$/i.test(h)) {
    throw new Error("Invalid UUID");
  }
  return Buffer.from(h, "hex");
}

export { v7 as uuid };

/** New UUID v7 as a base62 string (~22 chars). */
export function uuid62(): string {
  return toBase62(v7());
}

/**
 * Deterministic base62 id (~22 chars) from a seed string (fixtures, seed config).
 * SHA-256(seed) → first 16 bytes, then RFC 4122 version-4 / variant bits so the value
 * is a valid UUID in the DB. One-way: you cannot recover the seed from the id.
 */
export function uuid62FromSeed(seed: string): string {
  const buf = createHash("sha256").update(seed, "utf8").digest().subarray(0, 16);
  buf[6] = (buf[6] & 0x0f) | 0x40;
  buf[8] = (buf[8] & 0x3f) | 0x80;
  return toBase62(bytesToUuid(buf));
}

/** Canonical UUID string → base62. */
export function toBase62(uuid: string): string {
  return bs62.encode(parseUuidToBytes(uuid));
}

/**
 * Accepts a base62-encoded UUID (16 bytes) or a canonical UUID (with or without hyphens).
 * Returns lowercase hyphenated UUID. Throws if the value is neither.
 */
export function toUUID(value: string): string {
  if (UUID_HYPHENATED.test(value)) {
    return value;
  }

  try {
    const decoded = Buffer.from(bs62.decode(value));
    if (decoded.length === 16) {
      return bytesToUuid(decoded);
    }
  } catch {}

  throw new Error("Invalid id: expected base62 UUID or canonical UUID");
}

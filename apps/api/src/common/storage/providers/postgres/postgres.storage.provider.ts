import { Readable } from "node:stream";
import { buffer } from "node:stream/consumers";

import { eq } from "drizzle-orm";

import { getConfig } from "~/common/config";
import type { Db } from "~/common/database/db";
import type { ProviderStatus } from "~/common/utils/provider-status.models";
import { uuid62 } from "~/common/utils/uuid";

import { sha256Hex } from "../../helpers/hash";
import { StorageProviderDisabledError, type StorageProvider } from "../../storage-provider";
import type { StorageProviderCapabilities, StoredObjectMetadata } from "../../storage.types";

import { storageObjectsTable } from "./persistors/storage-objects.drizzle";
import {
  pgLargeObjectFromBytea,
  pgLargeObjectToBuffer,
  pgLargeObjectUnlink,
} from "./postgres-lo.helpers";
import { buildPostgresStorageProviderStatus } from "./postgres-status.helpers";
import {
  type PostgresStorageProviderConfig,
  PostgresStorageProviderConfigSchema,
} from "./postgres.storage.config";

const capabilities: StorageProviderCapabilities = {
  directRead: true,
  directWrite: true,
  multipartUpload: false,
  presignedDownload: false,
  presignedPost: false,
  presignedPut: false,
};

/**
 * Stores blobs as PostgreSQL large objects. **`providerKey`** is the object id (uuid62); when used with media
 * flows it matches **`media.id`** and a **`media`** row must exist first so the FK on **`storage_objects`**
 * can be satisfied.
 */
export class PostgresStorageProvider implements StorageProvider {
  readonly capabilities = capabilities;

  private readonly disabled: boolean;

  public readonly slug: string;

  public readonly label: string;

  /**
   * **`config`** defaults to **`getConfig(PostgresStorageProviderConfigSchema)`** — Postgres is **disabled by default**.
   * When **`media.postgres.enabled`** is true, optional **`slug`** / **`label`** override the defaults **`postgres`** / **`Postgres`**.
   */
  constructor(
    private readonly db: Db,
    config: PostgresStorageProviderConfig = getConfig(PostgresStorageProviderConfigSchema)
  ) {
    const pg = config.storage.postgres;
    if (!pg.enabled) {
      this.disabled = true;
      this.slug = "postgres";
      this.label = "Postgres";
      return;
    }
    this.disabled = false;
    this.slug = pg.slug ?? "postgres";
    this.label = pg.label ?? "Postgres";
  }

  private assertEnabled(): void {
    if (this.disabled) {
      throw new StorageProviderDisabledError(this.slug);
    }
  }

  async status(): Promise<ProviderStatus> {
    const checkedAt = new Date().toISOString();
    if (this.disabled) {
      return {
        checkedAt,
        details: [{ key: "enabled", label: "Enabled", value: "no" }],
        ok: "disabled",
      };
    }
    const result = await buildPostgresStorageProviderStatus(this.db, this.slug);
    return {
      checkedAt,
      details: result.details,
      message: result.message,
      ok: result.ok,
    };
  }

  async computeProviderKey(): Promise<{ providerKey: string }> {
    return { providerKey: uuid62() };
  }

  async putObject(params: {
    contentType: string;
    providerKey: string;
    stream: Readable;
    contentLength?: number;
  }): Promise<{ providerKey: string }> {
    this.assertEnabled();
    const providerKey = params.providerKey;

    const buf = await buffer(params.stream);
    const [existing] = await this.db
      .select()
      .from(storageObjectsTable)
      .where(eq(storageObjectsTable.id, providerKey))
      .limit(1);
    if (existing) {
      await pgLargeObjectUnlink(this.db, existing.loid);
    }
    const loid = await pgLargeObjectFromBytea(this.db, buf);
    await this.db
      .insert(storageObjectsTable)
      .values({
        id: providerKey,
        loid,
        mimeType: params.contentType,
      })
      .onConflictDoUpdate({
        set: {
          loid,
          mimeType: params.contentType,
        },
        target: storageObjectsTable.id,
      });
    return { providerKey };
  }

  async getObject(params: { providerKey: string }): Promise<Readable> {
    this.assertEnabled();
    const [row] = await this.db
      .select()
      .from(storageObjectsTable)
      .where(eq(storageObjectsTable.id, params.providerKey))
      .limit(1);
    if (!row) {
      throw new Error(`media object not found: ${params.providerKey}`);
    }
    const buf = await pgLargeObjectToBuffer(this.db, row.loid);
    return Readable.from(buf);
  }

  async getObjectMetadata(params: { providerKey: string }): Promise<StoredObjectMetadata> {
    this.assertEnabled();
    const [row] = await this.db
      .select()
      .from(storageObjectsTable)
      .where(eq(storageObjectsTable.id, params.providerKey))
      .limit(1);
    if (!row) {
      throw new Error(`media object not found: ${params.providerKey}`);
    }
    const buf = await pgLargeObjectToBuffer(this.db, row.loid);
    const body = new Uint8Array(buf);
    const fileHash = sha256Hex(body);
    return {
      contentType: row.mimeType,
      fileHash,
      providerEtag: `"${fileHash.slice(0, 32)}"`,
      sizeBytes: body.byteLength,
    };
  }

  async deleteObject(params: { providerKey: string }): Promise<void> {
    this.assertEnabled();
    const [row] = await this.db
      .select()
      .from(storageObjectsTable)
      .where(eq(storageObjectsTable.id, params.providerKey))
      .limit(1);
    if (row) {
      await pgLargeObjectUnlink(this.db, row.loid);
    }
    await this.db.delete(storageObjectsTable).where(eq(storageObjectsTable.id, params.providerKey));
  }
}

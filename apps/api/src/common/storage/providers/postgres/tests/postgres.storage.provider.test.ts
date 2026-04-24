import { Readable } from "node:stream";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { getConfig } from "~/common/config";
import { createEphemeralDB, type EphemeralDB } from "~/common/database/ephemeral-db";
import { StorageService } from "~/common/storage/storage.service";
import { storageProviderContractTests } from "~/common/storage/tests/storage-provider-contract.test-utils";
import { uuid62FromSeed } from "~/common/utils/uuid";

import { PostgresStorageProviderConfigSchema } from "../postgres.storage.config";
import { PostgresStorageProvider } from "../postgres.storage.provider";

describe("PostgresStorageProvider / StorageService", () => {
  let testDb!: EphemeralDB;
  let provider!: PostgresStorageProvider;
  let service!: StorageService;

  beforeAll(async () => {
    testDb = await createEphemeralDB();
    provider = new PostgresStorageProvider(testDb.db, {
      storage: { postgres: { enabled: true } },
    });
    service = new StorageService([provider], {
      storage: {
        defaultProvider: "postgres",
        secret: "test-media-download-jwt-secret-32chars!",
      },
    });
  });

  afterAll(async () => {
    await testDb.cleanup();
  });

  storageProviderContractTests({
    create: async () => ({ service }),
    label: "postgres",
  });

  it("when disabled via config, status is disabled", async () => {
    const disabledProvider = new PostgresStorageProvider(
      testDb.db,
      getConfig(PostgresStorageProviderConfigSchema, {
        storage: { postgres: { enabled: false } },
      })
    );
    const s = await disabledProvider.status();
    expect(s.ok).toBe("disabled");
  });

  it("status returns ok with details when the database is reachable", async () => {
    const s = await provider.status();
    expect(s.ok).toBe("ok");
    expect(s.checkedAt.length).toBeGreaterThan(0);
    expect(s.details.map((d) => `${d.key}=${d.value}`)).toContain("lo_from_bytea=available");
  });

  it("initPresignedUpload throws because Postgres provider has no presigned PUT", async () => {
    await expect(
      service.createPresignedPut({
        contentType: "image/png",
        maxBytes: 1000,
        providerKey: uuid62FromSeed("media-presign-fail"),
      })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("finalizeUpload returns metadata after direct upload", async () => {
    const key = uuid62FromSeed("media-finalize-1");
    const body = new TextEncoder().encode("hello-pg");
    await service.putObject({
      contentType: "image/png",
      providerKey: key,
      stream: Readable.from([Buffer.from(body)]),
    });
    const meta = await service.validateObject({
      contentType: "image/png",
      maxBytes: 50_000,
      providerKey: key,
    });
    expect(meta.sizeBytes).toBe(body.byteLength);
    expect(meta.fileHash).toBeDefined();
  });
});

import { describe, expect, it } from "vitest";

import type { StorageProvider } from "~/common/storage/storage-provider";
import type { StorageConfig } from "~/common/storage/storage.config";
import { StorageService } from "~/common/storage/storage.service";
import type { StorageProviderCapabilities } from "~/common/storage/storage.types";
import type { ProviderStatus } from "~/common/utils/provider-status.models";

const stubCapabilities: StorageProviderCapabilities = {
  directRead: false,
  directWrite: false,
  multipartUpload: false,
  presignedDownload: false,
  presignedPost: false,
  presignedPut: false,
};

/** Minimal {@link StorageProvider} for wiring tests only. */
class StubStorageProvider implements StorageProvider {
  readonly capabilities = stubCapabilities;

  constructor(
    public readonly slug: string,
    public readonly label: string
  ) {}

  async status(): Promise<ProviderStatus> {
    return {
      checkedAt: new Date().toISOString(),
      details: [],
      ok: "ok",
    };
  }

  async computeProviderKey(params: { providerKey: string }): Promise<{ providerKey: string }> {
    return { providerKey: params.providerKey };
  }
}

const testConfig = {
  storage: {
    defaultProvider: "pg",
    secret: "test-media-download-jwt-secret-32chars!",
  },
} satisfies StorageConfig;

describe("StorageService (unit)", () => {
  it("throws when default provider slug is missing from providers", () => {
    expect(
      () => new StorageService([new StubStorageProvider("other", "Other")], testConfig)
    ).toThrow(/Default storage provider/);
  });

  it("throws on duplicate provider slugs", () => {
    expect(
      () =>
        new StorageService(
          [new StubStorageProvider("pg", "A"), new StubStorageProvider("pg", "B")],
          testConfig
        )
    ).toThrow(/Duplicate storage provider slug/);
  });

  it("listProviders returns all registered providers in constructor order", async () => {
    const storage = new StorageService(
      [new StubStorageProvider("pg", "Postgres"), new StubStorageProvider("b", "Beta")],
      testConfig
    );
    await expect(storage.listProviders()).resolves.toEqual([
      { label: "Postgres", value: "pg" },
      { label: "Beta", value: "b" },
    ]);
  });

  it("listProviders with status merges status per provider", async () => {
    const storage = new StorageService(
      [new StubStorageProvider("b", "Beta"), new StubStorageProvider("pg", "Postgres")],
      testConfig
    );
    const rows = await storage.listProviders({ status: true });
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ label: "Beta", value: "b", status: { ok: "ok" } });
    expect(rows[1]).toMatchObject({ label: "Postgres", value: "pg", status: { ok: "ok" } });
  });
});

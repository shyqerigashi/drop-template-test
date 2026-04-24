import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { getConfig } from "~/common/config";
import { StorageProviderDisabledError } from "~/common/storage/storage-provider";
import { StorageService } from "~/common/storage/storage.service";
import { storageProviderContractTests } from "~/common/storage/tests/storage-provider-contract.test-utils";

import { FilesystemStorageProviderConfigSchema } from "../fs.storage.config";
import { FilesystemStorageProvider } from "../fs.storage.provider";

describe("FilesystemStorageProvider / StorageService", () => {
  let rootDir!: string;
  let provider!: FilesystemStorageProvider;
  let service!: StorageService;

  beforeAll(async () => {
    rootDir = await mkdtemp(path.join(tmpdir(), "media-fs-contract-"));
    const enabledConfig = getConfig(FilesystemStorageProviderConfigSchema, {
      storage: { filesystem: { enabled: true, root: rootDir } },
    });
    provider = new FilesystemStorageProvider(enabledConfig);
    service = new StorageService([provider], {
      storage: {
        defaultProvider: "filesystem",
        secret: "test-media-download-jwt-secret-32chars!",
      },
    });
  });

  afterAll(async () => {
    await rm(rootDir, { force: true, recursive: true });
  });

  storageProviderContractTests({
    create: async () => ({ service }),
    label: "filesystem",
  });

  it("when disabled, status is disabled and put throws", async () => {
    const disabledProvider = new FilesystemStorageProvider(
      getConfig(FilesystemStorageProviderConfigSchema, {
        storage: { filesystem: { enabled: false } },
      })
    );
    const s = await disabledProvider.status();
    expect(s.ok).toBe("disabled");
    await expect(
      disabledProvider.putObject({
        contentType: "application/octet-stream",
        providerKey: "x",
        stream: Readable.from([Buffer.from([1])]),
      })
    ).rejects.toThrow(StorageProviderDisabledError);
  });

  it("status returns ok when the root is writable", async () => {
    const s = await provider.status();
    expect(s.ok).toBe("ok");
    expect(s.details.map((d) => `${d.key}=${d.value}`)).toContain("writable=yes");
  });

  it("writes .meta.json with contentType and reads it back", async () => {
    const providerKey = "meta-json-roundtrip";
    await provider.putObject({
      contentType: "image/png",
      providerKey,
      stream: Readable.from([Buffer.from([1, 2])]),
    });
    const objectPath = path.join(rootDir, providerKey);
    const raw = await readFile(`${objectPath}.meta.json`, "utf8");
    const parsed = JSON.parse(raw) as {
      contentType: string;
      fileHash: string;
      sizeBytes: number;
    };
    expect(parsed.contentType).toBe("image/png");
    expect(parsed.sizeBytes).toBe(2);
    expect(typeof parsed.fileHash).toBe("string");
    const md = await provider.getObjectMetadata({ providerKey });
    expect(md.contentType).toBe("image/png");
    expect(md.sizeBytes).toBe(2);
    expect(md.fileHash).toBe(parsed.fileHash);
  });

  it("allows extra keys in .meta.json when the required fields are present", async () => {
    const providerKey = "meta-json-extra-keys";
    await provider.putObject({
      contentType: "application/pdf",
      providerKey,
      stream: Readable.from([Buffer.from([3])]),
    });
    const objectPath = path.join(rootDir, providerKey);
    const raw = await readFile(`${objectPath}.meta.json`, "utf8");
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    parsed.internalNote = "x";
    await writeFile(`${objectPath}.meta.json`, JSON.stringify(parsed), "utf8");
    const md = await provider.getObjectMetadata({ providerKey });
    expect(md.contentType).toBe("application/pdf");
  });
});

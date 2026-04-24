import { beforeAll, describe, expect, it } from "vitest";

import { getConfig } from "~/common/config";
import { StorageService } from "~/common/storage/storage.service";
import { storageProviderContractTests } from "~/common/storage/tests/storage-provider-contract.test-utils";

import { S3StorageProviderConfigSchema } from "../s3.storage.config";
import { S3StorageProvider } from "../s3.storage.provider";

const s3StorageProviderConfig = getConfig(S3StorageProviderConfigSchema);

describe.skipIf(!s3StorageProviderConfig.storage.s3?.enabled)(
  "S3StorageProvider / StorageService (integration)",
  () => {
    let provider!: S3StorageProvider;
    let service!: StorageService;

    beforeAll(async () => {
      provider = new S3StorageProvider(s3StorageProviderConfig);
      service = new StorageService([provider], {
        storage: {
          defaultProvider: "s3",
          secret: "test-media-download-jwt-secret-32chars!",
        },
      });
    });

    storageProviderContractTests({
      create: async () => ({
        service,
      }),
      label: "s3",
    });

    it("status returns ok when the bucket is reachable", async () => {
      const s = await provider.status();
      expect(s.ok).toBe("ok");
      expect(s.details.map((d) => d.key)).toContain("headBucket");
    });
  }
);

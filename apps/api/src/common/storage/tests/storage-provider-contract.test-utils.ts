import { Readable } from "node:stream";
import { buffer } from "node:stream/consumers";

import { describe, expect, it } from "vitest";

import type { StorageService } from "~/common/storage/storage.service";
import { uuid62FromSeed } from "~/common/utils/uuid";

/**
 * Shared storage contract tests for any {@link StorageService} backed by a single provider.
 */
export function storageProviderContractTests(ctx: {
  /** Display name for nested describe */
  label: string;
  create: () => Promise<{
    service: StorageService;
  }>;
}): void {
  const { create, label } = ctx;

  describe(`${label} (contract)`, () => {
    it("regular direct upload and download roundtrip", async () => {
      const providerKey = uuid62FromSeed(`storage-contract-${label}-roundtrip`);
      const { service } = await create();
      const body = new TextEncoder().encode("contract-payload");
      await service.putObject({
        contentType: "image/png",
        providerKey,
        stream: Readable.from([Buffer.from(body)]),
      });
      const stream = await service.getObject({ providerKey });
      const out = await buffer(stream);
      expect(new TextDecoder().decode(out)).toBe("contract-payload");
    });

    it("presigned upload behavior matches provider capabilities", async () => {
      const providerKey = uuid62FromSeed(`storage-contract-${label}-presigned-put`);
      const { service } = await create();
      const provider = service.resolveProvider();

      if (provider.capabilities.presignedPut) {
        const presigned = await service.createPresignedPut({
          contentType: "image/png",
          maxBytes: 1000,
          providerKey,
        });
        expect(presigned.method).toBe("PUT");
        expect(presigned.url.length).toBeGreaterThan(0);
        return;
      }

      await expect(
        service.createPresignedPut({
          contentType: "image/png",
          maxBytes: 1000,
          providerKey,
        })
      ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    });
  });
}

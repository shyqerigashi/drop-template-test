import { describe, expect, it, vi } from "vitest";

import type { StorageService } from "~/common/storage/storage.service";

import { StorageAdminService } from "../storage.admin.service";

describe("StorageAdminService", () => {
  it("maps provider status rows to admin response shape", async () => {
    const listProvidersMock = vi.fn().mockResolvedValueOnce([
      {
        label: "S3",
        status: { checkedAt: new Date().toISOString(), details: [], ok: "ok" as const },
        value: "s3",
      },
    ]);
    const storageService = {
      listProviders: listProvidersMock,
    } as unknown as StorageService;
    const service = new StorageAdminService(storageService);

    const out = await service.listStatuses();

    expect(listProvidersMock).toHaveBeenCalledWith({ status: true });
    expect(out).toEqual({
      providers: [
        {
          label: "S3",
          slug: "s3",
          status: expect.objectContaining({ ok: "ok" }),
        },
      ],
    });
  });
});

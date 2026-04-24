import { Readable } from "node:stream";

import { describe, expect, it, vi } from "vitest";

import { BadRequestError, NotFoundError } from "~/common/exceptions";
import type { StorageProvider } from "~/common/storage/storage-provider";
import type { StorageConfig } from "~/common/storage/storage.config";
import { StorageService } from "~/common/storage/storage.service";
import type { StorageProviderCapabilities } from "~/common/storage/storage.types";
import type { ProviderStatus } from "~/common/utils/provider-status.models";

import { MediaService } from "../media.service";
import { MEDIA_UPLOAD_MAX_BYTES } from "../media.upload.constants";
import type { MediaRepository } from "../persistors/media.repository";

const capabilities: StorageProviderCapabilities = {
  directRead: true,
  directWrite: true,
  multipartUpload: false,
  presignedDownload: true,
  presignedPost: false,
  presignedPut: true,
};

class StubStorageProvider implements StorageProvider {
  readonly capabilities = capabilities;
  readonly label = "Provider";
  readonly slug = "test";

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

const storageConfig = {
  storage: {
    defaultProvider: "test",
    secret: "01234567890123456789012345678901",
  },
} satisfies StorageConfig;

function createSubject() {
  const deleteByIdMock = vi.fn();
  const findByIdMock = vi.fn();
  const insertMock = vi.fn();
  const listLabelsMock = vi.fn();
  const paginateMock = vi.fn();
  const softDeleteMock = vi.fn();
  const updateMediaMock = vi.fn();
  const repo = {
    deleteById: deleteByIdMock,
    findById: findByIdMock,
    insert: insertMock,
    listLabels: listLabelsMock,
    paginate: paginateMock,
    softDelete: softDeleteMock,
    updateMedia: updateMediaMock,
  } as unknown as MediaRepository;

  const storage = new StorageService([new StubStorageProvider()], storageConfig);
  const service = new MediaService(storage, repo);
  return {
    deleteByIdMock,
    findByIdMock,
    insertMock,
    listLabelsMock,
    paginateMock,
    repo,
    service,
    softDeleteMock,
    storage,
    updateMediaMock,
  };
}

describe("MediaService", () => {
  it("listLabels returns provider labels from storage", async () => {
    const { service, storage } = createSubject();
    vi.spyOn(storage, "listProviders").mockResolvedValueOnce([{ label: "Test", value: "test" }]);

    const out = await service.listLabels({ field: "provider", limit: 50 });

    expect(out).toEqual({ items: [{ label: "Test", value: "test" }] });
  });

  it("listLabels delegates to repository for mimeType/resourceType", async () => {
    const { listLabelsMock, service } = createSubject();
    listLabelsMock.mockResolvedValueOnce({
      items: [{ label: "image/png", value: "image/png" }],
    });

    const out = await service.listLabels({ field: "mimeType", limit: 10, q: " png " });

    expect(listLabelsMock).toHaveBeenCalledWith({ field: "mimeType", limit: 10, q: "png" });
    expect(out.items[0]?.value).toBe("image/png");
  });

  it("updateMedia rejects empty patch payload", async () => {
    const { service } = createSubject();
    await expect(service.updateMedia("m1", {})).rejects.toBeInstanceOf(BadRequestError);
  });

  it("updateMedia throws not found when repository update returns null", async () => {
    const { service, updateMediaMock } = createSubject();
    updateMediaMock.mockResolvedValueOnce(false);

    await expect(
      service.updateMedia("missing", { resourceKey: "missing/resource" })
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("deleteMedia soft-deletes when storage deletion fails", async () => {
    const { findByIdMock, service, softDeleteMock, storage, updateMediaMock } = createSubject();
    const row = {
      deletedAt: null,
      id: "m1",
      metadata: {},
      provider: "test",
      providerKey: "k1",
      uploadedAt: new Date(),
    };
    findByIdMock.mockResolvedValueOnce(row as never);
    vi.spyOn(storage, "deleteObject").mockRejectedValueOnce(new Error("delete failed"));
    updateMediaMock.mockResolvedValueOnce({ id: "m1" } as never);
    findByIdMock.mockResolvedValueOnce(row as never);
    softDeleteMock.mockResolvedValueOnce(true as never);

    const out = await service.deleteMedia("m1");

    expect(softDeleteMock).toHaveBeenCalledWith("m1");
    expect(updateMediaMock).toHaveBeenCalled();
    expect(out).toEqual({ deleted: true });
  });

  it("presignUploadMedia returns provider-only response when presigned put unsupported", async () => {
    const { insertMock, service, storage } = createSubject();
    vi.spyOn(storage, "computeProviderKey").mockResolvedValueOnce({ providerKey: "rk/m1" });
    vi.spyOn(storage, "resolveProvider").mockReturnValueOnce({
      capabilities: { ...capabilities, presignedPut: false },
    } as StorageProvider);

    const out = await service.presignUploadMedia({
      mimeType: "image/png",
      originalFileName: "avatar.png",
      resourceKey: "staff/avatar",
      sizeBytes: 123,
    });

    expect(insertMock).toHaveBeenCalled();
    expect(out.provider).toBe("test");
    expect(out.providerKey).toBe("rk/m1");
    expect(out.url).toBeUndefined();
  });

  it("presignUploadMedia requests presigned put when supported", async () => {
    const { insertMock, service, storage } = createSubject();
    vi.spyOn(storage, "computeProviderKey").mockResolvedValueOnce({ providerKey: "rk/m2" });
    vi.spyOn(storage, "resolveProvider").mockReturnValueOnce({
      capabilities,
    } as StorageProvider);
    vi.spyOn(storage, "createPresignedPut").mockResolvedValueOnce({
      method: "PUT",
      url: "https://upload.example.test",
    });

    const out = await service.presignUploadMedia({
      mimeType: "image/png",
      originalFileName: "avatar.png",
      resourceKey: "staff/avatar",
      sizeBytes: 456,
    });

    expect(insertMock).toHaveBeenCalled();
    expect(out.url).toBe("https://upload.example.test");
    expect(out.method).toBe("PUT");
  });

  it("finalizeUploadMedia validates size mismatch", async () => {
    const { findByIdMock, service, storage } = createSubject();
    findByIdMock.mockResolvedValueOnce({
      id: "m3",
      mimeType: "image/png",
      provider: "test",
      providerKey: "rk/m3",
      sizeBytes: 100,
    } as never);
    vi.spyOn(storage, "validateObject").mockResolvedValueOnce({
      contentType: "image/png",
      fileHash: "h",
      providerEtag: "e",
      sizeBytes: 99,
    });

    await expect(service.finalizeUploadMedia({ mediaId: "m3" })).rejects.toBeInstanceOf(
      BadRequestError
    );
  });

  it("uploadPreparedMedia rejects size above max", async () => {
    const { findByIdMock, service } = createSubject();
    findByIdMock.mockResolvedValueOnce({
      id: "m4",
      mimeType: "image/png",
      provider: "test",
      providerKey: "rk/m4",
      sizeBytes: null,
      uploadedAt: null,
    } as never);
    const file = new File([new Uint8Array(MEDIA_UPLOAD_MAX_BYTES + 1)], "x.png", {
      type: "image/png",
    });

    await expect(service.uploadPreparedMedia("m4", { file })).rejects.toBeInstanceOf(
      BadRequestError
    );
  });

  it("getMediaDownloadUrl rejects not-uploaded records", async () => {
    const { findByIdMock, service } = createSubject();
    findByIdMock.mockResolvedValueOnce({
      id: "m5",
      mimeType: "image/png",
      uploadedAt: null,
    } as never);

    await expect(service.getMediaDownloadUrl("m5")).rejects.toBeInstanceOf(BadRequestError);
  });

  it("getMediaStream returns stream for uploaded object", async () => {
    const { findByIdMock, service, storage } = createSubject();
    const row = {
      id: "m6",
      mimeType: "image/png",
      provider: "test",
      providerKey: " rk/m6 ",
      uploadedAt: new Date(),
    };
    const stream = Readable.from([Buffer.from("ok")]);
    const getObjectMock = vi.spyOn(storage, "getObject").mockResolvedValueOnce(stream);
    findByIdMock.mockResolvedValueOnce(row as never);

    const out = await service.getMediaStream("m6");

    expect(out.row.id).toBe("m6");
    expect(getObjectMock).toHaveBeenCalledWith({ provider: "test", providerKey: "rk/m6" });
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";
import type { z } from "zod";

import type { ActionLogService } from "~/common/action-log/action-log.service";
import { type HttpConfigSchema } from "~/common/http/http.config";
import type { StorageConfig } from "~/common/storage/storage.config";

import type { MediaService } from "../../media.service";
import { MediaAdminService } from "../media.admin.service";

type HttpConfig = z.infer<typeof HttpConfigSchema>;

const httpConfig: HttpConfig = {
  http: {
    adminUrl: "http://admin.local",
    apiAdminPrefix: "/admin/api",
    apiAuthPrefix: "/auth",
    apiDocsPrefix: "/docs",
    apiDomain: "http://api.local",
    apiTitle: "API",
    debug: false,
    log: { abort: false, pretty: false, response: false },
    port: 3000,
    webUrl: "http://web.local",
  },
};

const storageConfig: StorageConfig = {
  storage: {
    defaultProvider: "s3",
    secret: "01234567890123456789012345678901",
  },
};

describe(MediaAdminService, () => {
  const record = vi.fn();
  const presignUploadMedia = vi.fn();
  const uploadPreparedMedia = vi.fn();

  const mediaService = {
    presignUploadMedia,
    uploadPreparedMedia,
  } as unknown as MediaService;

  const actionLog = {
    record,
  } as unknown as ActionLogService;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns provider presigned upload when provider supports presigned put", async () => {
    presignUploadMedia.mockResolvedValueOnce({
      mediaId: "m1",
      method: "PUT",
      provider: "s3",
      providerKey: "media/m1",
      url: "https://example.test/upload",
    });
    const service = new MediaAdminService(mediaService, actionLog, httpConfig, storageConfig);

    const out = await service.presignUploadMedia(
      {
        mimeType: "image/png",
        originalFileName: "avatar.png",
        resourceKey: "staff/avatar",
        sizeBytes: 123,
      },
      { actorId: "staff-1", actorType: "staff" }
    );

    expect(out).toEqual({
      mediaId: "m1",
      method: "PUT",
      provider: "s3",
      providerKey: "media/m1",
      url: "https://example.test/upload",
    });
  });

  it("returns backend upload url with token header when provider lacks presigned put", async () => {
    presignUploadMedia.mockResolvedValueOnce({
      mediaId: "m2",
      provider: "postgres",
      providerKey: "media/m2",
    });
    const service = new MediaAdminService(mediaService, actionLog, httpConfig, storageConfig);

    const out = await service.presignUploadMedia(
      {
        mimeType: "image/png",
        originalFileName: "avatar.png",
        resourceKey: "staff/avatar",
        sizeBytes: 456,
      },
      { actorId: "staff-1", actorType: "staff" }
    );

    expect(out.mediaId).toBe("m2");
    expect(out.method).toBe("POST");
    expect(out.url).toMatch(/^http:\/\/api\.local\/admin\/api\/media\/upload\/token\//);
    expect(out.headers?.["x-token"]).toBeTruthy();
  });

  it("uploadMediaWithToken resolves media id from token and uploads with prepared media flow", async () => {
    presignUploadMedia.mockResolvedValueOnce({
      mediaId: "m3",
      provider: "postgres",
      providerKey: "media/m3",
    });
    uploadPreparedMedia.mockResolvedValueOnce({ mediaId: "m3", uploaded: true });
    const service = new MediaAdminService(mediaService, actionLog, httpConfig, storageConfig);
    const tokenResult = await service.presignUploadMedia(
      {
        mimeType: "image/png",
        originalFileName: "avatar.png",
        resourceKey: "staff/avatar",
        sizeBytes: 456,
      },
      { actorId: "staff-1", actorType: "staff" }
    );
    const presignHeaders = tokenResult.headers as Record<string, string>;
    const uploadToken = presignHeaders["x-token"];
    expect(uploadToken.length).toBeGreaterThan(0);
    const file = new File([new Uint8Array([1, 2, 3])], "avatar.png", { type: "image/png" });

    const out = await service.uploadMediaWithToken({
      file,
      token: uploadToken,
    });

    expect(uploadPreparedMedia).toHaveBeenCalledWith("m3", { file });
    expect(out).toEqual({ uploaded: true });
  });
});

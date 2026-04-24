import type { Readable } from "node:stream";

import { SignJWT, jwtVerify } from "jose";

import { type ActionLogService } from "~/common/action-log/action-log.service";
import { getConfig } from "~/common/config";
import { type ListLabelsOutput } from "~/common/database/utils/labels.models";
import { createPaginatedResponse } from "~/common/database/utils/pagination";
import { UnauthorizedError } from "~/common/exceptions";
import { HttpConfigSchema } from "~/common/http/http.config";
import { StorageConfigSchema } from "~/common/storage/storage.config";

import { type MediaListLabelsInput, type MediaPaginateInput } from "../media.models";
import { type MediaService } from "../media.service";
import type { MediaRecord } from "../persistors/media.repository";

import {
  MEDIA_ADMIN_DOWNLOAD_JWT_AUDIENCE,
  MEDIA_ADMIN_DOWNLOAD_PATH,
  type MediaAdminDeleteMediaOutput,
  type MediaAdminDownloadMediaInput,
  type MediaAdminFinalizeUploadInput,
  type MediaAdminGetMediaDownloadUrlOutput,
  type MediaAdminGetMediaInput,
  type MediaAdminItem,
  type MediaAdminPaginateOutput,
  type MediaAdminPresignUploadInput,
  type MediaAdminPresignUploadOutput,
  type MediaAdminUpdateMediaInput,
  type MediaAdminUploadInput,
} from "./media.admin.models";

const MEDIA_UPLOAD_JWT_AUDIENCE = "media_upload";

export class MediaAdminService {
  private readonly mediaJwtSigningSecret: Uint8Array;

  constructor(
    private readonly mediaService: MediaService,
    private readonly actionLog: ActionLogService,
    private readonly httpConfig = getConfig(HttpConfigSchema),
    private readonly storageConfig = getConfig(StorageConfigSchema)
  ) {
    this.mediaJwtSigningSecret = new TextEncoder().encode(this.storageConfig.storage.secret);
  }

  async getMedia(input: MediaAdminGetMediaInput): Promise<MediaAdminItem | null> {
    return await this.mediaService.getMedia(input.mediaId);
  }

  async paginateMedia(input: MediaPaginateInput): Promise<MediaAdminPaginateOutput> {
    const { items, totalItems } = await this.mediaService.paginateMedia(input);
    return createPaginatedResponse(items, totalItems, input);
  }

  async listLabels(input: MediaListLabelsInput): Promise<ListLabelsOutput> {
    return await this.mediaService.listLabels(input);
  }

  async deleteMedia(
    input: MediaAdminGetMediaInput,
    actor?: { actorId: string; actorType: string }
  ): Promise<MediaAdminDeleteMediaOutput> {
    await this.actionLog.record({
      ...actor,
      level: "info",
      payload: {
        mediaId: input.mediaId,
      },
      source: "media.delete",
      summary: "Deleted media",
    });
    return this.mediaService.deleteMedia(input.mediaId);
  }

  async uploadMedia(
    input: MediaAdminUploadInput,
    actor: { actorId: string; actorType: string }
  ): Promise<MediaAdminItem> {
    await this.actionLog.record({
      ...actor,
      level: "info",
      payload: {
        resourceId: input.resourceId,
        resourceKey: input.resourceKey,
        resourceRole: input.resourceRole,
        resourceType: input.resourceType,
        provider: input.provider,
      },
      source: "media.upload",
      summary: "Uploaded media",
    });
    return this.mediaService.uploadMedia(input, actor);
  }

  async presignUploadMedia(
    input: MediaAdminPresignUploadInput,
    actor: { actorId: string; actorType: string }
  ): Promise<MediaAdminPresignUploadOutput> {
    await this.actionLog.record({
      ...actor,
      level: "info",
      payload: {
        mimeType: input.mimeType,
        resourceId: input.resourceId,
        resourceKey: input.resourceKey,
        resourceRole: input.resourceRole,
        resourceType: input.resourceType,
        sizeBytes: input.sizeBytes,
        provider: input.provider,
      },
      source: "media.upload.presign",
      summary: "Presigned media upload",
    });
    const created = await this.mediaService.presignUploadMedia(input, actor);
    if (created.method && created.url) {
      return {
        headers: created.headers,
        mediaId: created.mediaId,
        method: created.method,
        provider: created.provider,
        providerKey: created.providerKey,
        url: created.url,
      };
    }
    const token = await this.signMediaToken(created.mediaId, MEDIA_UPLOAD_JWT_AUDIENCE, actor);
    const base = this.httpConfig.http.apiDomain.replace(/\/$/, "");
    return {
      headers: { "x-token": token },
      mediaId: created.mediaId,
      method: "POST",
      provider: created.provider,
      providerKey: created.providerKey,
      url: `${base}${this.httpConfig.http.apiAdminPrefix}/media/upload/token/${encodeURIComponent(token)}`,
    };
  }

  async uploadMediaWithToken(input: { token: string; file: File }): Promise<{ uploaded: true }> {
    const { mediaId, actorId, actorType } = await this.verifyMediaToken(
      input.token,
      MEDIA_UPLOAD_JWT_AUDIENCE
    );
    await this.mediaService.uploadPreparedMedia(mediaId, { file: input.file });
    await this.actionLog.record({
      actorId,
      actorType,
      level: "info",
      payload: { mediaId },
      source: "media.upload.token",
      summary: "Uploaded media with token",
    });
    return { uploaded: true };
  }

  async finalizeUploadMedia(
    input: MediaAdminFinalizeUploadInput,
    actor: { actorId: string; actorType: string }
  ): Promise<MediaAdminItem> {
    await this.actionLog.record({
      ...actor,
      level: "info",
      payload: {
        mediaId: input.mediaId,
      },
      source: "media.upload.finalize",
      summary: "Finalized media upload",
    });
    return this.mediaService.finalizeUploadMedia(input);
  }

  async updateMedia(
    input: MediaAdminUpdateMediaInput,
    actor?: { actorId: string; actorType: string }
  ): Promise<MediaAdminItem> {
    await this.actionLog.record({
      ...actor,
      level: "info",
      payload: {
        mediaId: input.mediaId,
        resourceId: input.resourceId,
        resourceKey: input.resourceKey,
        resourceRole: input.resourceRole,
        resourceType: input.resourceType,
      },
      source: "media.update",
      summary: "Updated media",
    });
    return this.mediaService.updateMedia(input.mediaId, {
      resourceId: input.resourceId,
      resourceKey: input.resourceKey,
      resourceRole: input.resourceRole,
      resourceType: input.resourceType,
    });
  }

  // --- Download ---

  async getMediaDownloadUrl(
    input: MediaAdminGetMediaInput
  ): Promise<MediaAdminGetMediaDownloadUrlOutput> {
    const presignedDownload = await this.mediaService.getMediaDownloadUrl(input.mediaId);
    if (presignedDownload) {
      return presignedDownload;
    }
    // fallback to JWT token-based download
    const token = await this.signMediaToken(input.mediaId, MEDIA_ADMIN_DOWNLOAD_JWT_AUDIENCE);
    const base = this.httpConfig.http.apiDomain.replace(/\/$/, "");
    const url = `${base}${this.httpConfig.http.apiAdminPrefix}${MEDIA_ADMIN_DOWNLOAD_PATH}?t=${encodeURIComponent(token)}`;
    return { method: "GET", url };
  }

  async getMediaStreamByToken(input: MediaAdminDownloadMediaInput): Promise<{
    row: MediaRecord;
    stream: Readable;
  }> {
    const { mediaId } = await this.verifyMediaToken(input.t, MEDIA_ADMIN_DOWNLOAD_JWT_AUDIENCE);
    return await this.mediaService.getMediaStream(mediaId);
  }

  private async signMediaToken(
    mediaId: string,
    audience: string,
    actor?: { actorId: string; actorType: string }
  ): Promise<string> {
    const payload = actor ? { actorId: actor.actorId, actorType: actor.actorType } : {};
    return new SignJWT(payload)
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(mediaId)
      .setAudience(audience)
      .setExpirationTime("5m")
      .setIssuedAt()
      .sign(this.mediaJwtSigningSecret);
  }

  private async verifyMediaToken(
    token: string,
    audience: string
  ): Promise<{ mediaId: string; actorId?: string; actorType?: string }> {
    const { payload } = await jwtVerify(token, this.mediaJwtSigningSecret, {
      audience,
    });
    if (typeof payload.sub !== "string" || !payload.sub) {
      throw new UnauthorizedError({ message: "Invalid or expired token" });
    }
    const actorId = typeof payload.actorId === "string" ? payload.actorId : undefined;
    const actorType = typeof payload.actorType === "string" ? payload.actorType : undefined;
    return { mediaId: payload.sub, actorId, actorType };
  }
}

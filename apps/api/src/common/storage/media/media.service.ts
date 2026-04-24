import { Readable } from "node:stream";

import { type ListLabelsOutput } from "~/common/database/utils/labels.models";
import { BadRequestError, NotFoundError } from "~/common/exceptions";
import { StorageService } from "~/common/storage/storage.service";
import { uuid62 } from "~/common/utils/uuid";

import { type StorageProvider } from "../storage-provider";

import {
  type MediaAdminFinalizeUploadInput,
  type MediaAdminPresignUploadInput,
  type MediaAdminUpdateMediaInput,
  type MediaAdminUploadInput,
} from "./admin/media.admin.models";
import { type MediaListLabelsInput, type MediaPaginateInput } from "./media.models";
import { MEDIA_UPLOAD_ALLOWED_MIME_TYPES, MEDIA_UPLOAD_MAX_BYTES } from "./media.upload.constants";
import { type MediaRecord, type MediaRepository } from "./persistors/media.repository";

/**
 * Media accounting (Drizzle) and orchestration; blob I/O uses {@link MediaService.storage}.
 */
export class MediaService {
  readonly storage: StorageService;

  constructor(
    readonly storageServiceOrProviders: StorageService | StorageProvider[],
    private readonly repo: MediaRepository
  ) {
    this.storage =
      storageServiceOrProviders instanceof StorageService
        ? storageServiceOrProviders
        : new StorageService(storageServiceOrProviders);
  }

  async getMedia(id: string): Promise<MediaRecord> {
    const row = await this.repo.findById(id);
    if (!row) {
      throw new NotFoundError({ id, resource: "media" });
    }
    return row;
  }

  async paginateMedia(
    input: MediaPaginateInput
  ): Promise<{ items: MediaRecord[]; totalItems: number }> {
    return this.repo.paginate(input);
  }

  /** Filter autocomplete: storage providers or distinct MIME / resource context columns. */
  async listLabels(input: MediaListLabelsInput): Promise<ListLabelsOutput> {
    const limit = input.limit ?? 50;
    const q = input.q?.trim() || undefined;
    switch (input.field) {
      case "provider": {
        const rows = await this.storage.listProviders();
        return {
          items: rows.map((r) => ({ label: r.label, value: r.value })),
        };
      }
      case "resourceType":
      case "resourceRole":
      case "mimeType": {
        return this.repo.listLabels({ field: input.field, limit, q });
      }
      default: {
        // eslint-disable-next-line @typescript-eslint/restrict-template-expressions
        throw new BadRequestError(`Invalid field: ${input.field}`);
      }
    }
  }

  async deleteMedia(mediaId: string): Promise<{ deleted: true }> {
    const r = this.repo;
    const row = await r.findById(mediaId);
    if (!row) {
      throw new NotFoundError({ id: mediaId, resource: "media" });
    }
    if (row.deletedAt) {
      return { deleted: true };
    }
    if (row.uploadedAt) {
      try {
        await this.storage.deleteObject({
          provider: row.provider,
          providerKey: row.providerKey,
        });
      } catch (error) {
        const deleteMessage = error instanceof Error ? error.message : String(error);
        await this.updateMedia(row.id, {
          metadata: {
            ...row.metadata,
            deleteError: {
              at: new Date().toISOString(),
              message: deleteMessage,
            },
          },
        });
        await r.softDelete(row.id);
        return { deleted: true };
      }
    }
    await r.deleteById(row.id);
    return { deleted: true };
  }

  async updateMedia(
    mediaId: string,
    fields: Omit<MediaAdminUpdateMediaInput, "mediaId"> & {
      fileHash?: string;
      metadata?: Record<string, unknown>;
      mimeType?: string;
      providerEtag?: string;
      providerKey?: string;
      sizeBytes?: number;
      uploadedAt?: Date;
      validatedAt?: Date;
    }
  ): Promise<MediaRecord> {
    if (Object.keys(fields).length === 0) {
      throw new BadRequestError("No fields provided to update");
    }

    const updated = await this.repo.updateMedia(mediaId, fields);
    if (!updated) {
      throw new NotFoundError({ id: mediaId, resource: "media" });
    }
    return this.getMedia(mediaId);
  }

  async uploadMedia(
    input: MediaAdminUploadInput,
    actor?: { actorId: string; actorType: string }
  ): Promise<MediaRecord> {
    const contentType = (input.file.type || "application/octet-stream").trim().toLowerCase();
    if (!isAllowedMediaMimeType(contentType)) {
      throw new BadRequestError("Unsupported media content type");
    }

    if (input.file.size <= 0) {
      throw new BadRequestError("file is empty");
    }

    if (input.file.size > MEDIA_UPLOAD_MAX_BYTES) {
      throw new BadRequestError(
        `Uploaded size ${input.file.size} exceeds max ${MEDIA_UPLOAD_MAX_BYTES}`
      );
    }

    let resourceKey = input.resourceKey;
    if (!resourceKey) {
      resourceKey =
        input.resourceId && input.resourceType
          ? `${input.resourceType}/${input.resourceId}`
          : uuid62();
    }

    const id = uuid62();
    const provider = input.provider?.trim() || this.storage.getDefaultProvider();
    const { providerKey } = await this.storage.computeProviderKey({
      mediaId: id,
      provider,
      providerKey: resourceKey,
    });

    await this.repo.insert({
      actorId: actor?.actorId.trim() || undefined,
      actorType: actor?.actorType.trim() || undefined,
      id,
      mimeType: contentType,
      originalFileName: input.file.name,
      provider,
      providerKey,
      resourceId: input.resourceId,
      resourceKey,
      resourceRole: input.resourceRole,
      resourceType: input.resourceType,
    });

    try {
      await this.storage.putObject({
        contentLength: input.file.size,
        contentType,
        provider,
        providerKey,
        stream: Readable.fromWeb(input.file.stream() as globalThis.ReadableStream),
      });
      const meta = await this.storage.validateObject({
        contentType,
        maxBytes: MEDIA_UPLOAD_MAX_BYTES,
        provider,
        providerKey,
      });
      await this.updateMedia(id, {
        fileHash: meta.fileHash,
        mimeType: meta.contentType,
        providerEtag: meta.providerEtag,
        sizeBytes: meta.sizeBytes,
        uploadedAt: new Date(),
      });
      return await this.getMedia(id);
    } catch (error) {
      await this.repo.deleteById(id).catch(() => {});
      throw error;
    }
  }

  async presignUploadMedia(
    input: MediaAdminPresignUploadInput,
    actor?: { actorId: string; actorType: string }
  ): Promise<{
    mediaId: string;
    method?: "PUT";
    provider: string;
    providerKey: string;
    url?: string;
    headers?: Record<string, string>;
  }> {
    const contentType = normalizeMediaMimeType(input.mimeType);
    validateMediaMimeType(contentType);
    validateMediaSizeBytes(input.sizeBytes);

    const id = uuid62();
    const provider = input.provider?.trim() || this.storage.getDefaultProvider();
    const { providerKey } = await this.storage.computeProviderKey({
      mediaId: id,
      provider,
      providerKey: input.resourceKey,
    });

    await this.repo.insert({
      actorId: actor?.actorId.trim() || undefined,
      actorType: actor?.actorType.trim() || undefined,
      id,
      mimeType: contentType,
      originalFileName: input.originalFileName,
      provider,
      providerKey,
      resourceId: input.resourceId,
      resourceKey: input.resourceKey,
      resourceRole: input.resourceRole,
      resourceType: input.resourceType,
      sizeBytes: input.sizeBytes,
    });

    try {
      const resolved = this.storage.resolveProvider(provider);
      if (!resolved.capabilities.presignedPut) {
        return { mediaId: id, provider, providerKey };
      }
      const presigned = await this.storage.createPresignedPut({
        contentType,
        expiresInSeconds: 300,
        maxBytes: MEDIA_UPLOAD_MAX_BYTES,
        provider,
        providerKey,
      });
      return { mediaId: id, provider, providerKey, ...presigned };
    } catch (error) {
      await this.repo.deleteById(id).catch(() => {});
      throw error;
    }
  }

  async finalizeUploadMedia(input: MediaAdminFinalizeUploadInput): Promise<MediaRecord> {
    const row = await this.repo.findById(input.mediaId);
    if (!row) {
      throw new NotFoundError({ id: input.mediaId, resource: "media" });
    }
    if (row.uploadedAt) {
      return row;
    }
    if (!row.mimeType) {
      throw new BadRequestError("Media file is missing expected content type");
    }
    const meta = await this.storage.validateObject({
      contentType: row.mimeType,
      maxBytes: MEDIA_UPLOAD_MAX_BYTES,
      provider: row.provider,
      providerKey: row.providerKey,
    });
    if (row.sizeBytes != null && meta.sizeBytes !== row.sizeBytes) {
      throw new BadRequestError(
        `Uploaded size ${meta.sizeBytes} does not match declared size ${row.sizeBytes}`
      );
    }
    await this.updateMedia(input.mediaId, {
      fileHash: meta.fileHash,
      mimeType: meta.contentType,
      providerEtag: meta.providerEtag,
      sizeBytes: meta.sizeBytes,
      uploadedAt: new Date(),
    });
    return await this.getMedia(input.mediaId);
  }

  async uploadPreparedMedia(
    mediaId: string,
    input: { file: File }
  ): Promise<{ uploaded: true; mediaId: string }> {
    const row = await this.repo.findById(mediaId);
    if (!row) {
      throw new NotFoundError({ id: mediaId, resource: "media" });
    }
    if (row.uploadedAt) {
      return { uploaded: true, mediaId };
    }
    if (!row.mimeType) {
      throw new BadRequestError("Media file is missing expected content type");
    }
    const contentType = normalizeMediaMimeType(input.file.type);
    if (contentType !== row.mimeType) {
      throw new BadRequestError(
        `Uploaded content type ${contentType} does not match expected ${row.mimeType}`
      );
    }
    if (row.sizeBytes != null && input.file.size !== row.sizeBytes) {
      throw new BadRequestError(
        `Uploaded size ${input.file.size} does not match declared size ${row.sizeBytes}`
      );
    }
    validateMediaSizeBytes(input.file.size);
    await this.storage.putObject({
      contentLength: input.file.size,
      contentType,
      provider: row.provider,
      providerKey: row.providerKey,
      stream: Readable.fromWeb(input.file.stream() as globalThis.ReadableStream),
    });
    return { mediaId, uploaded: true };
  }

  // --- Download ---

  async getMediaDownloadUrl(mediaId: string): Promise<{ method: "GET"; url: string } | null> {
    const row = await this.repo.findById(mediaId);
    if (!row) {
      throw new NotFoundError({ id: mediaId, resource: "media" });
    }
    if (!row.uploadedAt || !row.mimeType) {
      throw new BadRequestError("Media file is not available");
    }
    return this.storage.createPresignedDownload({
      filenameHint: row.originalFileName ?? null,
      provider: row.provider,
      providerKey: row.providerKey.trim(),
    });
  }

  async getMediaStream(mediaId: string): Promise<{ row: MediaRecord; stream: Readable }> {
    const row = await this.repo.findById(mediaId);
    if (!row) {
      throw new NotFoundError({ id: mediaId, resource: "media" });
    }
    if (!row.uploadedAt || !row.mimeType) {
      throw new BadRequestError("Media file is not available (not uploaded yet)");
    }
    const storageKey = row.providerKey.trim();
    const stream = await this.storage.getObject({
      provider: row.provider,
      providerKey: storageKey,
    });
    return { row, stream };
  }
}

function normalizeMediaMimeType(contentType: string): string {
  return (contentType || "application/octet-stream").trim().toLowerCase();
}

function validateMediaMimeType(contentType: string): void {
  if (!isAllowedMediaMimeType(contentType)) {
    throw new BadRequestError("Unsupported media content type");
  }
}

function validateMediaSizeBytes(sizeBytes: number): void {
  if (sizeBytes <= 0) {
    throw new BadRequestError("file is empty");
  }
  if (sizeBytes > MEDIA_UPLOAD_MAX_BYTES) {
    throw new BadRequestError(`Uploaded size ${sizeBytes} exceeds max ${MEDIA_UPLOAD_MAX_BYTES}`);
  }
}

function isAllowedMediaMimeType(contentType: string): boolean {
  return MEDIA_UPLOAD_ALLOWED_MIME_TYPES.some((allowed) =>
    allowed.endsWith("/*") ? contentType.startsWith(allowed.slice(0, -1)) : contentType === allowed
  );
}

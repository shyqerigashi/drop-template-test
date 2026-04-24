import type { Readable } from "node:stream";

import type { ProviderStatus } from "~/common/utils/provider-status.models";

import type {
  PresignedDownloadResult,
  PresignedPutResult,
  StoredObjectMetadata,
  StorageProviderCapabilities,
} from "./storage.types";

/** Thrown when a backend is disabled in config; {@link StorageProvider.status} returns **`ok: "disabled"`** instead. */
export class StorageProviderDisabledError extends Error {
  override readonly name = "StorageProviderDisabledError";
  constructor(readonly slug: string) {
    super(`Storage provider "${slug}" is disabled`);
  }
}

/**
 * Pluggable blob backend for {@link StorageService}. Implementations load their own config at app init.
 */
export interface StorageProvider {
  readonly slug: string;
  readonly label: string;
  readonly capabilities: StorageProviderCapabilities;

  /** Lightweight health probe; avoid large I/O. */
  status(): Promise<ProviderStatus>;

  computeProviderKey(params: {
    mediaId?: string;
    providerKey: string;
  }): Promise<{ providerKey: string }>;

  putObject?(params: {
    contentLength?: number;
    contentType: string;
    providerKey: string;
    stream: Readable;
  }): Promise<{ providerKey: string }>;

  getObject?(params: { providerKey: string }): Promise<Readable>;

  getObjectMetadata?(params: { providerKey: string }): Promise<StoredObjectMetadata>;

  deleteObject?(params: { providerKey: string }): Promise<void>;

  createPresignedPut?(params: {
    contentType: string;
    expiresInSeconds: number;
    maxBytes: number;
    providerKey: string;
  }): Promise<PresignedPutResult>;

  createPresignedDownload?(params: {
    expiresInSeconds: number;
    filenameHint?: string | null;
    providerKey: string;
  }): Promise<PresignedDownloadResult>;
}

/**
 * Shared types for pluggable object storage ({@link StorageProvider} + {@link StorageService}).
 */

import type { ProviderStatus } from "~/common/utils/provider-status.models";

/** Slug + display label for a registered storage provider; **`status`** is set when listing with **`status: true`**. */
export interface StorageProviderListEntry {
  label: string;
  value: string;
  status?: ProviderStatus;
}

export interface ListProvidersOptions {
  /** When true, each entry includes {@link ProviderStatus} from the provider’s `status()` probe. */
  status?: boolean;
}

export interface StorageProviderCapabilities {
  directRead: boolean;
  directWrite: boolean;
  multipartUpload: boolean;
  presignedDownload: boolean;
  presignedPost: boolean;
  presignedPut: boolean;
}

/** Metadata returned from storage after upload or head. */
export interface StoredObjectMetadata {
  sizeBytes: number;
  contentType: string;
  providerEtag: string;
  /** SHA-256 hex of object bytes when computed. */
  fileHash?: string;
}

export interface PresignedPutResult {
  url: string;
  method: "PUT";
  headers?: Record<string, string>;
}

export interface PresignedDownloadResult {
  url: string;
  method: "GET";
}

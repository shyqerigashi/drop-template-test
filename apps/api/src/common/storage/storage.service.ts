import type { Readable } from "node:stream";

import { getConfig } from "~/common/config";
import { BadRequestError, NotFoundError } from "~/common/exceptions";
import { type StorageConfig, StorageConfigSchema } from "~/common/storage/storage.config";

import type { StorageProvider } from "./storage-provider";
import type {
  ListProvidersOptions,
  PresignedPutResult,
  StorageProviderListEntry,
  StoredObjectMetadata,
} from "./storage.types";

/**
 * Provider map and low-level blob I/O (streams, presigned URLs, finalize). No Drizzle media accounting.
 */
export class StorageService {
  private readonly providersBySlug: ReadonlyMap<string, StorageProvider>;

  constructor(
    private readonly providers: readonly StorageProvider[],
    private readonly config: StorageConfig = getConfig(StorageConfigSchema)
  ) {
    const map = new Map<string, StorageProvider>();
    for (const p of providers) {
      if (map.has(p.slug)) {
        throw new Error(`Duplicate storage provider slug: ${p.slug}`);
      }
      map.set(p.slug, p);
    }
    if (!map.has(this.config.storage.defaultProvider)) {
      throw new Error(
        `Default storage provider "${this.config.storage.defaultProvider}" is not in the initialized provider list`
      );
    }
    this.providersBySlug = map;
  }

  getDefaultProvider(): string {
    return this.config.storage.defaultProvider;
  }

  listProviders(opts?: ListProvidersOptions): Promise<StorageProviderListEntry[]> {
    if (opts?.status === true) {
      return Promise.all(
        this.providers.map(async (p) => ({
          label: p.label.trim() || p.slug,
          value: p.slug,
          status: await p.status(),
        }))
      );
    }
    return Promise.resolve(
      this.providers.map((p) => ({
        label: p.label.trim() || p.slug,
        value: p.slug,
      }))
    );
  }

  resolveProvider(provider?: string | null): StorageProvider {
    const slug = provider?.trim() || this.config.storage.defaultProvider;
    const p = this.providersBySlug.get(slug);
    if (!p) {
      throw new BadRequestError(`Unknown media provider: ${slug}`);
    }
    return p;
  }

  async computeProviderKey(params: {
    mediaId?: string;
    provider?: string | null;
    providerKey: string;
  }): Promise<{ providerKey: string }> {
    const p = this.resolveProvider(params.provider);
    return p.computeProviderKey({ mediaId: params.mediaId, providerKey: params.providerKey });
  }

  async putObject(params: {
    contentType: string;
    provider?: string | null;
    providerKey: string;
    stream: Readable;
    contentLength?: number;
  }): Promise<{ providerKey: string }> {
    const p = this.resolveProvider(params.provider);
    if (!p.capabilities.directWrite || !p.putObject) {
      throw new BadRequestError(`Provider "${p.slug}" does not support direct upload`);
    }
    return await p.putObject({
      contentLength: params.contentLength,
      contentType: params.contentType,
      providerKey: params.providerKey,
      stream: params.stream,
    });
  }

  async getObject(params: { provider?: string | null; providerKey: string }): Promise<Readable> {
    const p = this.resolveProvider(params.provider);
    if (!p.capabilities.directRead || !p.getObject) {
      throw new BadRequestError(`Provider "${p.slug}" does not support direct download`);
    }
    try {
      return await p.getObject({ providerKey: params.providerKey });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message.includes("not found")) {
        throw new NotFoundError({ id: params.providerKey, resource: "storage_object" });
      }
      throw error;
    }
  }

  async createPresignedPut(params: {
    contentType: string;
    expiresInSeconds?: number;
    maxBytes: number;
    provider?: string | null;
    providerKey: string;
  }): Promise<PresignedPutResult> {
    const p = this.resolveProvider(params.provider);
    if (!p.capabilities.presignedPut || !p.createPresignedPut) {
      throw new BadRequestError(`Provider "${p.slug}" does not support presigned PUT upload`);
    }
    const expiresInSeconds = params.expiresInSeconds ?? 900;
    return p.createPresignedPut({
      contentType: params.contentType,
      expiresInSeconds,
      maxBytes: params.maxBytes,
      providerKey: params.providerKey,
    });
  }

  async validateObject(params: {
    contentType: string;
    fileHash?: string | null;
    maxBytes: number;
    provider?: string | null;
    providerKey: string;
  }): Promise<StoredObjectMetadata> {
    const p = this.resolveProvider(params.provider);
    if (!p.getObjectMetadata) {
      throw new BadRequestError(`Provider "${p.slug}" does not expose object metadata`);
    }
    let meta: StoredObjectMetadata;
    try {
      meta = await p.getObjectMetadata({ providerKey: params.providerKey });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message.includes("not found")) {
        throw new NotFoundError({ id: params.providerKey, resource: "storage_object" });
      }
      throw error;
    }
    if (normalizeMimeToken(meta.contentType) !== normalizeMimeToken(params.contentType)) {
      throw new BadRequestError(
        `Stored content type ${meta.contentType} does not match expected ${params.contentType}`
      );
    }
    if (meta.sizeBytes > params.maxBytes) {
      throw new BadRequestError(
        `Uploaded size ${meta.sizeBytes} exceeds declared max ${params.maxBytes}`
      );
    }
    if (params.fileHash && meta.fileHash && meta.fileHash !== params.fileHash) {
      throw new BadRequestError("File hash does not match expected value");
    }
    return meta;
  }

  async createPresignedDownload(params: {
    expiresInSeconds?: number;
    filenameHint?: string | null;
    provider?: string | null;
    providerKey: string;
  }): Promise<{ url: string; method: "GET" } | null> {
    const p = this.resolveProvider(params.provider);
    if (!p.capabilities.presignedDownload || !p.createPresignedDownload) {
      return null;
    }
    const expiresInSeconds = params.expiresInSeconds ?? 300;
    return p.createPresignedDownload({
      expiresInSeconds,
      filenameHint: params.filenameHint,
      providerKey: params.providerKey,
    });
  }

  async deleteObject(params: { provider?: string | null; providerKey: string }): Promise<void> {
    const p = this.resolveProvider(params.provider);
    if (!p.deleteObject) {
      throw new BadRequestError(`Provider "${p.slug}" does not support delete`);
    }
    await p.deleteObject({ providerKey: params.providerKey });
  }
}

function normalizeMimeToken(mime: string): string {
  return mime.split(";")[0].trim().toLowerCase();
}

import { Readable } from "node:stream";
import { buffer } from "node:stream/consumers";

import {
  DeleteObjectCommand,
  GetObjectCommand,
  type GetObjectCommandOutput,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { getConfig } from "~/common/config";
import type { ProviderStatus } from "~/common/utils/provider-status.models";

import { sha256Hex } from "../../helpers/hash";
import { StorageProviderDisabledError, type StorageProvider } from "../../storage-provider";
import { StorageProviderException } from "../../storage-provider.exception";
import type {
  PresignedDownloadResult,
  PresignedPutResult,
  StoredObjectMetadata,
  StorageProviderCapabilities,
} from "../../storage.types";

import { type S3StorageProviderConfig, S3StorageProviderConfigSchema } from "./s3.storage.config";

const capabilities: StorageProviderCapabilities = {
  directRead: true,
  directWrite: true,
  multipartUpload: false,
  presignedDownload: true,
  presignedPost: false,
  presignedPut: true,
};

function assertProviderKey(providerKey: string): void {
  if (!providerKey.trim()) {
    throw new Error("provider key is required");
  }
  if (providerKey.includes("\\") || providerKey.includes("..")) {
    throw new Error("invalid provider key");
  }
  if (
    providerKey
      .split("/")
      .filter((segment) => segment.length > 0)
      .some((segment) => /^\.+$/.test(segment))
  ) {
    throw new Error("invalid provider key");
  }
}

/**
 * S3-compatible object storage. **`providerKey`** may include `/` path segments; optional prefix
 * scopes keys under a folder in the bucket.
 */
export class S3StorageProvider implements StorageProvider {
  readonly capabilities = capabilities;

  private readonly disabled: boolean;

  private readonly bucket: string;

  private readonly client: S3Client | undefined;

  private readonly keyPrefix: string;

  public readonly slug = "s3";

  public readonly label = "S3";

  constructor(config: S3StorageProviderConfig = getConfig(S3StorageProviderConfigSchema)) {
    const s3 = config.storage.s3;
    if (s3?.enabled === false) {
      this.disabled = true;
      this.bucket = "";
      this.client = undefined;
      this.keyPrefix = "";
      return;
    }
    this.disabled = false;
    const bucket = s3?.bucket?.trim();
    const region = s3?.region?.trim();
    if (!bucket || !region) {
      throw new StorageProviderException(
        "S3 media provider is not configured (media.s3.bucket and media.s3.region)"
      );
    }
    const endpoint = s3?.endpoint?.trim();
    const accessKeyId = s3?.accessKeyId?.trim();
    const secretAccessKey = s3?.secretAccessKey?.trim();
    this.bucket = bucket;
    this.client = new S3Client({
      ...(endpoint ? { endpoint } : {}),
      ...(accessKeyId && secretAccessKey
        ? {
            credentials: {
              accessKeyId,
              secretAccessKey,
            },
          }
        : {}),
      region,
    });
    this.keyPrefix = s3?.keyPrefix?.trim() ? s3.keyPrefix.trim().replace(/\/?$/, "/") : "";
  }

  private getClient(): S3Client {
    if (this.disabled) {
      throw new StorageProviderDisabledError(this.slug);
    }
    if (!this.client) {
      throw new StorageProviderException(
        "S3 media provider is not configured (media.s3.bucket and media.s3.region)"
      );
    }
    return this.client;
  }

  private objectKey(providerKey: string): string {
    assertProviderKey(providerKey);
    return `${this.keyPrefix}${providerKey}`;
  }

  async status(): Promise<ProviderStatus> {
    const checkedAt = new Date().toISOString();
    if (this.disabled) {
      return {
        checkedAt,
        details: [{ key: "enabled", label: "Enabled", value: "no" }],
        ok: "disabled",
      };
    }
    const client = this.getClient();
    const details = [
      { key: "bucket", label: "Bucket", value: this.bucket },
      { key: "prefix", label: "Key prefix", value: this.keyPrefix || "(none)" },
    ];
    try {
      await client.send(new HeadBucketCommand({ Bucket: this.bucket }));
      details.push({ key: "headBucket", label: "Head bucket", value: "ok" });
      return { checkedAt, details, ok: "ok" };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      details.push({ key: "headBucket", label: "Head bucket", value: message });
      return {
        checkedAt,
        details,
        message,
        ok: "error",
      };
    }
  }

  async computeProviderKey(params: {
    mediaId?: string;
    providerKey: string;
  }): Promise<{ providerKey: string }> {
    this.getClient();
    const withSuffix = params.mediaId?.trim()
      ? `${params.providerKey.replace(/\/+$/, "")}/${params.mediaId.trim()}`
      : params.providerKey;
    assertProviderKey(withSuffix);
    return { providerKey: withSuffix };
  }

  async putObject(params: {
    contentType: string;
    providerKey: string;
    stream: Readable;
    contentLength?: number;
  }): Promise<{ providerKey: string }> {
    const client = this.getClient();
    if (params.contentLength != null) {
      await client.send(
        new PutObjectCommand({
          Body: params.stream,
          Bucket: this.bucket,
          ContentLength: params.contentLength,
          ContentType: params.contentType,
          Key: this.objectKey(params.providerKey),
        })
      );
      return { providerKey: params.providerKey };
    }
    const body = await buffer(params.stream);
    await client.send(
      new PutObjectCommand({
        Body: body,
        Bucket: this.bucket,
        ContentLength: body.byteLength,
        ContentType: params.contentType,
        Key: this.objectKey(params.providerKey),
      })
    );
    return { providerKey: params.providerKey };
  }

  private async getObjectOutputOrThrow(params: {
    providerKey: string;
  }): Promise<GetObjectCommandOutput> {
    const client = this.getClient();
    let out: GetObjectCommandOutput;
    try {
      out = await client.send(
        new GetObjectCommand({
          Bucket: this.bucket,
          Key: this.objectKey(params.providerKey),
        })
      );
    } catch (error) {
      const name =
        error && typeof error === "object" && "name" in error
          ? (error as { name: string }).name
          : "";
      const httpStatus =
        error && typeof error === "object" && "$metadata" in error
          ? (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode
          : undefined;
      if (name === "NoSuchKey" || name === "NotFound" || httpStatus === 404) {
        throw new Error(`media object not found: ${params.providerKey}`, { cause: error });
      }
      throw error;
    }
    if (!out.Body) {
      throw new Error(`media object not found: ${params.providerKey}`);
    }
    return out;
  }

  private async getObjectOnce(params: { providerKey: string }): Promise<{
    body: Uint8Array;
    contentType: string;
    etag: string;
  }> {
    const out = await this.getObjectOutputOrThrow(params);
    const chunks: Uint8Array[] = [];
    for await (const chunk of out.Body as AsyncIterable<Uint8Array>) {
      chunks.push(chunk);
    }
    const total = chunks.reduce((n, c) => n + c.byteLength, 0);
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.byteLength;
    }
    const contentType = out.ContentType?.trim() || "application/octet-stream";
    const etag = out.ETag?.replaceAll('"', "") ?? "";
    return { body: merged, contentType, etag };
  }

  async getObject(params: { providerKey: string }): Promise<Readable> {
    const out = await this.getObjectOutputOrThrow(params);
    return Readable.from(out.Body as AsyncIterable<Uint8Array>);
  }

  async getObjectMetadata(params: { providerKey: string }): Promise<StoredObjectMetadata> {
    const { body, contentType, etag } = await this.getObjectOnce(params);
    const fileHash = sha256Hex(body);
    return {
      contentType,
      fileHash,
      providerEtag: etag ? `"${etag}"` : `"${fileHash.slice(0, 32)}"`,
      sizeBytes: body.byteLength,
    };
  }

  async deleteObject(params: { providerKey: string }): Promise<void> {
    const client = this.getClient();
    await client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: this.objectKey(params.providerKey),
      })
    );
  }

  async createPresignedPut(params: {
    providerKey: string;
    contentType: string;
    maxBytes: number;
    expiresInSeconds: number;
  }): Promise<PresignedPutResult> {
    const client = this.getClient();
    const { contentType, expiresInSeconds, providerKey } = params;
    const cmd = new PutObjectCommand({
      Bucket: this.bucket,
      ContentType: contentType,
      Key: this.objectKey(providerKey),
    });
    const url = await getSignedUrl(client, cmd, {
      expiresIn: expiresInSeconds,
    });
    return { method: "PUT", url };
  }

  async createPresignedDownload(params: {
    providerKey: string;
    expiresInSeconds: number;
    filenameHint?: string | null;
  }): Promise<PresignedDownloadResult> {
    const client = this.getClient();
    const cmd = new GetObjectCommand({
      Bucket: this.bucket,
      Key: this.objectKey(params.providerKey),
      ...(params.filenameHint?.trim()
        ? { ResponseContentDisposition: `attachment; filename="${params.filenameHint.trim()}"` }
        : {}),
    });
    const url = await getSignedUrl(client, cmd, {
      expiresIn: params.expiresInSeconds,
    });
    return { method: "GET", url };
  }
}

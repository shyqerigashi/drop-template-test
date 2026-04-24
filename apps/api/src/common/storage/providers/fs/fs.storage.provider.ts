import { createHash } from "node:crypto";
import { createReadStream, createWriteStream, mkdirSync } from "node:fs";
import { mkdir, readFile, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

import { z } from "zod";

import { getConfig } from "~/common/config";
import type { ProviderStatus, ProviderStatusDetail } from "~/common/utils/provider-status.models";

import { StorageProviderDisabledError, type StorageProvider } from "../../storage-provider";
import { StorageProviderException } from "../../storage-provider.exception";
import type { StorageProviderCapabilities, StoredObjectMetadata } from "../../storage.types";

import {
  type FilesystemStorageProviderConfig,
  FilesystemStorageProviderConfigSchema,
} from "./fs.storage.config";

const capabilities: StorageProviderCapabilities = {
  directRead: true,
  directWrite: true,
  multipartUpload: false,
  presignedDownload: false,
  presignedPost: false,
  presignedPut: false,
};

function resolveSafeObjectPath(rootDir: string, providerKey: string): string {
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
  const rootResolved = path.resolve(rootDir);
  const full = path.resolve(rootResolved, providerKey);
  const prefix = rootResolved.endsWith(path.sep) ? rootResolved : rootResolved + path.sep;
  if (full !== rootResolved && !full.startsWith(prefix)) {
    throw new Error("invalid storage key");
  }
  return full;
}

/** JSON sidecar next to the blob: full {@link StoredObjectMetadata} fields + optional extras. */
const META_SUFFIX = ".meta.json";

function metaPath(objectPath: string): string {
  return `${objectPath}${META_SUFFIX}`;
}

/** Sidecar JSON next to the blob; written by {@link FilesystemStorageProvider.putObject}. */
const FsSidecarSchema = z.object({
  contentType: z
    .string()
    .transform((s) => s.trim())
    .pipe(z.string().min(1)),
  fileHash: z
    .string()
    .transform((s) => s.trim())
    .pipe(z.string().min(1)),
  providerEtag: z.string().optional(),
  sizeBytes: z.number().finite().nonnegative(),
});

type FsSidecar = z.infer<typeof FsSidecarSchema>;

async function writeObjectStreamWithSidecar(
  stream: Readable,
  objectPath: string,
  contentType: string
): Promise<void> {
  const hash = createHash("sha256");
  let sizeBytes = 0;
  await mkdir(path.dirname(objectPath), { recursive: true });
  const fileOut = createWriteStream(objectPath);
  await pipeline(
    stream,
    async function* passthroughHash(src: Readable) {
      for await (const chunk of src) {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as Uint8Array);
        hash.update(buf);
        sizeBytes += buf.length;
        yield buf;
      }
    },
    fileOut
  );
  const fileHash = hash.digest("hex");
  const sidecar: FsSidecar = {
    contentType,
    fileHash,
    providerEtag: `"${fileHash.slice(0, 32)}"`,
    sizeBytes,
  };
  await writeFile(metaPath(objectPath), JSON.stringify(sidecar), "utf8");
}

async function loadSidecar(objectPath: string): Promise<FsSidecar | null> {
  let raw: string;
  try {
    raw = await readFile(metaPath(objectPath), "utf8");
  } catch {
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
  const result = FsSidecarSchema.safeParse(parsed);
  return result.success ? result.data : null;
}

/**
 * Local filesystem blobs under **`media.filesystem.root`**. Each object is **`providerKey`** (supports `/` segments) plus a
 * **`*.meta.json`** sidecar holding full object metadata (`contentType`, `fileHash`, `sizeBytes`, `providerEtag`).
 */
export class FilesystemStorageProvider implements StorageProvider {
  readonly capabilities = capabilities;

  private readonly disabled: boolean;

  private readonly rootDir: string;

  public readonly slug = "filesystem";

  public readonly label = "Filesystem";

  constructor(
    config: FilesystemStorageProviderConfig = getConfig(FilesystemStorageProviderConfigSchema)
  ) {
    const fs = config.storage.filesystem;
    if (!fs.enabled) {
      this.disabled = true;
      this.rootDir = "";
      return;
    }
    const raw = fs.root?.trim();
    if (!raw) {
      throw new StorageProviderException(
        "Filesystem media provider is not configured for this environment (media.filesystem.root)"
      );
    }
    this.disabled = false;
    this.rootDir = path.resolve(raw);
    mkdirSync(this.rootDir, { recursive: true });
  }

  private assertEnabled(): void {
    if (this.disabled) {
      throw new StorageProviderDisabledError(this.slug);
    }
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
    const details: ProviderStatusDetail[] = [];
    const rootResolved = path.resolve(this.rootDir);
    details.push({ key: "root", label: "Root", value: rootResolved });
    try {
      const s = await stat(rootResolved);
      if (!s.isDirectory()) {
        return {
          checkedAt,
          details,
          message: "Media root is not a directory",
          ok: "error",
        };
      }
    } catch {
      return {
        checkedAt,
        details,
        message: "Media root does not exist or is not readable",
        ok: "error",
      };
    }
    const probe = path.join(rootResolved, `.media-write-probe-${process.pid}`);
    try {
      await writeFile(probe, "ok", "utf8");
      await unlink(probe);
      details.push({ key: "writable", label: "Writable", value: "yes" });
      return { checkedAt, details, ok: "ok" };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      details.push({ key: "writable", label: "Writable", value: message });
      return {
        checkedAt,
        details,
        message: "Media root is not writable",
        ok: "error",
      };
    }
  }

  async computeProviderKey(params: {
    mediaId?: string;
    providerKey: string;
  }): Promise<{ providerKey: string }> {
    this.assertEnabled();
    const withSuffix = params.mediaId?.trim()
      ? `${params.providerKey.replace(/\/+$/, "")}/${params.mediaId.trim()}`
      : params.providerKey;
    resolveSafeObjectPath(this.rootDir, withSuffix);
    return { providerKey: withSuffix };
  }

  async putObject(params: {
    contentType: string;
    providerKey: string;
    stream: Readable;
    contentLength?: number;
  }): Promise<{ providerKey: string }> {
    this.assertEnabled();
    const objectPath = resolveSafeObjectPath(this.rootDir, params.providerKey);
    await writeObjectStreamWithSidecar(params.stream, objectPath, params.contentType);
    return { providerKey: params.providerKey };
  }

  async getObject(params: { providerKey: string }): Promise<Readable> {
    this.assertEnabled();
    const objectPath = resolveSafeObjectPath(this.rootDir, params.providerKey);
    try {
      await stat(objectPath);
    } catch (error) {
      const err = error as NodeJS.ErrnoException;
      if (err.code === "ENOENT") {
        throw new Error(`media object not found: ${params.providerKey}`, { cause: error });
      }
      throw error;
    }
    return createReadStream(objectPath);
  }

  async getObjectMetadata(params: { providerKey: string }): Promise<StoredObjectMetadata> {
    this.assertEnabled();
    const objectPath = resolveSafeObjectPath(this.rootDir, params.providerKey);
    const sidecar = await loadSidecar(objectPath);
    if (!sidecar) {
      throw new Error(`media object not found: ${params.providerKey} (missing or invalid sidecar)`);
    }
    const { contentType, fileHash, sizeBytes, providerEtag } = sidecar;
    const resolvedEtag = providerEtag?.trim() ? providerEtag.trim() : `"${fileHash.slice(0, 32)}"`;
    return {
      contentType,
      fileHash,
      providerEtag: resolvedEtag,
      sizeBytes,
    };
  }

  async deleteObject(params: { providerKey: string }): Promise<void> {
    this.assertEnabled();
    const objectPath = resolveSafeObjectPath(this.rootDir, params.providerKey);
    try {
      await unlink(objectPath);
    } catch (error) {
      const err = error as NodeJS.ErrnoException;
      if (err.code !== "ENOENT") {
        throw error;
      }
    }
    try {
      await unlink(metaPath(objectPath));
    } catch (error) {
      const err = error as NodeJS.ErrnoException;
      if (err.code !== "ENOENT") {
        throw error;
      }
    }
  }
}

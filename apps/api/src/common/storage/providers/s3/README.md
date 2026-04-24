# Media (`common/storage/media`)

**`MediaService`** handles Drizzle **`media`** accounting and upload flows. **Blob I/O** lives in the parent **`common/storage`** tree (`StorageService` + `StorageProvider` implementations). **MIME/size limits** are enforced by callers (handlers / domain code), not by `MediaService`.

**Layout:** `../storage.config.ts` defines **`storage.defaultProvider`** and **`storage.secret`** (≥32 chars). **`persistors/`** holds the accounting schema. Provider implementations and Zod slices live under **`../providers/`** (see READMEs there).

**Startup** — construct `StorageService` with providers, then `MediaService`:

```ts
const storageService = new StorageService(
  [new PostgresStorageProvider(database), new FilesystemStorageProvider(), new S3StorageProvider()],
  getConfig(StorageConfigSchema)
);
const mediaService = new MediaService(storageService, mediaRepository);
```

`storage.defaultProvider` must match one provider slug; slugs must be unique. Disabled backends (`enabled: false` where supported) still register but throw on use; see per-provider docs under `providers/`.

**Provider docs:** [Postgres](../providers/postgres/README.md) · [Filesystem](../providers/fs/README.md) · [S3](../providers/s3/README.md)

```yaml
storage:
  defaultProvider: postgres
  secret: "…" # min 32 chars
```

**`StorageService`** resolves `provider` (or default), exposes `listProviders` (optional `status: true` for health probes), and delegates upload/download/presign to the provider. **`MediaService`** uses storage for orchestration and owns repository-backed flows.

**Persistence** — accounting table shape is in `persistors/media.drizzle.ts`. The Postgres backend uses **`storage_objects`** (see `../providers/postgres/persistors/storage-objects.drizzle.ts`). Backend-specific rules are in each provider README.

**Tests:** [`../tests/storage.service.unit.test.ts`](../tests/storage.service.unit.test.ts) · provider tests under `../providers/*/tests/`.

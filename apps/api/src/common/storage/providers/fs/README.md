# Filesystem provider

Slug **`filesystem`**. Stores one file per **`storageKey`** under `media.filesystem.root` and a **`*.meta.json`** sidecar (JSON with at least **`contentType`**; other keys are provider-internal). **`storageKey`** must be a single filename segment (no `/`, `\`, `..`). Direct read/write only — no presigned URLs.

**Config** (`FilesystemMediaProviderConfigSchema`): default **`enabled: false`**. If **`enabled: true`**, **`root`** is required; directory is created if missing. **`status()`** checks the directory is writable.

```yaml
storage:
  defaultProvider: filesystem
  secret: "01234567890123456789012345678901"

media:
  filesystem:
    enabled: true
    root: ./var/media
```

Code: `fs.media.provider.ts` · tests: [`./tests/fs.media.provider.test.ts`](./tests/fs.media.provider.test.ts)

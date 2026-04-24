# Postgres provider (large objects)

Slug defaults to **`postgres`**. Blobs are PostgreSQL large objects; metadata and the large-object OID live in **`storage_objects`** (1:1 with **`media`** on **`id`**). Insert **`media`** first, then **`putObject`** with **`storageKey`** = that id’s **uuid62**. Direct read/write only.

**Config** (`PostgresStorageProviderConfigSchema`): default **`enabled: false`**. When enabled, optional **`slug`** / **`label`** override defaults.

```yaml
storage:
  defaultProvider: postgres
  secret: "01234567890123456789012345678901"

media:
  postgres:
    enabled: true
```

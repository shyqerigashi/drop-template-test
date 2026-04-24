import { sql } from "drizzle-orm";
import { index, jsonb, pgTable, text, timestamp, uniqueIndex, integer } from "drizzle-orm/pg-core";

import { uuid62 } from "~/common/database/utils/base62";

export const mediaTable = pgTable(
  "media",
  {
    id: uuid62("id").primaryKey().default(sql.raw("uuidv7()")),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),

    /** Storage backend slug (e.g. `filesystem`, `s3`, `postgres`). */
    provider: text("provider").notNull(),
    /** Provider-native object key (e.g. S3 object key, path segment). */
    providerKey: text("provider_key").notNull(),
    resourceKey: text("resource_key").notNull(),
    resourceRole: text("resource_role"),
    resourceType: text("resource_type"),
    resourceId: text("resource_id"),

    actorType: text("actor_type"),
    actorId: text("actor_id"),

    originalFileName: text("original_file_name"),
    sizeBytes: integer("size_bytes"),
    mimeType: text("mime_type"),
    fileHash: text("file_hash"),
    metadata: jsonb("metadata")
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),

    providerEtag: text("provider_etag"),

    uploadedAt: timestamp("uploaded_at"),
    validatedAt: timestamp("validated_at"),
    deletedAt: timestamp("deleted_at"),
  },
  (t) => [
    uniqueIndex("media_provider_provider_key_active_unique")
      .on(t.provider, t.providerKey)
      .where(sql`${t.deletedAt} is null`),
    index("media_created_at_idx").on(t.createdAt),
    index("media_resource_idx").on(t.resourceType, t.resourceId),
  ]
);

export type InsertMedia = typeof mediaTable.$inferInsert;
export type SelectMedia = typeof mediaTable.$inferSelect;

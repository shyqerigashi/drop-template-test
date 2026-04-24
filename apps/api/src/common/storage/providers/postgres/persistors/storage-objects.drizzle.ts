import { bigint, pgTable, text, timestamp } from "drizzle-orm/pg-core";

import { uuid62 } from "~/common/database/utils/base62";

/**
 * Postgres large-object backing for the **`postgres`** {@link StorageProvider}. One row per **`storageKey`**
 * (same id as the owning **`media`** row when used from {@link MediaService}). The **`media`** schema does not
 * reference this table.
 */
export const storageObjectsTable = pgTable("storage_objects", {
  id: uuid62("id").primaryKey(),
  loid: bigint("loid", { mode: "number" }).notNull().unique(),
  mimeType: text("mime_type").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export type InsertStorageObject = typeof storageObjectsTable.$inferInsert;
export type SelectStorageObject = typeof storageObjectsTable.$inferSelect;

import { sql } from "drizzle-orm";
import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core";

import { uuid62 } from "~/common/database/utils/base62";
import { mediaTable } from "~/common/storage/media/persistors/media.drizzle";

export const rocketModelsTable = pgTable(
  "rocket_models",
  {
    id: uuid62("id").primaryKey().default(sql.raw("uuidv7()")),
    name: text("name").notNull(),
    company: text("company").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [index("rocket_models_name_company_idx").on(t.name, t.company)]
);

export const rocketsTable = pgTable(
  "rockets",
  {
    id: uuid62("id").primaryKey().default(sql.raw("uuidv7()")),
    name: text("name").notNull(),
    modelId: uuid62("model_id")
      .notNull()
      .references(() => rocketModelsTable.id),
    actorType: text("actor_type"),
    actorId: uuid62("actor_id"),
    imageMediaId: uuid62("image_media_id").references(() => mediaTable.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [
    index("rockets_model_id_idx").on(t.modelId),
    index("rockets_actor_idx").on(t.actorType, t.actorId),
  ]
);

export type InsertRocket = typeof rocketsTable.$inferInsert;
export type InsertRocketModel = typeof rocketModelsTable.$inferInsert;

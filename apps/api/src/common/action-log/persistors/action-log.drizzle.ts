import { sql } from "drizzle-orm";
import { index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

import { uuid62 } from "~/common/database/utils/base62";

export const actionLogsTable = pgTable(
  "action_logs",
  {
    id: uuid62("id").primaryKey().default(sql.raw("uuidv7()")),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    source: text("source").notNull(),
    level: text("level").notNull(),
    actorType: text("actor_type"),
    actorId: text("actor_id"),
    summary: text("summary").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
  },
  (t) => [
    index("action_logs_created_at_idx").on(t.createdAt),
    index("action_logs_source_idx").on(t.source),
  ]
);

export type InsertActionLog = typeof actionLogsTable.$inferInsert;
export type SelectActionLog = typeof actionLogsTable.$inferSelect;

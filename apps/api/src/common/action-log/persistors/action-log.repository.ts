import { and, asc, count, eq, gte, ilike, lte, sql } from "drizzle-orm";

import { type Db } from "~/common/database/db";
import { resolveListOrderBy } from "~/common/database/utils/list-order-by";
import { withPagination, type PaginationInput } from "~/common/database/utils/pagination";
import { type ListSortDirection } from "~/common/database/utils/pagination.models";
import { toIso } from "~/common/utils/datetime";

import {
  ActionLogLevelSchema,
  type ActionLogDetail,
  type ActionLogLevel,
  type ActionLogListItem,
} from "../action-log.models";

import { actionLogsTable, type InsertActionLog } from "./action-log.drizzle";

function parseLevel(raw: string): ActionLogLevel {
  return ActionLogLevelSchema.parse(raw);
}

export class ActionLogRepository {
  constructor(private readonly db: Db) {}

  async insert(row: Omit<InsertActionLog, "id" | "createdAt">): Promise<void> {
    await this.db.insert(actionLogsTable).values(row as InsertActionLog);
  }

  async findById(logId: string): Promise<ActionLogDetail | null> {
    const [row] = await this.db
      .select()
      .from(actionLogsTable)
      .where(eq(actionLogsTable.id, logId))
      .limit(1);
    if (!row) {
      return null;
    }
    return {
      actorId: row.actorId ?? undefined,
      actorType: row.actorType ?? undefined,
      createdAt: toIso(row.createdAt),
      id: row.id,
      level: parseLevel(row.level),
      payload: row.payload,
      source: row.source,
      summary: row.summary,
    };
  }

  /** Distinct filter values for action-log list (see **`ActionLogListLabelsFieldSchema`**). */
  async listLabels(input: {
    field: "source";
    limit: number;
    q?: string;
  }): Promise<{ label: string; value: string }[]> {
    const qTrim = input.q?.trim();
    switch (input.field) {
      case "source": {
        const cond = qTrim ? ilike(actionLogsTable.source, `%${qTrim}%`) : sql`true`;
        const rows = await this.db
          .select({ source: actionLogsTable.source })
          .from(actionLogsTable)
          .where(cond)
          .groupBy(actionLogsTable.source)
          .orderBy(asc(actionLogsTable.source))
          .limit(input.limit);
        return rows.map((r) => ({ label: r.source, value: r.source }));
      }
      default: {
        return [];
      }
    }
  }

  async paginate(
    input: PaginationInput & {
      actorId?: string;
      actorType?: string;
      createdAfter?: string;
      createdBefore?: string;
      level?: ActionLogLevel;
      sortBy?: string;
      sortDirection?: ListSortDirection;
      source?: string;
    }
  ): Promise<{ items: ActionLogListItem[]; totalItems: number }> {
    const {
      actorId,
      actorType,
      createdAfter,
      createdBefore,
      level,
      source,
      sortBy,
      sortDirection,
      ...pagination
    } = input;

    const sourceCond = source?.trim() ? eq(actionLogsTable.source, source.trim()) : sql`true`;
    const levelCond = level ? eq(actionLogsTable.level, level) : sql`true`;
    const actorCond =
      actorId?.trim() && actorType?.trim()
        ? and(
            eq(actionLogsTable.actorId, actorId.trim()),
            eq(actionLogsTable.actorType, actorType.trim())
          )
        : sql`true`;

    let afterDate =
      createdAfter && !Number.isNaN(Date.parse(createdAfter)) ? new Date(createdAfter) : undefined;
    let beforeDate =
      createdBefore && !Number.isNaN(Date.parse(createdBefore))
        ? new Date(createdBefore)
        : undefined;
    if (afterDate && beforeDate && afterDate > beforeDate) {
      [afterDate, beforeDate] = [beforeDate, afterDate];
    }
    const afterCond = afterDate ? gte(actionLogsTable.createdAt, afterDate) : sql`true`;
    const beforeCond = beforeDate ? lte(actionLogsTable.createdAt, beforeDate) : sql`true`;

    const whereClause = and(actorCond, sourceCond, levelCond, afterCond, beforeCond);
    const orderBy = resolveListOrderBy({
      sortBy,
      sortDirection,
      columns: {
        actorType: actionLogsTable.actorType,
        createdAt: actionLogsTable.createdAt,
        level: actionLogsTable.level,
        source: actionLogsTable.source,
        summary: actionLogsTable.summary,
      },
      defaultSortKey: "createdAt",
      nonAscMeansDesc: true,
    });

    const baseSelect = {
      actorId: actionLogsTable.actorId,
      actorType: actionLogsTable.actorType,
      createdAt: actionLogsTable.createdAt,
      id: actionLogsTable.id,
      level: actionLogsTable.level,
      source: actionLogsTable.source,
      summary: actionLogsTable.summary,
    };

    const [[countRow], rows] = await Promise.all([
      this.db.select({ value: count() }).from(actionLogsTable).where(whereClause),
      withPagination(
        this.db.select(baseSelect).from(actionLogsTable).where(whereClause).$dynamic(),
        orderBy,
        pagination
      ),
    ]);

    const items: ActionLogListItem[] = rows.map((r) => ({
      actorId: r.actorId ?? undefined,
      actorType: r.actorType ?? undefined,
      createdAt: toIso(r.createdAt),
      id: r.id,
      level: parseLevel(r.level),
      source: r.source,
      summary: r.summary,
    }));

    return {
      items,
      totalItems: countRow?.value ?? 0,
    };
  }
}

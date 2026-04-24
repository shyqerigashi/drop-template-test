import { and, asc, count, eq, ilike, isNotNull, isNull, sql, type SQL } from "drizzle-orm";

import { type Db } from "~/common/database/db";
import { resolveListOrderBy } from "~/common/database/utils/list-order-by";
import { withPagination, type PaginationInput } from "~/common/database/utils/pagination";
import { type ListSortDirection } from "~/common/database/utils/pagination.models";
import { type MediaNullableColumnFilter } from "~/common/storage/media/media.models";
import { toIso } from "~/common/utils/datetime";

import { mediaTable, type InsertMedia } from "./media.drizzle";

/** Accounting row for persisted media (ISO date strings). */
export interface MediaRecord {
  actorId: string | undefined;
  actorType: string | undefined;
  createdAt: string;
  deletedAt: string | undefined;
  fileHash: string | undefined;
  id: string;
  metadata: Record<string, unknown>;
  mimeType: string | undefined;
  originalFileName: string | undefined;
  providerEtag: string | undefined;
  providerKey: string;
  provider: string;
  resourceId: string | undefined;
  resourceKey: string;
  resourceRole: string | undefined;
  resourceType: string | undefined;
  sizeBytes: number | undefined;
  updatedAt: string;
  uploadedAt: string | undefined;
  validatedAt: string | undefined;
}

function mapRow(row: typeof mediaTable.$inferSelect): MediaRecord {
  return {
    actorId: row.actorId ?? undefined,
    actorType: row.actorType ?? undefined,
    createdAt: toIso(row.createdAt),
    deletedAt: row.deletedAt ? toIso(row.deletedAt) : undefined,
    fileHash: row.fileHash ?? undefined,
    id: row.id,
    metadata: row.metadata,
    mimeType: row.mimeType ?? undefined,
    originalFileName: row.originalFileName ?? undefined,
    providerEtag: row.providerEtag ?? undefined,
    providerKey: row.providerKey,
    provider: row.provider,
    resourceId: row.resourceId ?? undefined,
    resourceKey: row.resourceKey,
    resourceRole: row.resourceRole ?? undefined,
    resourceType: row.resourceType ?? undefined,
    sizeBytes: row.sizeBytes ?? undefined,
    updatedAt: toIso(row.updatedAt),
    uploadedAt: row.uploadedAt ? toIso(row.uploadedAt) : undefined,
    validatedAt: row.validatedAt ? toIso(row.validatedAt) : undefined,
  };
}

export class MediaRepository {
  constructor(private readonly db: Db) {}

  async insert(row: Omit<InsertMedia, "createdAt" | "updatedAt">): Promise<void> {
    await this.db.insert(mediaTable).values(row as InsertMedia);
  }

  async findById(id: string): Promise<MediaRecord | null> {
    const [row] = await this.db.select().from(mediaTable).where(eq(mediaTable.id, id)).limit(1);
    if (!row) {
      return null;
    }
    return mapRow(row);
  }

  async paginate(
    input: PaginationInput & {
      actorId?: string;
      actorType?: string;
      deleted?: MediaNullableColumnFilter;
      mimeType?: string;
      provider?: string;
      resourceRole?: string;
      resourceId?: string;
      resourceType?: string;
      sortBy?: string;
      sortDirection?: ListSortDirection;
      uploaded?: MediaNullableColumnFilter;
      validated?: MediaNullableColumnFilter;
    }
  ): Promise<{ items: MediaRecord[]; totalItems: number }> {
    const {
      actorId,
      actorType,
      deleted,
      mimeType,
      provider,
      resourceRole,
      resourceId,
      resourceType,
      sortBy,
      sortDirection,
      uploaded,
      validated,
      ...pagination
    } = input;

    const parts: SQL[] = [];

    if (deleted === "is_not_null") {
      parts.push(isNotNull(mediaTable.deletedAt));
    } else {
      parts.push(isNull(mediaTable.deletedAt));
    }

    if (uploaded === "is_null") {
      parts.push(isNull(mediaTable.uploadedAt));
    } else if (uploaded === "is_not_null") {
      parts.push(isNotNull(mediaTable.uploadedAt));
    }

    if (validated === "is_null") {
      parts.push(isNull(mediaTable.validatedAt));
    } else if (validated === "is_not_null") {
      parts.push(isNotNull(mediaTable.validatedAt));
    }

    if (mimeType?.trim()) {
      parts.push(eq(mediaTable.mimeType, mimeType.trim()));
    }
    if (provider?.trim()) {
      parts.push(eq(mediaTable.provider, provider.trim()));
    }
    if (resourceType?.trim()) {
      parts.push(eq(mediaTable.resourceType, resourceType.trim()));
    }
    if (resourceRole?.trim()) {
      parts.push(eq(mediaTable.resourceRole, resourceRole.trim()));
    }
    if (resourceId?.trim()) {
      parts.push(eq(mediaTable.resourceId, resourceId.trim()));
    }
    if (actorType?.trim() && actorId?.trim()) {
      parts.push(eq(mediaTable.actorType, actorType.trim()));
      parts.push(eq(mediaTable.actorId, actorId.trim()));
    } else if (actorId?.trim()) {
      parts.push(eq(mediaTable.actorId, actorId.trim()));
    }

    const whereClause = parts.length > 0 ? and(...parts) : sql`true`;

    const orderBy = resolveListOrderBy({
      sortBy,
      sortDirection,
      columns: {
        actorId: mediaTable.actorId,
        createdAt: mediaTable.createdAt,
        deletedAt: mediaTable.deletedAt,
        id: mediaTable.id,
        mimeType: mediaTable.mimeType,
        originalFileName: mediaTable.originalFileName,
        provider: mediaTable.provider,
        resourceKey: mediaTable.resourceKey,
        resourceRole: mediaTable.resourceRole,
        resourceType: mediaTable.resourceType,
        sizeBytes: mediaTable.sizeBytes,
        updatedAt: mediaTable.updatedAt,
        uploadedAt: mediaTable.uploadedAt,
        validatedAt: mediaTable.validatedAt,
      },
      defaultSortKey: "createdAt",
      nonAscMeansDesc: true,
    });

    const baseSelect = {
      actorId: mediaTable.actorId,
      actorType: mediaTable.actorType,
      createdAt: mediaTable.createdAt,
      deletedAt: mediaTable.deletedAt,
      fileHash: mediaTable.fileHash,
      id: mediaTable.id,
      metadata: mediaTable.metadata,
      mimeType: mediaTable.mimeType,
      originalFileName: mediaTable.originalFileName,
      providerEtag: mediaTable.providerEtag,
      providerKey: mediaTable.providerKey,
      provider: mediaTable.provider,
      resourceId: mediaTable.resourceId,
      resourceKey: mediaTable.resourceKey,
      resourceRole: mediaTable.resourceRole,
      resourceType: mediaTable.resourceType,
      sizeBytes: mediaTable.sizeBytes,
      updatedAt: mediaTable.updatedAt,
      uploadedAt: mediaTable.uploadedAt,
      validatedAt: mediaTable.validatedAt,
    };

    const [[countRow], rows] = await Promise.all([
      this.db.select({ value: count() }).from(mediaTable).where(whereClause),
      withPagination(
        this.db.select(baseSelect).from(mediaTable).where(whereClause).$dynamic(),
        orderBy,
        pagination
      ),
    ]);

    return {
      items: rows.map((r) => mapRow(r)),
      totalItems: countRow?.value ?? 0,
    };
  }

  async softDelete(id: string, deletedAt = new Date()): Promise<boolean> {
    const [updated] = await this.db
      .update(mediaTable)
      .set({ deletedAt })
      .where(and(eq(mediaTable.id, id), isNull(mediaTable.deletedAt)))
      .returning({ id: mediaTable.id });
    return Boolean(updated);
  }

  async updateMedia(
    id: string,
    fields: {
      fileHash?: string;
      metadata?: Record<string, unknown>;
      mimeType?: string;
      providerEtag?: string;
      providerKey?: string;
      resourceId?: string | null;
      resourceKey?: string;
      resourceRole?: string | null;
      resourceType?: string | null;
      sizeBytes?: number;
      uploadedAt?: Date;
      validatedAt?: Date;
    }
  ): Promise<boolean> {
    const patch: {
      fileHash?: string;
      metadata?: Record<string, unknown>;
      mimeType?: string;
      providerEtag?: string;
      providerKey?: string;
      resourceId?: string | null;
      resourceKey?: string;
      resourceRole?: string | null;
      resourceType?: string | null;
      sizeBytes?: number;
      uploadedAt?: Date;
      validatedAt?: Date;
    } = {};

    if (fields.fileHash !== undefined) {
      patch.fileHash = fields.fileHash;
    }
    if (fields.metadata !== undefined) {
      patch.metadata = fields.metadata;
    }
    if (fields.mimeType !== undefined) {
      patch.mimeType = fields.mimeType;
    }
    if (fields.providerEtag !== undefined) {
      patch.providerEtag = fields.providerEtag;
    }
    if (fields.providerKey !== undefined) {
      patch.providerKey = fields.providerKey;
    }
    if (fields.resourceId !== undefined) {
      patch.resourceId = fields.resourceId?.trim() || null;
    }
    if (fields.resourceKey !== undefined) {
      patch.resourceKey = fields.resourceKey;
    }
    if (fields.resourceRole !== undefined) {
      patch.resourceRole = fields.resourceRole?.trim() || null;
    }
    if (fields.resourceType !== undefined) {
      patch.resourceType = fields.resourceType?.trim() || null;
    }
    if (fields.sizeBytes !== undefined) {
      patch.sizeBytes = fields.sizeBytes;
    }
    if (fields.uploadedAt !== undefined) {
      patch.uploadedAt = fields.uploadedAt;
      patch.validatedAt = fields.validatedAt ?? fields.uploadedAt;
    } else if (fields.validatedAt !== undefined) {
      patch.validatedAt = fields.validatedAt;
    }

    const [updated] = await this.db
      .update(mediaTable)
      .set(patch)
      .where(eq(mediaTable.id, id))
      .returning({ id: mediaTable.id });
    return Boolean(updated);
  }

  /** Hard delete accounting row (cascades to Postgres storage row when present). */
  async deleteById(id: string): Promise<boolean> {
    const rows = await this.db
      .delete(mediaTable)
      .where(eq(mediaTable.id, id))
      .returning({ id: mediaTable.id });
    return rows.length > 0;
  }

  /** Distinct MIME / resource type values from **`media`**. */
  async listLabels(input: {
    field: "mimeType" | "resourceRole" | "resourceType";
    limit: number;
    q?: string;
  }): Promise<{ items: { label: string; value: string }[] }> {
    const { field, limit, q } = input;
    const qTrim = q?.trim();

    switch (field) {
      case "mimeType": {
        const base = and(
          isNotNull(mediaTable.mimeType),
          qTrim ? ilike(mediaTable.mimeType, `%${qTrim}%`) : sql`true`
        );
        const rows = await this.db
          .select({ mimeType: mediaTable.mimeType })
          .from(mediaTable)
          .where(base)
          .groupBy(mediaTable.mimeType)
          .orderBy(asc(mediaTable.mimeType))
          .limit(limit);
        const items = rows
          .filter((r): r is { mimeType: string } => r.mimeType != null)
          .map((r) => ({ label: r.mimeType, value: r.mimeType }));
        return { items };
      }
      case "resourceType": {
        const base = and(
          isNotNull(mediaTable.resourceType),
          qTrim ? ilike(mediaTable.resourceType, `%${qTrim}%`) : sql`true`
        );
        const rows = await this.db
          .select({ resourceType: mediaTable.resourceType })
          .from(mediaTable)
          .where(base)
          .groupBy(mediaTable.resourceType)
          .orderBy(asc(mediaTable.resourceType))
          .limit(limit);
        const items = rows
          .filter((r): r is { resourceType: string } => r.resourceType != null)
          .map((r) => ({ label: r.resourceType, value: r.resourceType }));
        return { items };
      }
      case "resourceRole": {
        const base = and(
          isNotNull(mediaTable.resourceRole),
          qTrim ? ilike(mediaTable.resourceRole, `%${qTrim}%`) : sql`true`
        );
        const rows = await this.db
          .select({ resourceRole: mediaTable.resourceRole })
          .from(mediaTable)
          .where(base)
          .groupBy(mediaTable.resourceRole)
          .orderBy(asc(mediaTable.resourceRole))
          .limit(limit);
        const items = rows
          .filter((r): r is { resourceRole: string } => r.resourceRole != null)
          .map((r) => ({ label: r.resourceRole, value: r.resourceRole }));
        return { items };
      }
      default: {
        return { items: [] };
      }
    }
  }
}

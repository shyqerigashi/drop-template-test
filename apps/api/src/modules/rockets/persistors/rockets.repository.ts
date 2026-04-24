import { and, asc, count, eq, ilike, inArray, ne, or, sql, type SQL } from "drizzle-orm";

import { type Db } from "~/common/database/db";
import { resolveListOrderBy } from "~/common/database/utils/list-order-by";
import { withPagination, type PaginationInput } from "~/common/database/utils/pagination";
import { type ListSortDirection } from "~/common/database/utils/pagination.models";
import { type MediaFieldValue } from "~/common/storage/media/media.models";
import { mediaTable } from "~/common/storage/media/persistors/media.drizzle";
import { toIso } from "~/common/utils/datetime";
import { toBase62 } from "~/common/utils/uuid";
import { staffTable } from "~/modules/staff/persistors/staff.drizzle";

import { type GetRocket, type Rocket, type RocketImage, type RocketModel } from "../rockets.models";

import { rocketModelsTable, rocketsTable } from "./rockets.drizzle";

function mapImage(row: {
  imageMediaId: string | null;
  imageMimeType: string | null;
}): RocketImage | null {
  if (!row.imageMediaId) {
    return null;
  }
  const mime = row.imageMimeType ?? undefined;
  return {
    mediaId: normalizeId(row.imageMediaId),
    mimeType: mime,
    fetch: {
      mediaId: normalizeId(row.imageMediaId),
      procedure: "media.getMediaDownloadUrl",
    },
  };
}

function mapRocket(row: {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  modelId: string;
  modelName: string;
  modelCompany: string;
  modelCreatedAt: Date;
  modelUpdatedAt: Date;
  actorType: string | null;
  actorId: string | null;
  imageMediaId: string | null;
  imageMimeType: string | null;
  director?: { name: string; email: string };
}): Rocket {
  return {
    id: row.id,
    name: row.name,
    model: {
      id: normalizeId(row.modelId),
      name: row.modelName,
      company: row.modelCompany,
      createdAt: toIso(row.modelCreatedAt),
      updatedAt: toIso(row.modelUpdatedAt),
    },
    actorType: row.actorType ?? undefined,
    actorId: row.actorId ?? undefined,
    director:
      row.actorType === "staff" && row.actorId && row.director
        ? { staffId: row.actorId, name: row.director.name, email: row.director.email }
        : null,
    image: mapImage(row),
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

function normalizeId(id: string): string {
  return id.includes("-") ? toBase62(id) : id;
}

function mapRocketModel(row: typeof rocketModelsTable.$inferSelect): RocketModel {
  return {
    id: row.id,
    name: row.name,
    company: row.company,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

export class RocketsRepository {
  constructor(private readonly db: Db) {}

  private async attachDirector(
    rows: {
      id: string;
      name: string;
      createdAt: Date;
      updatedAt: Date;
      modelId: string;
      modelName: string;
      modelCompany: string;
      modelCreatedAt: Date;
      modelUpdatedAt: Date;
      actorType: string | null;
      actorId: string | null;
      imageMediaId: string | null;
      imageMimeType: string | null;
    }[]
  ): Promise<Rocket[]> {
    const actorIds = rows
      .filter((r) => r.actorType === "staff" && r.actorId)
      .map((r) => r.actorId as string);
    const staffRows = actorIds.length
      ? await this.db
          .select({ id: staffTable.id, name: staffTable.name, email: staffTable.email })
          .from(staffTable)
          .where(inArray(staffTable.id, actorIds))
      : [];
    const staffById = new Map(staffRows.map((row) => [row.id, row]));
    return rows.map((row) =>
      mapRocket({
        ...row,
        director: row.actorType === "staff" && row.actorId ? staffById.get(row.actorId) : undefined,
      })
    );
  }

  async paginateRockets(
    input: PaginationInput & {
      name?: string;
      modelId?: string;
      model?: string;
      company?: string;
      sortBy?: string;
      sortDirection?: ListSortDirection;
    }
  ): Promise<{ items: Rocket[]; totalItems: number }> {
    const { name, modelId, model, company, sortBy, sortDirection, ...pagination } = input;
    const whereParts: SQL[] = [];
    if (name?.trim()) {
      whereParts.push(ilike(rocketsTable.name, `%${name.trim()}%`));
    }
    if (modelId?.trim()) {
      whereParts.push(eq(rocketsTable.modelId, modelId.trim()));
    }
    if (model?.trim()) {
      whereParts.push(ilike(rocketModelsTable.name, `%${model.trim()}%`));
    }
    if (company?.trim()) {
      whereParts.push(ilike(rocketModelsTable.company, `%${company.trim()}%`));
    }
    const whereClause = whereParts.length > 0 ? and(...whereParts) : sql`true`;

    const base = this.db
      .select({
        id: rocketsTable.id,
        name: rocketsTable.name,
        createdAt: rocketsTable.createdAt,
        updatedAt: rocketsTable.updatedAt,
        modelId: sql<string>`${rocketModelsTable.id}`.as("model_id"),
        modelName: sql<string>`${rocketModelsTable.name}`.as("model_name"),
        modelCompany: sql<string>`${rocketModelsTable.company}`.as("model_company"),
        modelCreatedAt: sql<Date>`${rocketModelsTable.createdAt}`.as("model_created_at"),
        modelUpdatedAt: sql<Date>`${rocketModelsTable.updatedAt}`.as("model_updated_at"),
        actorType: rocketsTable.actorType,
        actorId: rocketsTable.actorId,
        imageMediaId: sql<string | null>`${mediaTable.id}`.as("image_media_id"),
        imageMimeType: sql<string | null>`${mediaTable.mimeType}`.as("image_mime_type"),
      })
      .from(rocketsTable)
      .innerJoin(rocketModelsTable, eq(rocketModelsTable.id, rocketsTable.modelId))
      .leftJoin(mediaTable, eq(mediaTable.id, rocketsTable.imageMediaId))
      .where(whereClause)
      .as("rockets_filtered");

    const orderBy = resolveListOrderBy({
      sortBy,
      sortDirection,
      columns: {
        name: base.name,
        createdAt: base.createdAt,
        updatedAt: base.updatedAt,
      },
      defaultSortKey: "createdAt",
      nonAscMeansDesc: true,
    });

    const [[countRow], rows] = await Promise.all([
      this.db.select({ value: count() }).from(base),
      withPagination(this.db.select().from(base).$dynamic(), orderBy, pagination),
    ]);

    return {
      items: await this.attachDirector(rows),
      totalItems: countRow?.value ?? 0,
    };
  }

  async findRocketById(rocketId: string): Promise<Rocket | null> {
    const [row] = await this.db
      .select({
        id: rocketsTable.id,
        name: rocketsTable.name,
        createdAt: rocketsTable.createdAt,
        updatedAt: rocketsTable.updatedAt,
        modelId: sql<string>`${rocketModelsTable.id}`.as("model_id"),
        modelName: sql<string>`${rocketModelsTable.name}`.as("model_name"),
        modelCompany: sql<string>`${rocketModelsTable.company}`.as("model_company"),
        modelCreatedAt: sql<Date>`${rocketModelsTable.createdAt}`.as("model_created_at"),
        modelUpdatedAt: sql<Date>`${rocketModelsTable.updatedAt}`.as("model_updated_at"),
        actorType: rocketsTable.actorType,
        actorId: rocketsTable.actorId,
        imageMediaId: sql<string | null>`${mediaTable.id}`.as("image_media_id"),
        imageMimeType: sql<string | null>`${mediaTable.mimeType}`.as("image_mime_type"),
      })
      .from(rocketsTable)
      .innerJoin(rocketModelsTable, eq(rocketModelsTable.id, rocketsTable.modelId))
      .leftJoin(mediaTable, eq(mediaTable.id, rocketsTable.imageMediaId))
      .where(eq(rocketsTable.id, rocketId))
      .limit(1);
    if (!row) {
      return null;
    }
    const [mapped] = await this.attachDirector([row]);
    return mapped ?? null;
  }

  async findRocketGallery(rocketId: string, imageMediaId?: string): Promise<GetRocket["gallery"]> {
    const rows = await this.db
      .select()
      .from(mediaTable)
      .where(
        and(
          eq(mediaTable.resourceType, "rocket"),
          eq(mediaTable.resourceId, rocketId),
          eq(mediaTable.resourceRole, "gallery"),
          imageMediaId ? ne(mediaTable.id, imageMediaId) : undefined
        )
      )
      .orderBy(asc(mediaTable.createdAt));

    return rows.map(
      (row): MediaFieldValue => ({
        mediaId: normalizeId(row.id),
        mimeType: row.mimeType ?? undefined,
        fetch: {
          mediaId: normalizeId(row.id),
          procedure: "media.getMediaDownloadUrl",
        },
      })
    );
  }

  async insertRocket(row: {
    id: string;
    name: string;
    modelId: string;
    actorType?: string;
    actorId?: string;
    imageMediaId?: string;
  }): Promise<void> {
    await this.db.insert(rocketsTable).values({
      id: row.id,
      name: row.name,
      modelId: row.modelId,
      actorType: row.actorType,
      actorId: row.actorId,
      imageMediaId: row.imageMediaId,
    });
  }

  async updateRocket(
    rocketId: string,
    row: {
      name?: string;
      modelId?: string;
      actorType?: string;
      actorId?: string;
      imageMediaId?: string | null;
    }
  ): Promise<boolean> {
    const [updated] = await this.db
      .update(rocketsTable)
      .set(row)
      .where(eq(rocketsTable.id, rocketId))
      .returning({ id: rocketsTable.id });
    return Boolean(updated);
  }

  async deleteRocket(rocketId: string): Promise<boolean> {
    const rows = await this.db
      .delete(rocketsTable)
      .where(eq(rocketsTable.id, rocketId))
      .returning({ id: rocketsTable.id });
    return rows.length > 0;
  }

  async findRocketModelById(modelId: string): Promise<RocketModel | null> {
    const [row] = await this.db
      .select()
      .from(rocketModelsTable)
      .where(eq(rocketModelsTable.id, modelId))
      .limit(1);
    return row ? mapRocketModel(row) : null;
  }

  async paginateRocketModels(
    input: PaginationInput & { name?: string; company?: string }
  ): Promise<{ items: RocketModel[]; totalItems: number }> {
    const { name, company, ...pagination } = input;
    const whereClause = and(
      name?.trim() ? ilike(rocketModelsTable.name, `%${name.trim()}%`) : undefined,
      company?.trim() ? ilike(rocketModelsTable.company, `%${company.trim()}%`) : undefined
    );
    const [[countRow], rows] = await Promise.all([
      this.db
        .select({ value: count() })
        .from(rocketModelsTable)
        .where(whereClause ?? sql`true`),
      withPagination(
        this.db
          .select()
          .from(rocketModelsTable)
          .where(whereClause ?? sql`true`)
          .$dynamic(),
        asc(rocketModelsTable.name),
        pagination
      ),
    ]);
    return {
      items: rows.map((row) => mapRocketModel(row)),
      totalItems: countRow?.value ?? 0,
    };
  }

  async insertRocketModel(row: { id: string; name: string; company: string }): Promise<void> {
    await this.db.insert(rocketModelsTable).values(row);
  }

  async updateRocketModel(
    modelId: string,
    row: { name?: string; company?: string }
  ): Promise<boolean> {
    const [updated] = await this.db
      .update(rocketModelsTable)
      .set(row)
      .where(eq(rocketModelsTable.id, modelId))
      .returning({ id: rocketModelsTable.id });
    return Boolean(updated);
  }

  async deleteRocketModel(modelId: string): Promise<boolean> {
    const [rocketUsingModel] = await this.db
      .select({ id: rocketsTable.id })
      .from(rocketsTable)
      .where(eq(rocketsTable.modelId, modelId))
      .limit(1);
    if (rocketUsingModel) {
      return false;
    }
    const rows = await this.db
      .delete(rocketModelsTable)
      .where(eq(rocketModelsTable.id, modelId))
      .returning({ id: rocketModelsTable.id });
    return rows.length > 0;
  }

  async listRocketLabels(input: {
    field: "model" | "modelOption" | "company";
    q?: string;
    limit: number;
  }): Promise<{ items: { label: string; value: string }[] }> {
    if (input.field === "modelOption") {
      const rows = await this.db
        .select({
          id: rocketModelsTable.id,
          name: rocketModelsTable.name,
          company: rocketModelsTable.company,
        })
        .from(rocketModelsTable)
        .where(
          input.q?.trim()
            ? or(
                ilike(rocketModelsTable.name, `%${input.q.trim()}%`),
                ilike(rocketModelsTable.company, `%${input.q.trim()}%`)
              )
            : sql`true`
        )
        .orderBy(asc(rocketModelsTable.name), asc(rocketModelsTable.company))
        .limit(input.limit);
      return {
        items: rows.map((row) => ({
          label: `${row.name} - ${row.company}`,
          value: row.id,
        })),
      };
    }
    if (input.field === "model") {
      const rows = await this.db
        .select({ value: rocketModelsTable.name })
        .from(rocketModelsTable)
        .where(input.q?.trim() ? ilike(rocketModelsTable.name, `%${input.q.trim()}%`) : sql`true`)
        .groupBy(rocketModelsTable.name)
        .orderBy(asc(rocketModelsTable.name))
        .limit(input.limit);
      return { items: rows.map((row) => ({ label: row.value, value: row.value })) };
    }
    const rows = await this.db
      .select({ value: rocketModelsTable.company })
      .from(rocketModelsTable)
      .where(input.q?.trim() ? ilike(rocketModelsTable.company, `%${input.q.trim()}%`) : sql`true`)
      .groupBy(rocketModelsTable.company)
      .orderBy(asc(rocketModelsTable.company))
      .limit(input.limit);
    return { items: rows.map((row) => ({ label: row.value, value: row.value })) };
  }

  async mediaExists(mediaId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ id: mediaTable.id })
      .from(mediaTable)
      .where(eq(mediaTable.id, mediaId))
      .limit(1);
    return Boolean(row);
  }

  async staffExists(staffId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ id: staffTable.id })
      .from(staffTable)
      .where(eq(staffTable.id, staffId))
      .limit(1);
    return Boolean(row);
  }

  async rocketModelExists(modelId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ id: rocketModelsTable.id })
      .from(rocketModelsTable)
      .where(eq(rocketModelsTable.id, modelId))
      .limit(1);
    return Boolean(row);
  }

  async mediaByIds(ids: string[]): Promise<{ id: string; resourceId: string | null }[]> {
    if (ids.length === 0) {
      return [];
    }
    return this.db
      .select({ id: mediaTable.id, resourceId: mediaTable.resourceId })
      .from(mediaTable)
      .where(inArray(mediaTable.id, ids));
  }
}

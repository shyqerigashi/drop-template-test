import { and, arrayOverlaps, asc, count, eq, exists, ilike, inArray, sql } from "drizzle-orm";

import { type Db } from "~/common/database/db";
import { resolveListOrderBy } from "~/common/database/utils/list-order-by";
import {
  createPaginatedResponse,
  withPagination,
  type PaginationInput,
} from "~/common/database/utils/pagination";
import { type ListSortDirection } from "~/common/database/utils/pagination.models";
import { populateSet } from "~/common/database/utils/populate-set";
import { toIso } from "~/common/utils/datetime";

import { type Staff, type StaffListPopulateItem } from "../staff.models";

import { staffAccountsTable, staffTable } from "./staff.drizzle";

function mapToStaff(
  row: {
    staffId: string;
    createdAt: Date | string;
    email: string;
    emailVerified: boolean;
    name: string;
    roles: string[] | null;
    updatedAt: Date | string;
    _providerIds: unknown;
  },
  populate: Set<StaffListPopulateItem>
): Staff {
  const ids = Array.isArray(row._providerIds) ? row._providerIds : [];
  const connectedAccounts = populate.has("connectedAccounts")
    ? ids.map((providerId) => ({ providerId }))
    : [];

  return {
    staffId: row.staffId,
    connectedAccounts,
    createdAt: toIso(row.createdAt),
    email: row.email,
    emailVerified: row.emailVerified,
    name: row.name,
    roles: row.roles ?? [],
    updatedAt: toIso(row.updatedAt),
  };
}

export class StaffRepository {
  constructor(private readonly db: Db) {}

  async findById(staffId: string, populate: StaffListPopulateItem[] = []): Promise<Staff | null> {
    const p = new Set(populate);
    const [row] = await this.db
      .select({
        staffId: staffTable.id,
        createdAt: staffTable.createdAt,
        email: staffTable.email,
        emailVerified: staffTable.emailVerified,
        name: staffTable.name,
        roles: staffTable.roles,
        updatedAt: staffTable.updatedAt,
        _providerIds: p.has("connectedAccounts")
          ? sql<string[]>`
              coalesce(
                (
                  select array_agg(distinct ${staffAccountsTable.providerId})
                  from ${staffAccountsTable}
                  where ${eq(staffAccountsTable.userId, staffTable.id)}
                ),
                ${sql.raw("ARRAY[]::text[]")}
              )
            `.as("_providerIds")
          : sql<string[]>`${sql.raw("ARRAY[]::text[]")}`.as("_providerIds"),
      })
      .from(staffTable)
      .where(eq(staffTable.id, staffId))
      .limit(1);

    return row ? mapToStaff(row, p) : null;
  }

  async findIdAndRolesByEmail(email: string): Promise<{ id: string; roles: string[] } | null> {
    const [row] = await this.db
      .select({ id: staffTable.id, roles: staffTable.roles })
      .from(staffTable)
      .where(eq(staffTable.email, email))
      .limit(1);
    return row ?? null;
  }

  async insertStaff(data: {
    id: string;
    name: string;
    email: string;
    roles: string[];
  }): Promise<Staff> {
    await this.db.insert(staffTable).values({
      email: data.email,
      id: data.id,
      name: data.name,
      roles: data.roles,
    });
    const row = await this.findById(data.id, []);
    if (!row) {
      throw new Error("insertStaff: row missing after insert");
    }
    return row;
  }

  async deleteStaffById(staffId: string): Promise<boolean> {
    const removed = await this.db
      .delete(staffTable)
      .where(eq(staffTable.id, staffId))
      .returning({ id: staffTable.id });
    return removed.length > 0;
  }

  async paginateStaff(
    input: PaginationInput & {
      accountProviderIdsAnyOf?: string[];
      emailFilter?: string;
      populate?: StaffListPopulateItem[] | null;
      rolesAnyOf?: string[];
      sortBy?: string;
      sortDirection?: ListSortDirection;
    }
  ) {
    const populate = populateSet<StaffListPopulateItem>(input.populate ?? []);
    const {
      accountProviderIdsAnyOf,
      emailFilter,
      rolesAnyOf,
      sortBy,
      sortDirection,
      ...pagination
    } = input;

    const listWhere = and(
      emailFilter && emailFilter.trim() !== ""
        ? ilike(staffTable.email, `%${emailFilter.trim()}%`)
        : undefined,
      rolesAnyOf?.length ? arrayOverlaps(staffTable.roles, rolesAnyOf) : undefined,
      accountProviderIdsAnyOf?.length
        ? exists(
            this.db
              .select({ one: sql`1` })
              .from(staffAccountsTable)
              .where(
                and(
                  eq(staffAccountsTable.userId, staffTable.id),
                  inArray(staffAccountsTable.providerId, accountProviderIdsAnyOf)
                )
              )
          )
        : undefined
    );

    const staffFiltered = this.db
      .select({
        staffId: staffTable.id,
        createdAt: staffTable.createdAt,
        email: staffTable.email,
        emailVerified: staffTable.emailVerified,
        name: staffTable.name,
        roles: staffTable.roles,
        updatedAt: staffTable.updatedAt,
        _providerIds: populate.has("connectedAccounts")
          ? sql<string[]>`
              coalesce(
                (
                  select array_agg(distinct ${staffAccountsTable.providerId})
                  from ${staffAccountsTable}
                  where ${eq(staffAccountsTable.userId, staffTable.id)}
                ),
                ${sql.raw("ARRAY[]::text[]")}
              )
            `.as("_providerIds")
          : sql<string[]>`${sql.raw("ARRAY[]::text[]")}`.as("_providerIds"),
      })
      .from(staffTable)
      .where(listWhere ?? sql`true`)
      .as("staff_filtered");

    const filtered = this.db
      .select()
      .from(staffFiltered)
      .where(sql`1=1`)
      .as("filtered");

    const orderBy = resolveListOrderBy({
      sortBy,
      sortDirection,
      columns: {
        staffId: filtered.staffId,
        createdAt: filtered.createdAt,
        email: filtered.email,
        name: filtered.name,
        updatedAt: filtered.updatedAt,
      },
      defaultSortKey: "email",
    });

    const [[countResult], rows] = await Promise.all([
      this.db.select({ value: count() }).from(filtered),
      withPagination(this.db.select().from(filtered).$dynamic(), orderBy, pagination),
    ]);

    const totalCount = countResult?.value ?? 0;
    const items = rows.map((row) => mapToStaff(row, populate));

    return createPaginatedResponse(items, totalCount, pagination);
  }

  async updateStaff(
    staffId: string,
    data: { roles?: string[] },
    populate: StaffListPopulateItem[] = []
  ): Promise<Staff | null> {
    const patch: { roles?: string[] } = {};
    if (data.roles !== undefined) {
      patch.roles = data.roles;
    }
    const [updated] = await this.db
      .update(staffTable)
      .set(patch)
      .where(eq(staffTable.id, staffId))
      .returning({ id: staffTable.id });

    if (!updated) {
      return null;
    }
    return this.findById(staffId, populate);
  }

  /**
   * Staff rows for filter autocomplete (`list` = search column, `labels` / `values` = option shape).
   */
  async listFilterLabels(input: {
    labels: "email" | "name";
    limit?: number;
    list: "email" | "id";
    q?: string;
    values: "email" | "id";
  }): Promise<{ label: string; value: string }[]> {
    const qTrim = input.q?.trim();
    const searchCond =
      qTrim && qTrim.length > 0
        ? input.list === "id"
          ? ilike(staffTable.id, `%${qTrim}%`)
          : ilike(staffTable.email, `%${qTrim}%`)
        : sql`true`;

    const rows = await this.db
      .select({
        email: staffTable.email,
        id: staffTable.id,
        name: staffTable.name,
      })
      .from(staffTable)
      .where(searchCond)
      .orderBy(asc(staffTable.name))
      .limit(input.limit || 20);

    return rows.map((r) => ({
      label: input.labels === "name" ? r.name : r.email,
      value: input.values === "id" ? r.id : r.email,
    }));
  }
}

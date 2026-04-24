import { type SQL } from "drizzle-orm";
import { type PgColumn, type PgSelect } from "drizzle-orm/pg-core";

import {
  PAGINATION_DEFAULTS,
  type PaginatedResponse,
  type PaginationInput,
  type PaginationMeta,
} from "./pagination.models";

export * from "./pagination.models";

/**
 * Options for withPagination helper
 */
export interface PaginationOptions {
  limit: number;
  offset: number;
}

/**
 * Calculate pagination options from input
 */
export function getPaginationOptions(input: PaginationInput): PaginationOptions {
  const page = input.page ?? PAGINATION_DEFAULTS.page;
  const limit = input.limit ?? PAGINATION_DEFAULTS.limit;

  return {
    limit,
    offset: (page - 1) * limit,
  };
}

/**
 * Calculate pagination metadata from count and input
 */
export function getPaginationMeta(totalCount: number, input: PaginationInput): PaginationMeta {
  const limit = input.limit ?? PAGINATION_DEFAULTS.limit;

  return {
    cursor: input.cursor,
    limit,
    nextCursor: undefined,
    page: input.page,
    totalItems: totalCount,
  };
}

/**
 * Create a paginated response from data and count
 */
export function createPaginatedResponse<T>(
  items: T[],
  totalItems: number,
  input: PaginationInput,
  nextCursor?: string
): PaginatedResponse<T> {
  const limit = input.limit ?? PAGINATION_DEFAULTS.limit;
  return {
    cursor: input.cursor,
    items,
    limit,
    nextCursor,
    page: input.page,
    totalItems,
  };
}

/**
 * Apply pagination to a Drizzle query using $dynamic()
 *
 * @example
 * const query = db.select().from(users);
 * const paginatedQuery = withPagination(query.$dynamic(), asc(users.id), { page: 1, limit: 10 });
 */
export function withPagination<T extends PgSelect>(
  qb: T,
  orderByColumn: PgColumn | SQL | SQL.Aliased,
  input: PaginationInput
) {
  const { limit, offset } = getPaginationOptions(input);

  return qb.orderBy(orderByColumn).limit(limit).offset(offset);
}

/**
 * Apply pagination with multiple order by columns
 *
 * @example
 * const query = db.select().from(users);
 * const paginatedQuery = withPaginationMultiSort(
 *   query.$dynamic(),
 *   [asc(users.firstName), asc(users.id)],
 *   { page: 1, limit: 10 }
 * );
 */
export function withPaginationMultiSort<T extends PgSelect>(
  qb: T,
  orderByColumns: (PgColumn | SQL | SQL.Aliased)[],
  input: PaginationInput
) {
  const { limit, offset } = getPaginationOptions(input);
  return qb
    .orderBy(...orderByColumns)
    .limit(limit)
    .offset(offset);
}

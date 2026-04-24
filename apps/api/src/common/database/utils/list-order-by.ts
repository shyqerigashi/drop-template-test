import { asc, desc, type SQL } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";

import { type ListSortDirection } from "~/common/database/utils/pagination.models";

/** Column (or SQL) accepted by Drizzle **`asc`** / **`desc`** for list pagination. */
export type ListOrderColumn = PgColumn | SQL | SQL.Aliased;

/**
 * Maps API list **`sortBy`** / **`sortDirection`** to a single Drizzle order expression.
 * Unknown **`sortBy`** falls back to **`defaultSortKey`**.
 */
export function resolveListOrderBy<T extends string>(opts: {
  sortBy: string | undefined;
  sortDirection: ListSortDirection | undefined;
  columns: Record<T, ListOrderColumn>;
  defaultSortKey: NoInfer<T>;
  /**
   * When true: descending unless direction is exactly **`"asc"`** (e.g. action logs default **`createdAt`** desc when direction omitted).
   * When false: descending only when direction is **`"desc"`** (e.g. staff directory).
   */
  nonAscMeansDesc?: boolean;
}) {
  const { sortBy, sortDirection, columns, defaultSortKey, nonAscMeansDesc = false } = opts;
  const isDesc = nonAscMeansDesc ? sortDirection !== "asc" : sortDirection === "desc";

  const key: T =
    typeof sortBy === "string" && Object.hasOwn(columns, sortBy) ? (sortBy as T) : defaultSortKey;

  const column = columns[key];
  return isDesc ? desc(column) : asc(column);
}

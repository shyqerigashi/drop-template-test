import { customType } from "drizzle-orm/pg-core";

import { toBase62, toUUID } from "~/common/utils/uuid";

/**
 * Postgres **`uuid`** column; app code uses **base64url** compact ids (~22 chars, no padding).
 * Uses Node `Buffer` only.
 *
 * @example
 * ```ts
 * pgTable("items", {
 *   id: uuid62("id").primaryKey().default(sql.raw("uuidv7()")),
 * });
 * ```
 */
export const uuid62 = customType<{
  data: string;
  driverData: string;
}>({
  dataType() {
    return "uuid";
  },
  /** base64url → canonical UUID for the driver */
  toDriver(value) {
    return toUUID(value);
  },
  /** canonical UUID from DB → base64url for the app */
  fromDriver(value) {
    return toBase62(value);
  },
});

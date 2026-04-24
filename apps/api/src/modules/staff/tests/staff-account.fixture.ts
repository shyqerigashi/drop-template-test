import { hashPassword } from "better-auth/crypto";
import type { InferInsertModel } from "drizzle-orm";

import type { Db } from "~/common/database/db";
import { defineFixture } from "~/common/database/fixture";
import { uuid62 } from "~/common/utils/uuid";

import { staffAccountsTable } from "../persistors/staff.drizzle";

export const staffAccountFixture = defineFixture<
  {
    password?: string;
  },
  typeof staffAccountsTable
>(
  staffAccountsTable,
  (input, { resolveEntry }) => {
    const { ...fields } = input;

    if (!fields.userId) {
      throw new Error("userId is required");
    }

    let password: string | undefined;
    const id = fields.id ?? uuid62();

    switch (fields.providerId) {
      case "google": {
        if (!fields.accountId) {
          throw new Error("accountId is required for google provider");
        }
        resolveEntry({
          ...fields,
          id,
          userId: fields.userId,
          providerId: "google",
          accountId: fields.accountId,
          scope:
            fields.scope ??
            "https://www.googleapis.com/auth/userinfo.profile,openid,https://www.googleapis.com/auth/userinfo.email",
        });
        break;
      }
      case "credential": {
        password = fields.password ?? uuid62();
        resolveEntry({
          ...fields,
          id,
          userId: fields.userId,
          providerId: "credential",
          accountId: fields.accountId ?? fields.userId,
          password,
        });
        break;
      }
      default: {
        throw new Error(`Invalid provider: ${fields.providerId}`);
      }
    }
    return {
      password,
      userType: "staff",
    };
  },
  async (
    db: Db,
    table: typeof staffAccountsTable,
    entry: InferInsertModel<typeof staffAccountsTable>
  ) => {
    if (entry.password) {
      entry.password = await hashPassword(entry.password);
    }
    const [row] = await db.insert(table).values(entry).returning();
    return row;
  }
);

import { authContextMock } from "~/common/auth/authn.mock";
import { defineFixture, type FixtureLike } from "~/common/database/fixture";
import { uuid62 } from "~/common/utils/uuid";

import { staffTable } from "../persistors/staff.drizzle";

import { staffAccountFixture } from "./staff-account.fixture";

export const staffFixture = defineFixture<
  {
    authContext: FixtureLike<typeof authContextMock>;
    accounts?: FixtureLike<typeof staffAccountFixture>[];
  },
  typeof staffTable
>(staffTable, (input, { resolveEntry, resolveFixture }) => {
  const { accounts, authContext, ...fields } = input;

  const id = fields.id ?? uuid62();
  const email = fields.email ?? `staff+${id}@example.com`;

  resolveEntry({
    ...fields,
    id,
    email: fields.email ?? `staff+${id}@example.com`,
    name: fields.name ?? "Example Staff",
  });

  const accountsFixtures = accounts?.map((spec) =>
    resolveFixture(staffAccountFixture, spec, { userId: id })
  );

  return {
    authContext: authContextMock({ session: { email, userId: id, userType: "staff" } }),
    accounts: accountsFixtures,
  };
});

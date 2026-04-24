import { getString } from "@povio/resolve-config";

import { config } from "~/common/config";
import { uuid62FromSeed } from "~/common/utils/uuid";
import { rocketModelFixture } from "~/modules/rockets/tests/rocket-model.fixture";
import { rocketFixture } from "~/modules/rockets/tests/rocket.fixture";
import { STAFF_ROLES } from "~/modules/staff/staff.models";
import { staffFixture } from "~/modules/staff/tests/staff.fixture";

const staffUserEmail =
  getString(config, "seed.staffUser.email") ?? getString(config, "seed.adminUser.email");

export function createSeedFixtures(options: { inserted: boolean } = { inserted: true }) {
  const staffUser = staffFixture(
    {
      id: uuid62FromSeed("seed-staff-user"),
      email: staffUserEmail ?? "admin@example.com",
      emailVerified: true,
      roles: [STAFF_ROLES.SUPER_ADMIN],
      accounts: [
        {
          providerId: "credential",
          password: "password",
        },
      ],
    },
    options
  );

  const rocketModelFalcon = rocketModelFixture(
    {
      id: uuid62FromSeed("seed-rocket-model-falcon"),
      company: "Battlestar Galactica",
      name: "Falcon 9",
    },
    options
  );

  return {
    staffUser,
    rocketModelFalcon,
    rocketFalcon: rocketFixture(
      {
        id: uuid62FromSeed("seed-rocket-falcon"),
        actorType: "staff",
        actorId: staffUser.id,
        name: "Orbital Transport 1",
        model: rocketModelFalcon,
      },
      options
    ),
    rocketSaturn: rocketFixture(
      {
        id: uuid62FromSeed("seed-rocket-saturn"),
        actorType: "staff",
        actorId: staffUser.id,
        name: "Lunar Booster A",
        model: rocketModelFalcon,
      },
      options
    ),
  };
}

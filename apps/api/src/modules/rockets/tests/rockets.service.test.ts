import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createEphemeralDB, type EphemeralDB } from "~/common/database/ephemeral-db";
import { executeFixture } from "~/common/database/fixture";
import { uuid62FromSeed } from "~/common/utils/uuid";
import { staffFixture } from "~/modules/staff/tests/staff.fixture";

import { RocketsRepository } from "../persistors/rockets.repository";
import { RocketsService } from "../rockets.service";

import { rocketModelFixture } from "./rocket-model.fixture";
import { rocketFixture } from "./rocket.fixture";

describe(RocketsService, () => {
  const fixtureTree = {
    staffUser: staffFixture({
      id: uuid62FromSeed("rockets-svc-staff-user"),
      email: "rockets-svc-staff@example.com",
      name: "Rockets Staff",
      accounts: [{ providerId: "credential", password: "pw" }],
    }),
    rocketModelExtra: rocketModelFixture({
      id: uuid62FromSeed("rockets-svc-model-extra"),
      company: "Blue Origin",
      name: "New Glenn",
    }),
    rocketModelSecondary: rocketModelFixture({
      id: uuid62FromSeed("rockets-svc-model-secondary"),
      company: "Relativity Space",
      name: "Terran R",
    }),
    rocketForUpdate: rocketFixture({
      id: uuid62FromSeed("rockets-svc-update"),
      actorId: uuid62FromSeed("rockets-svc-staff-user"),
      actorType: "staff",
      modelId: uuid62FromSeed("rockets-svc-model-extra"),
      name: "Update Me",
    }),
  };

  let testDb: EphemeralDB | undefined;
  let service: RocketsService;

  beforeAll(async () => {
    testDb = await createEphemeralDB();
    service = new RocketsService(new RocketsRepository(testDb.db));
    await executeFixture(testDb.db, fixtureTree);
  });

  afterAll(async () => {
    await testDb?.cleanup();
  });

  it("paginateRockets returns seeded example rockets", async () => {
    const out = await service.paginateRockets({
      company: "Blue Origin",
      limit: 50,
      page: 1,
    });

    expect(out.totalItems).toBeGreaterThanOrEqual(1);
    expect(out.items.some((item) => item.model.company === "Blue Origin")).toBe(true);
  });

  it("createRocket defaults actor to creator and returns director when actor is staff", async () => {
    const created = await service.createRocket(
      {
        modelId: fixtureTree.rocketModelSecondary.id,
        name: "Created Rocket",
      },
      { actorStaffId: fixtureTree.staffUser.id }
    );

    expect(created.actorType).toBe("staff");
    expect(created.actorId).toBe(fixtureTree.staffUser.id);
    expect(created.director?.staffId).toBe(fixtureTree.staffUser.id);
  });

  it("updateRocket updates fields and keeps actor linkage", async () => {
    const updated = await service.updateRocket({
      rocketId: fixtureTree.rocketForUpdate.id,
      modelId: fixtureTree.rocketModelSecondary.id,
      actorType: "staff",
      actorId: fixtureTree.staffUser.id,
      name: "Updated Rocket",
    });

    expect(updated.name).toBe("Updated Rocket");
    expect(updated.model.company).toBe("Relativity Space");
    expect(updated.actorId).toBe(fixtureTree.staffUser.id);
  });

  it("getRocket returns gallery field", async () => {
    const row = await service.getRocket({ rocketId: fixtureTree.rocketForUpdate.id });

    expect(row).toBeTruthy();
    expect(Array.isArray(row?.gallery)).toBe(true);
  });

  it("deleteRocketModel throws BAD_REQUEST when model is in use", async () => {
    await service.createRocket(
      {
        modelId: fixtureTree.rocketModelSecondary.id,
        name: "Delete-lock rocket",
      },
      { actorStaffId: fixtureTree.staffUser.id }
    );

    await expect(
      service.deleteRocketModel({ modelId: fixtureTree.rocketModelSecondary.id })
    ).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "Rocket model is in use or does not exist",
    });
  });
});

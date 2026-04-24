import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createEphemeralDB, type EphemeralDB } from "~/common/database/ephemeral-db";
import { executeFixture } from "~/common/database/fixture";
import { createSeedFixtures } from "~/common/database/seed";
import { uuid62FromSeed } from "~/common/utils/uuid";

import { createMockStaffBetterAuth } from "../auth/staff-better-auth.mock";
import { StaffRepository } from "../persistors/staff.repository";
import { STAFF_ROLES } from "../staff.models";
import { StaffService } from "../staff.service";

import { staffFixture } from "./staff.fixture";

describe(StaffService, () => {
  const seedFixtures = createSeedFixtures({ inserted: true });
  const fixtureTree = {
    staffUser: seedFixtures.staffUser,
    emptyCreate: staffFixture({
      id: uuid62FromSeed("staff-svc-create"),
      email: "staff-svc-create@example.com",
      roles: [],
      accounts: [{ providerId: "credential", password: "pw" }],
    }),
    forDelete: staffFixture({
      id: uuid62FromSeed("staff-svc-delete"),
      email: "staff-svc-delete@example.com",
      roles: [STAFF_ROLES.STAFF_ADMIN],
      accounts: [{ providerId: "credential", password: "pw2" }],
    }),
  };

  let testDb: EphemeralDB | undefined;
  let service: StaffService;
  const { signInMagicLink, staffAuth } = createMockStaffBetterAuth();

  beforeAll(async () => {
    testDb = await createEphemeralDB();
    service = new StaffService(new StaffRepository(testDb.db), staffAuth);

    await executeFixture(testDb.db, fixtureTree);
  });

  afterAll(async () => {
    await testDb?.cleanup();
  });

  it("createStaff throws CONFLICT when email already exists", async () => {
    await expect(
      service.createStaff({
        email: fixtureTree.staffUser.email,
        name: "Dup",
        populate: [],
        roles: [STAFF_ROLES.STAFF_ADMIN],
      })
    ).rejects.toMatchObject({
      code: "CONFLICT",
      message: "A staff member with this email already exists.",
    });
  });

  it("createStaff inserts row, sends invite, and returns row", async () => {
    signInMagicLink.mockClear();
    const row = await service.createStaff({
      email: "staff-svc-brand-new@example.com",
      name: "Brand New",
      populate: ["connectedAccounts"],
      roles: [STAFF_ROLES.STAFF_ADMIN],
    });
    expect(row.email).toBe("staff-svc-brand-new@example.com");
    expect(row.name).toBe("Brand New");
    expect(row.roles).toEqual([STAFF_ROLES.STAFF_ADMIN]);
    expect(signInMagicLink).toHaveBeenCalledWith(
      expect.objectContaining({
        body: {
          callbackURL: expect.any(String),
          email: "staff-svc-brand-new@example.com",
          name: "Brand New",
        },
        headers: expect.any(Headers),
      })
    );
  });

  it("getStaff throws NOT_FOUND when id is missing", async () => {
    await expect(
      service.getStaff({
        staffId: uuid62FromSeed("staff-svc-missing"),
        populate: [],
      })
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
      message: "Staff not found",
    });
  });

  it("getStaff returns seeded staff", async () => {
    const row = await service.getStaff({
      staffId: fixtureTree.staffUser.id,
      populate: [],
    });
    expect(row.roles).toContain(STAFF_ROLES.SUPER_ADMIN);
  });

  it("getStaff returns empty connectedAccounts when populate omits them", async () => {
    const row = await service.getStaff({
      staffId: fixtureTree.emptyCreate.id,
      populate: [],
    });
    expect(row.connectedAccounts).toEqual([]);
  });

  it("getStaff returns connectedAccounts when populate requests them", async () => {
    const row = await service.getStaff({
      staffId: fixtureTree.emptyCreate.id,
      populate: ["connectedAccounts"],
    });
    expect(row.connectedAccounts).toEqual([{ providerId: "credential" }]);
  });

  it("paginateStaff returns paginated rows", async () => {
    const out = await service.paginateStaff({
      emailFilter: "admin@example",
      limit: 50,
      page: 1,
      populate: [],
    });
    expect(out.totalItems).toBeGreaterThanOrEqual(1);
    expect(out.items.some((a) => a.email === "admin@example.com")).toBe(true);
  });

  it("paginateStaff returns empty connectedAccounts when populate omits them", async () => {
    const out = await service.paginateStaff({
      emailFilter: "staff-svc-create",
      limit: 50,
      page: 1,
      populate: [],
    });
    const row = out.items.find((a) => a.staffId === fixtureTree.emptyCreate.id);
    expect(row).toBeDefined();
    expect(row!.connectedAccounts).toEqual([]);
  });

  it("paginateStaff returns connectedAccounts when populate requests them", async () => {
    const out = await service.paginateStaff({
      emailFilter: "staff-svc-create",
      limit: 50,
      page: 1,
      populate: ["connectedAccounts"],
    });
    const row = out.items.find((a) => a.staffId === fixtureTree.emptyCreate.id);
    expect(row).toBeDefined();
    expect(row!.connectedAccounts).toEqual([{ providerId: "credential" }]);
  });

  it("updateStaff throws NOT_FOUND when id is missing", async () => {
    await expect(
      service.updateStaff({
        staffId: uuid62FromSeed("staff-svc-update-missing"),
        roles: [STAFF_ROLES.STAFF_ADMIN],
        populate: [],
      })
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
      message: "Staff not found",
    });
  });

  it("updateStaff replaces roles", async () => {
    const row = await service.updateStaff({
      staffId: fixtureTree.emptyCreate.id,
      roles: [STAFF_ROLES.SUPER_ADMIN],
      populate: [],
    });
    expect(row.roles).toEqual([STAFF_ROLES.SUPER_ADMIN]);
  });

  it("updateStaff clears roles when passed an empty array", async () => {
    const row = await service.updateStaff({
      staffId: fixtureTree.forDelete.id,
      roles: [],
      populate: [],
    });
    expect(row?.roles).toEqual([]);
  });

  it("deleteStaff throws FORBIDDEN when deleting self", async () => {
    await expect(
      service.deleteStaff(fixtureTree.staffUser.id, fixtureTree.staffUser.id)
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: "You cannot delete your own staff account.",
    });
  });

  it("deleteStaff throws NOT_FOUND when id is missing", async () => {
    await expect(
      service.deleteStaff(uuid62FromSeed("staff-svc-delete-missing"), fixtureTree.staffUser.id)
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
      message: "Staff not found",
    });
  });

  it("deleteStaff removes row", async () => {
    const created = await service.createStaff({
      email: "staff-svc-delete-target@example.com",
      name: "To Delete",
      populate: [],
      roles: [STAFF_ROLES.STAFF_ADMIN],
    });
    const out = await service.deleteStaff(created.staffId, fixtureTree.staffUser.id);
    expect(out).toEqual({ deleted: true });
    await expect(
      service.getStaff({ staffId: created.staffId, populate: [] })
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("getAcl maps seeded general role to permissions", async () => {
    const acl = await service.getAcl(fixtureTree.staffUser.id);
    expect(acl).toEqual(
      expect.arrayContaining([
        ["staff:edit"],
        ["staff:read"],
        ["emails:send"],
        ["actionLogs:read"],
        ["media:read"],
        ["media:write"],
      ])
    );
  });
});

import { call } from "@orpc/server";
import { afterAll, beforeAll, describe, it } from "vitest";

import { withAuthFactory } from "~/common/auth/auth.helpers";
import { authContextMock, authnMiddlewareMock } from "~/common/auth/authn.mock";
import { authzMiddlewareFactory } from "~/common/auth/authz.middleware";
import { createEphemeralDB, type EphemeralDB } from "~/common/database/ephemeral-db";
import { executeFixture } from "~/common/database/fixture";
import { createSeedFixtures } from "~/common/database/seed";
import { uuid62FromSeed } from "~/common/utils/uuid";

import { createMockStaffBetterAuth } from "../auth/staff-better-auth.mock";
import { StaffRepository } from "../persistors/staff.repository";
import { STAFF_ROLES } from "../staff.models";
import { StaffService } from "../staff.service";
import { staffFixture } from "../tests/staff.fixture";

import { staffAdminRouter } from "./staff.admin.router";

describe(staffAdminRouter, () => {
  const seedFixtures = createSeedFixtures({ inserted: true });
  const fixtureTree = {
    staffUser: seedFixtures.staffUser,
    noAclStaff: staffFixture({
      id: uuid62FromSeed("staff-admin-router-no-acl"),
      email: "staff-admin-router-no-acl@example.com",
      roles: [],
      accounts: [{ providerId: "credential", password: "pw" }],
    }),
    deleteTarget: staffFixture({
      id: uuid62FromSeed("staff-admin-router-delete-target"),
      email: "staff-admin-router-delete-target@example.com",
      roles: [STAFF_ROLES.STAFF_ADMIN],
      accounts: [{ providerId: "credential", password: "pw2" }],
    }),
  };

  let testDb: EphemeralDB | undefined;
  let router: ReturnType<typeof staffAdminRouter>;

  beforeAll(async () => {
    testDb = await createEphemeralDB();
    const { staffAuth } = createMockStaffBetterAuth();
    const service = new StaffService(new StaffRepository(testDb.db), staffAuth);
    await executeFixture(testDb.db, fixtureTree);

    const withAuth = withAuthFactory(authnMiddlewareMock, authzMiddlewareFactory(service));
    router = staffAdminRouter(service, withAuth);
  });

  afterAll(async () => {
    await testDb?.cleanup();
  });

  it("getStaff rejects with FORBIDDEN when caller has no staff ACL", async ({ expect }) => {
    await expect(
      call(
        router.getStaff,
        { staffId: fixtureTree.staffUser.id, populate: [] },
        authContextMock({ session: { userId: fixtureTree.noAclStaff.id } })
      )
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: "Insufficient permissions",
    });
  });

  it("getStaff returns row from database when caller has staff:read", async ({ expect }) => {
    await expect(
      call(
        router.getStaff,
        { staffId: fixtureTree.noAclStaff.id, populate: [] },
        authContextMock({ session: { userId: fixtureTree.staffUser.id } })
      )
    ).resolves.toMatchObject({
      email: "staff-admin-router-no-acl@example.com",
      staffId: fixtureTree.noAclStaff.id,
    });
  });

  it("createStaff rejects with FORBIDDEN when caller has no staff:edit", async ({ expect }) => {
    await expect(
      call(
        router.createStaff,
        {
          email: "staff-admin-router-new@example.com",
          name: "New",
          populate: [],
          roles: [],
        },
        authContextMock({ session: { userId: fixtureTree.noAclStaff.id } })
      )
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: "Insufficient permissions",
    });
  });

  it("deleteStaff removes row using session userId as actor", async ({ expect }) => {
    const authSuper = authContextMock({ session: { userId: fixtureTree.staffUser.id } });

    await expect(
      call(router.deleteStaff, { staffId: fixtureTree.deleteTarget.id }, authSuper)
    ).resolves.toEqual({ deleted: true });

    await expect(
      call(router.getStaff, { staffId: fixtureTree.deleteTarget.id, populate: [] }, authSuper)
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
      message: "Staff not found",
    });
  });
});

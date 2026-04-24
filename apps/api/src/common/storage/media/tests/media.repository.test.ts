import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createEphemeralDB, type EphemeralDB } from "~/common/database/ephemeral-db";
import { uuid62FromSeed } from "~/common/utils/uuid";

import { MediaRepository } from "../persistors/media.repository";

describe("MediaRepository", () => {
  let testDb!: EphemeralDB;
  let repo!: MediaRepository;

  beforeAll(async () => {
    testDb = await createEphemeralDB();
    repo = new MediaRepository(testDb.db);
  });

  afterAll(async () => {
    await testDb.cleanup();
  });

  it("insert, findById, and paginate", async () => {
    const id = uuid62FromSeed("media-repo-1");
    await repo.insert({
      id,
      metadata: {},
      provider: "postgres",
      providerKey: "rk-1",
      resourceKey: "rk-1",
      resourceType: "profile",
      resourceId: "user-a",
    });

    const one = await repo.findById(id);
    expect(one).not.toBeNull();
    expect(one?.provider).toBe("postgres");
    expect(one?.resourceKey).toBe("rk-1");
    expect(one?.resourceType).toBe("profile");

    const page = await repo.paginate({ page: 1, limit: 10, resourceType: "profile" });
    expect(page.totalItems).toBeGreaterThanOrEqual(1);
    expect(page.items.some((r) => r.id === id)).toBe(true);
  });

  it("softDelete excludes row from default list and deleted is_not_null finds it", async () => {
    const id = uuid62FromSeed("media-repo-del");
    await repo.insert({
      id,
      metadata: {},
      provider: "postgres",
      providerKey: "rk-del",
      resourceKey: "rk-del",
    });

    const deleted = await repo.softDelete(id);
    expect(deleted).toBe(true);

    expect(await repo.findById(id)).not.toBeNull();

    const active = await repo.paginate({ page: 1, limit: 100 });
    expect(active.items.some((r) => r.id === id)).toBe(false);

    const withDeleted = await repo.paginate({ deleted: "is_not_null", page: 1, limit: 100 });
    expect(withDeleted.items.some((r) => r.id === id)).toBe(true);
    expect(withDeleted.items.find((r) => r.id === id)?.deletedAt).toBeDefined();
  });

  it("softDelete is idempotent for already-deleted rows", async () => {
    const id = uuid62FromSeed("media-repo-del-2");
    await repo.insert({
      id,
      metadata: {},
      provider: "postgres",
      providerKey: "rk-del-2",
      resourceKey: "rk-del-2",
    });
    expect(await repo.softDelete(id)).toBe(true);
    expect(await repo.softDelete(id)).toBe(false);
  });
});

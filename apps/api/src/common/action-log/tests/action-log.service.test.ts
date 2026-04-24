import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  type ActionLogDetail,
  type ActionLogListItem,
} from "~/common/action-log/action-log.models";

import { ActionLogService } from "../action-log.service";
import type { ActionLogRepository } from "../persistors/action-log.repository";

function baseListItem(): ActionLogListItem {
  return {
    actorId: "staff-actor-1",
    actorType: "staff",
    createdAt: "2026-01-15T12:00:00.000Z",
    id: "log-list-1",
    level: "info",
    source: "notifications",
    summary: "Something happened",
  };
}

function baseDetail(): ActionLogDetail {
  return {
    ...baseListItem(),
    payload: { key: "value" },
  };
}

describe(ActionLogService, () => {
  const insert = vi.fn();
  const paginate = vi.fn();
  const findById = vi.fn();
  const listLabels = vi.fn();

  const repository = {
    insert,
    paginate,
    findById,
    listLabels,
  } as unknown as ActionLogRepository;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("listActionLogs returns paginated items from the repository", async () => {
    const item = baseListItem();
    paginate.mockResolvedValueOnce({ items: [item], totalItems: 1 });
    const service = new ActionLogService(repository);

    const out = await service.listActionLogs({
      page: 1,
      limit: 10,
    });

    expect(paginate).toHaveBeenCalledWith({ page: 1, limit: 10 });
    expect(out.items).toEqual([item]);
    expect(out.totalItems).toBe(1);
  });

  it("getActionLog returns the repository row", async () => {
    const detail = baseDetail();
    findById.mockResolvedValueOnce(detail);
    const service = new ActionLogService(repository);

    const out = await service.getActionLog({ logId: "log-1" });

    expect(findById).toHaveBeenCalledWith("log-1");
    expect(out).toEqual(detail);
  });

  it("getActionLog returns null when the log id is not found", async () => {
    findById.mockResolvedValueOnce(null);
    const service = new ActionLogService(repository);

    const out = await service.getActionLog({ logId: "missing" });

    expect(out).toBeNull();
  });

  it("listLabels returns distinct sources from the repository", async () => {
    const items = [{ label: "alpha", value: "alpha" }];
    listLabels.mockResolvedValueOnce(items);
    const service = new ActionLogService(repository);

    const out = await service.listLabels({ field: "source", q: "al", limit: 20 });

    expect(listLabels).toHaveBeenCalledWith({
      field: "source",
      limit: 20,
      q: "al",
    });
    expect(out).toEqual({ items });
  });

  it("record forwards the payload to repository.insert", async () => {
    const service = new ActionLogService(repository);

    await service.record({
      actorId: "a1",
      actorType: "staff",
      level: "warn",
      payload: { reason: "test" },
      source: "billing",
      summary: "Charge failed",
    });

    expect(insert).toHaveBeenCalledWith({
      actorId: "a1",
      actorType: "staff",
      level: "warn",
      payload: { reason: "test" },
      source: "billing",
      summary: "Charge failed",
    });
  });

  it("record swallows insert failures when throws is false (default)", async () => {
    insert.mockRejectedValueOnce(new Error("db"));
    const service = new ActionLogService(repository);

    await expect(
      service.record({
        level: "info",
        payload: {},
        source: "test",
        summary: "x",
      })
    ).resolves.toBeUndefined();
  });

  it("record rethrows insert failures when throws is true", async () => {
    const err = new Error("db");
    insert.mockRejectedValueOnce(err);
    const service = new ActionLogService(repository);

    await expect(
      service.record({
        level: "info",
        payload: {},
        source: "test",
        summary: "x",
        throws: true,
      })
    ).rejects.toBe(err);
  });
});

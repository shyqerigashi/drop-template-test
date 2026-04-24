import { describe, expect, it, vi } from "vitest";

import {
  createPaginatedResponse,
  getPaginationMeta,
  getPaginationOptions,
  type PaginationInput,
  withPagination,
  withPaginationMultiSort,
} from "./pagination";

describe("getPaginationOptions", () => {
  it("uses defaults when page and limit are omitted", () => {
    expect(getPaginationOptions({} as PaginationInput)).toEqual({ limit: 20, offset: 0 });
  });

  it("computes offset from page and limit", () => {
    expect(getPaginationOptions({ limit: 10, page: 3 })).toEqual({ limit: 10, offset: 20 });
  });
});

describe("getPaginationMeta", () => {
  it("passes through cursor and page from input", () => {
    expect(getPaginationMeta(100, { cursor: "c1", limit: 5, page: 2 })).toEqual({
      cursor: "c1",
      limit: 5,
      nextCursor: undefined,
      page: 2,
      totalItems: 100,
    });
  });
});

describe("createPaginatedResponse", () => {
  it("includes optional nextCursor", () => {
    const r = createPaginatedResponse([1, 2], 2, { limit: 10, page: 1 }, "next");
    expect(r).toEqual({
      cursor: undefined,
      items: [1, 2],
      limit: 10,
      nextCursor: "next",
      page: 1,
      totalItems: 2,
    });
  });
});

describe("withPagination", () => {
  it("chains orderBy, limit, and offset on the query builder", () => {
    const col = Symbol("order");
    const qb = {
      limit: vi.fn().mockReturnThis(),
      offset: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
    };
    const out = withPagination(qb as never, col as never, { limit: 5, page: 2 });
    expect(qb.orderBy).toHaveBeenCalledWith(col);
    expect(qb.limit).toHaveBeenCalledWith(5);
    expect(qb.offset).toHaveBeenCalledWith(5);
    expect(out).toBe(qb);
  });
});

describe("withPaginationMultiSort", () => {
  it("spreads multiple order columns", () => {
    const c1 = Symbol("a");
    const c2 = Symbol("b");
    const qb = {
      limit: vi.fn().mockReturnThis(),
      offset: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
    };
    withPaginationMultiSort(qb as never, [c1, c2] as never, { limit: 10, page: 1 });
    expect(qb.orderBy).toHaveBeenCalledWith(c1, c2);
    expect(qb.limit).toHaveBeenCalledWith(10);
    expect(qb.offset).toHaveBeenCalledWith(0);
  });
});

import { describe, expect, it } from "vitest";

import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  InternalServerError,
  NotFoundError,
  UnauthorizedError,
} from "./orpc-domain-errors";

describe("domain ORPC errors", () => {
  it("NotFoundError builds message from resource and accepts override", () => {
    const a = new NotFoundError({ id: "x", resource: "widget" });
    expect(a.message).toBe("widget not found");
    const b = new NotFoundError({ id: "x", resource: "widget" }, { message: "missing" });
    expect(b.message).toBe("missing");
  });

  it("BadRequestError and ConflictError carry message", () => {
    expect(new BadRequestError("bad").message).toBe("bad");
    expect(new ConflictError("c").message).toBe("c");
  });

  it("ForbiddenError carries message", () => {
    expect(new ForbiddenError("nope").message).toBe("nope");
  });

  it("UnauthorizedError defaults message", () => {
    expect(new UnauthorizedError().message).toBe("Unauthorized");
  });

  it("InternalServerError defaults message", () => {
    expect(new InternalServerError().message).toBe("Internal Server Error");
  });
});

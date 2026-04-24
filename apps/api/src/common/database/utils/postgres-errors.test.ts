import { describe, expect, it } from "vitest";

import {
  isPostgresUniqueViolation,
  isPostgresUniqueViolationOnConstraint,
} from "./postgres-errors";

describe("postgres-errors", () => {
  it("isPostgresUniqueViolation detects code 23505 in chain", () => {
    const inner = { code: "23505" };
    const outer = { cause: inner };
    expect(isPostgresUniqueViolation(outer)).toBe(true);
  });

  it("isPostgresUniqueViolationOnConstraint matches constraint on violation object", () => {
    const err = { code: "23505", constraint: "resources_key_uq" };
    expect(isPostgresUniqueViolationOnConstraint(err, "resources_key_uq")).toBe(true);
    expect(isPostgresUniqueViolationOnConstraint(err, "other_uq")).toBe(false);
  });

  it("isPostgresUniqueViolationOnConstraint reads constraint_name", () => {
    const err = { code: "23505", constraint_name: "roles_key_uq" };
    expect(isPostgresUniqueViolationOnConstraint(err, "roles_key_uq")).toBe(true);
  });

  it("isPostgresUniqueViolationOnConstraint is false when constraint missing", () => {
    const err = { code: "23505" };
    expect(isPostgresUniqueViolationOnConstraint(err, "resources_key_uq")).toBe(false);
  });

  it("isPostgresUniqueViolation is false when no 23505 in chain", () => {
    expect(isPostgresUniqueViolation(new Error("x"))).toBe(false);
  });

  it("stops on cyclic cause chains", () => {
    const a: { cause?: unknown } = {};
    const b: { cause?: unknown } = { cause: a };
    a.cause = b;
    expect(isPostgresUniqueViolation(a)).toBe(false);
  });
});

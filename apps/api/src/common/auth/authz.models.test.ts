import { describe, expect, it } from "vitest";

import type { AclPermissionString } from "./auth.models";
import { aclInputResolverFactory, authzCheck } from "./authz.models";

describe(authzCheck, () => {
  it("returns true when one required permission is satisfied", () => {
    const current: AclPermissionString[] = [["user:read", { orgId: "org-1" }]];
    const required: AclPermissionString[] = [["user:read", { orgId: "org-1" }]];
    expect(authzCheck({ acl: current }, { acl: required })).toBe(true);
  });

  it("returns true when one required permission is satisfied", () => {
    const current: AclPermissionString[] = [["user:read", { orgId: "org-1" }]];
    const required: AclPermissionString[] = [
      ["user:read", { orgId: "org-1" }],
      ["user:read", { orgId: "org-2" }],
    ];
    expect(authzCheck({ acl: current }, { acl: required })).toBe(true);
  });

  it("returns true when one required permission is satisfied with no context", () => {
    const current: AclPermissionString[] = [["user:read"]];
    const required: AclPermissionString[] = [["user:read", { orgId: "org-1" }]];
    expect(authzCheck({ acl: current }, { acl: required })).toBe(true);
  });

  it("returns false when one required permission is not satisfied with context", () => {
    const current: AclPermissionString[] = [["user:read", { orgId: "org-1" }]];
    const required: AclPermissionString[] = [["user:read", { orgId: "org-2" }]];
    expect(authzCheck({ acl: current }, { acl: required })).toBe(false);
  });

  it("returns false when no permission matches", () => {
    const current: AclPermissionString[] = [["user:read", { orgId: "org-1" }]];
    const required: AclPermissionString[] = [["user:edit", { orgId: "org-1" }]];
    expect(authzCheck({ acl: current }, { acl: required })).toBe(false);
  });

  it("returns false when required ACL is missing", () => {
    const current: AclPermissionString[] = [["user:read"]];
    expect(authzCheck({ acl: current }, {})).toBe(false);
  });
});

describe(aclInputResolverFactory, () => {
  it("returns a resolver that always yields empty acl when acl definition is undefined", () => {
    const resolve = aclInputResolverFactory(undefined);
    expect(resolve({ foo: "bar" })).toEqual({ acl: [] });
    expect(resolve(null)).toEqual({ acl: [] });
  });

  it("returns a resolver that always yields empty acl when acl.acl is missing", () => {
    const resolve = aclInputResolverFactory({});
    expect(resolve({ id: "x" })).toEqual({ acl: [] });
  });

  it("maps permissions without context through unchanged", () => {
    const resolve = aclInputResolverFactory({ acl: [["user:read"]] });
    expect(resolve({ orgId: "org-1" })).toEqual({
      acl: [["user:read", undefined]],
    });
  });

  it("stringifies static context values", () => {
    const resolve = aclInputResolverFactory({
      acl: [["user:read", { orgId: "org-1", role: "admin" }]],
    });
    expect(resolve({})).toEqual({
      acl: [["user:read", { orgId: "org-1", role: "admin" }]],
    });
  });

  it("resolves $placeholders from input object keys", () => {
    const resolve = aclInputResolverFactory({
      acl: [["doc:read", { orgId: "$orgId", documentId: "$documentId" }]],
    });
    expect(resolve({ orgId: "o-1", documentId: "d-9" })).toEqual({
      acl: [["doc:read", { orgId: "o-1", documentId: "d-9" }]],
    });
  });

  it("uses empty string for missing or null $placeholder values", () => {
    const resolve = aclInputResolverFactory({
      acl: [["x:read", { a: "$missing", b: "$present" }]],
    });
    expect(resolve({ present: null })).toEqual({
      acl: [["x:read", { a: "", b: "" }]],
    });
  });

  it("coerces non-string $placeholder values to string", () => {
    const resolve = aclInputResolverFactory({
      acl: [["n:act", { n: "$count", o: "$meta" }]],
    });
    expect(resolve({ count: 42, meta: { x: 1 } })).toEqual({
      acl: [["n:act", { n: "42", o: '{"x":1}' }]],
    });
  });

  it("returns empty acl when input is not a non-null object", () => {
    const resolve = aclInputResolverFactory({ acl: [["user:read", { orgId: "$id" }]] });
    expect(resolve(null)).toEqual({ acl: [] });
    expect(resolve(undefined)).toEqual({ acl: [] });
    expect(resolve("not-an-object")).toEqual({ acl: [] });
  });

  it("maps multiple permissions independently", () => {
    const resolve = aclInputResolverFactory({
      acl: [
        ["a:one", { x: "$x" }],
        ["b:two", undefined],
        ["c:three", { y: "fixed" }],
      ],
    });
    expect(resolve({ x: "vx" })).toEqual({
      acl: [
        ["a:one", { x: "vx" }],
        ["b:two", undefined],
        ["c:three", { y: "fixed" }],
      ],
    });
  });
});

import { vi } from "vitest";

import type { StaffBetterAuth } from "./staff-better-auth";

/**
 * Minimal {@link StaffBetterAuth} for tests. `signInMagicLink` is a Vitest mock (resolves
 * `{ status: true }` by default). Production code must not import this module.
 */
export function createMockStaffBetterAuth() {
  const signInMagicLink = vi.fn(async () => ({ status: true as const }));

  const staffAuth = {
    api: {
      signInMagicLink: signInMagicLink as unknown as StaffBetterAuth["api"]["signInMagicLink"],
    },
  } as unknown as StaffBetterAuth;

  return { signInMagicLink, staffAuth };
}

/**
 * Match an actual MIME type against configured allowlist entries.
 * Supports exact matches and `type/*` (e.g. `image/*`).
 */
export function matchesAllowedMimeType(allowed: readonly string[], actual: string): boolean {
  const normalized = actual.trim().toLowerCase();
  for (const entry of allowed) {
    const e = entry.trim().toLowerCase();
    if (e === "*/*") {
      return true;
    }
    if (e.endsWith("/*")) {
      const prefix = e.slice(0, -1);
      if (normalized.startsWith(prefix)) {
        return true;
      }
      continue;
    }
    if (e === normalized) {
      return true;
    }
  }
  return false;
}

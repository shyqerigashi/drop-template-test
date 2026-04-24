/**
 * Build a Set for optional `populate` query/body fields.
 * Treats missing, null, non-arrays, and empty arrays as “no optional columns” (empty Set).
 * Avoids `new Set(null)` when clients send JSON `null`.
 */
export function populateSet<T extends string>(value: unknown): Set<T> {
  if (!Array.isArray(value) || value.length === 0) {
    return new Set();
  }
  return new Set(value as T[]);
}

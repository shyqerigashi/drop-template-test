/** Serialize string[] for URL search: join with comma; omit when empty. */
export function commaListSerialize(value: unknown): unknown {
  const list = Array.isArray(value) ? (value as string[]).filter(Boolean) : [];
  return list.length > 0 ? list.join(",") : undefined;
}

/** Parse comma-separated URL search param into trimmed non-empty strings. */
export function commaListDeserialize(raw: unknown): unknown {
  if (typeof raw !== "string" || !raw.trim()) {
    return [];
  }
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Parse a comma-separated route/search string for optional list filters (e.g. `roles`, `accounts`).
 * Returns `undefined` when missing or only whitespace so callers can omit the filter input.
 */
export function commaSeparatedParamToList(value: unknown): string[] | undefined {
  if (typeof value !== "string" || !value.trim()) {
    return undefined;
  }
  const parts = value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : undefined;
}

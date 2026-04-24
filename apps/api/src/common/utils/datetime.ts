/** Normalize DB/driver `Date` or ISO-like string to ISO-8601; invalid input returns `String(value)`. */
export function toIso(value: Date | string): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toISOString();
}

/** PostgreSQL `unique_violation` SQLSTATE. */
const POSTGRES_UNIQUE_VIOLATION = "23505";

/**
 * Whether `error` or any `Error.cause` in the chain is a Postgres unique violation
 * (driver objects often expose `code`).
 */
export function isPostgresUniqueViolation(error: unknown): boolean {
  let current: unknown = error;
  const seen = new Set<unknown>();
  while (current && typeof current === "object") {
    if (seen.has(current)) {
      break;
    }
    seen.add(current);
    const record = current as Record<string, unknown>;
    if (record.code === POSTGRES_UNIQUE_VIOLATION) {
      return true;
    }
    current = (current as Error).cause;
  }
  return false;
}

/**
 * Constraint name on the **`23505`** error object (e.g. `pg` uses `constraint`, some drivers use `constraint_name`).
 */
function getConstraintFromUniqueViolationObject(error: unknown): string | undefined {
  let current: unknown = error;
  const seen = new Set<unknown>();
  while (current && typeof current === "object") {
    if (seen.has(current)) {
      break;
    }
    seen.add(current);
    const record = current as Record<string, unknown>;
    if (record.code === POSTGRES_UNIQUE_VIOLATION) {
      const raw = record.constraint_name ?? record.constraint;
      return typeof raw === "string" && raw.length > 0 ? raw : undefined;
    }
    current = (current as Error).cause;
  }
  return undefined;
}

/**
 * Unique violation on a specific constraint (when the driver reports it on the `23505` error).
 * If the constraint name is missing, returns **false** — pair with {@link isPostgresUniqueViolation} for a fallback.
 */
export function isPostgresUniqueViolationOnConstraint(
  error: unknown,
  constraintName: string
): boolean {
  if (!isPostgresUniqueViolation(error)) {
    return false;
  }
  return getConstraintFromUniqueViolationObject(error) === constraintName;
}

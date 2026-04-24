import { type FieldPath, type FieldValues, type UseFormSetError } from "react-hook-form";

import { extractValidationIssuesFromError } from "./api-error-payload";

/** Client-only RHF field for API errors without a path (must match Zod + `<FormBackupServerError />`). */
export const FORM_BACKUP_ERROR_FIELD = "_formError" as const;

function issuePathToFieldPath(path: unknown[] | undefined): string | undefined {
  if (!path?.length) {
    return undefined;
  }
  return path
    .map((segment) => {
      if (segment && typeof segment === "object" && "key" in segment) {
        return String((segment as { key: unknown }).key);
      }
      return String(segment);
    })
    .join(".");
}

/**
 * Maps API validation issues to `setError`. Returns whether any field error was set.
 * Issues without a path use `fallbackField` when provided.
 */
export function applyValidationIssuesToForm<T extends FieldValues>(
  setError: UseFormSetError<T>,
  error: unknown,
  options?: { fallbackField?: FieldPath<T> }
): boolean {
  const issues = extractValidationIssuesFromError(error);
  if (issues.length === 0) {
    return false;
  }
  let applied = false;
  for (const issue of issues) {
    const raw = issue.message ?? issue.msg;
    const message = typeof raw === "string" && raw.trim() ? raw.trim() : null;
    if (!message) {
      continue;
    }
    const path = issuePathToFieldPath(Array.isArray(issue.path) ? issue.path : undefined);
    if (path) {
      setError(path as FieldPath<T>, { message, type: "server" });
      applied = true;
    } else if (options?.fallbackField) {
      setError(options.fallbackField, { message, type: "server" });
      applied = true;
    }
  }
  return applied;
}

/**
 * Maps validation issues to the form, then runs `onUnmappedError` if nothing was applied
 * (network, 404, non-validation). Always pass `fallbackField` via {@link FORM_BACKUP_ERROR_FIELD} in the schema.
 */
export function applyServerFieldErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  error: unknown,
  options: { onUnmappedError: (err: unknown) => void }
): void {
  const applied = applyValidationIssuesToForm(setError, error, {
    fallbackField: FORM_BACKUP_ERROR_FIELD as FieldPath<T>,
  });
  if (!applied) {
    options.onUnmappedError(error);
  }
}

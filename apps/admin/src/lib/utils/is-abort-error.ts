/**
 * True when `error` is a cancelled request (fetch / query `signal`), including wrapped `cause` chains.
 * Not a user-facing failure — avoid toasts and dev console noise for these.
 */
export function isAbortError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }
  const { name, cause } = error as { name?: unknown; cause?: unknown };
  if (name === "AbortError") {
    return true;
  }
  if (cause !== undefined && cause !== error) {
    return isAbortError(cause);
  }
  return false;
}

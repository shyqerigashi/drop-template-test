import { type ZodType } from "zod";

/** URL / router search `sortDir` → API `sortDirection`; invalid values yield `undefined`. */
export function parseSortDirection(raw: unknown): "asc" | "desc" | undefined {
  return raw === "asc" || raw === "desc" ? raw : undefined;
}

/**
 * URL / router search `sortBy` → typed sort field for list API input.
 * Pass the matching `*ListSortBySchema` from **`~/` `*.contract.ts`** so allowed values stay aligned with the API.
 */
export function parseSortBy<T>(raw: unknown, schema: ZodType<T>): T | undefined {
  if (typeof raw !== "string") {
    return undefined;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return undefined;
  }
  const parsed = schema.safeParse(trimmed);
  return parsed.success ? parsed.data : undefined;
}

import { AxiosError } from "axios";

import { isAbortError } from "./is-abort-error";

/** Zod / oRPC-style validation issue from an API JSON body. */
export interface ApiValidationIssue {
  path?: unknown[];
  message?: unknown;
  msg?: unknown;
}

/**
 * Pull `issues` from one parsed JSON value (nested `{ data: { issues } }` or top-level `issues`).
 */
export function extractValidationIssuesFromPayload(payload: unknown): ApiValidationIssue[] {
  if (!payload || typeof payload !== "object") {
    return [];
  }
  const d = payload as Record<string, unknown>;
  const inner = d.data;
  if (inner && typeof inner === "object") {
    const { issues } = inner as Record<string, unknown>;
    if (Array.isArray(issues) && issues.length > 0) {
      return issues as ApiValidationIssue[];
    }
  }
  const { issues } = d;
  if (Array.isArray(issues) && issues.length > 0) {
    return issues as ApiValidationIssue[];
  }
  return [];
}

/**
 * First validation issue message, else RFC 7807-style `title` / `detail` / `message`.
 * For non-object payloads, non-empty trimmed strings count as a message.
 */
export function extractUserMessageFromPayload(payload: unknown): string | null {
  if (typeof payload === "string") {
    const t = payload.trim();
    return t || null;
  }
  if (!payload || typeof payload !== "object") {
    return null;
  }
  const issues = extractValidationIssuesFromPayload(payload);
  const [first] = issues;
  if (first) {
    const m = first.message ?? first.msg;
    if (typeof m === "string" && m.trim()) {
      return m.trim();
    }
  }
  const d = payload as Record<string, unknown>;
  const msg = d.title ?? d.detail ?? d.message;
  if (typeof msg === "string" && msg.trim()) {
    return msg.trim();
  }
  return null;
}

/** JSON bodies to inspect on an error object (Axios, oRPC OpenAPI client, fetch). */
function getApiErrorPayloadSurfaces(error: unknown): unknown[] {
  if (!error || typeof error !== "object") {
    return [];
  }
  const obj = error as Record<string, unknown>;

  if (error instanceof AxiosError && obj.response) {
    const { data } = obj.response as { data?: unknown };
    return [data];
  }

  return [obj.data ?? obj.body, obj];
}

/** All validation issues from nested error shapes (including `cause`). */
export function extractValidationIssuesFromError(error: unknown): ApiValidationIssue[] {
  if (isAbortError(error) || !error || typeof error !== "object") {
    return [];
  }
  for (const payload of getApiErrorPayloadSurfaces(error)) {
    const issues = extractValidationIssuesFromPayload(payload);
    if (issues.length > 0) {
      return issues;
    }
  }
  const obj = error as Record<string, unknown>;
  if (obj.cause) {
    return extractValidationIssuesFromError(obj.cause);
  }
  return [];
}

/** Extract user-facing message from various API error shapes (Axios, fetch, oRPC, RFC 7807). */
export function getMessageFromError(error: unknown): string | null {
  if (isAbortError(error)) {
    return null;
  }
  if (!error || typeof error !== "object") {
    return null;
  }
  const obj = error as Record<string, unknown>;

  for (const payload of getApiErrorPayloadSurfaces(error)) {
    const msg = extractUserMessageFromPayload(payload);
    if (msg) {
      return msg;
    }
  }

  const em = obj.message;
  if (typeof em === "string" && em.trim()) {
    const generic = /^(something went wrong|network error|failed to fetch|request failed)/i;
    if (!generic.test(em)) {
      return em.trim();
    }
  }

  if (obj.cause) {
    return getMessageFromError(obj.cause);
  }

  return null;
}

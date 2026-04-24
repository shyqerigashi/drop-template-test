import { type Updater, type VisibilityState } from "@tanstack/react-table";
import { useCallback, useEffect, useState } from "react";

function resolveUpdater<T>(prev: T, updater: Updater<T>): T {
  return typeof updater === "function" ? (updater as (p: T) => T)(prev) : updater;
}

function readVisibility(storageKey: string, fallback: VisibilityState): VisibilityState {
  if (typeof window === "undefined") {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      return fallback;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return fallback;
    }
    return { ...fallback, ...(parsed as VisibilityState) };
  } catch {
    return fallback;
  }
}

/**
 * Column visibility for TanStack Table, persisted in `localStorage`.
 * Merges stored values with `defaultVisibility` so new columns pick up defaults.
 */
export function usePersistedColumnVisibility(
  storageKey: string,
  defaultVisibility: VisibilityState
): readonly [VisibilityState, (updater: Updater<VisibilityState>) => void] {
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() =>
    readVisibility(storageKey, defaultVisibility)
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(columnVisibility));
    } catch {
      // Ignore quota / private mode
    }
  }, [storageKey, columnVisibility]);

  const onColumnVisibilityChange = useCallback((updater: Updater<VisibilityState>) => {
    setColumnVisibility((prev) => resolveUpdater(prev, updater));
  }, []);

  return [columnVisibility, onColumnVisibilityChange] as const;
}

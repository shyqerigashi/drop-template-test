import { type OnChangeFn } from "@tanstack/react-table";
import { useState } from "react";

import { type NavigateFn } from "./use-table-url-state";

interface UseTableGlobalFilterStateParams {
  search: Record<string, unknown>;
  navigate: NavigateFn;
  pageKey?: string;
  globalFilterKey?: string;
  enabled?: boolean;
  trim?: boolean;
}

export function useTableGlobalFilterState(params: UseTableGlobalFilterStateParams) {
  const {
    search,
    navigate,
    pageKey = "page",
    globalFilterKey = "filter",
    enabled = true,
    trim = true,
  } = params;

  const [globalFilter, setGlobalFilter] = useState<string | undefined>(() => {
    if (!enabled) {
      return undefined;
    }
    const raw = search[globalFilterKey];
    return typeof raw === "string" ? raw : "";
  });

  const onGlobalFilterChange: OnChangeFn<string> | undefined = enabled
    ? (updater) => {
        const next = typeof updater === "function" ? updater(globalFilter ?? "") : updater;
        const value = trim ? next.trim() : next;
        setGlobalFilter(value);
        navigate({
          search: (prev) => ({
            ...prev,
            [pageKey]: undefined,
            [globalFilterKey]: value ? value : undefined,
          }),
        });
      }
    : undefined;

  return {
    globalFilter,
    onGlobalFilterChange,
  };
}

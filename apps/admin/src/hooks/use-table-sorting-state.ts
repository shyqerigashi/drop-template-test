import { type OnChangeFn, type SortingState } from "@tanstack/react-table";
import { useMemo } from "react";

import { type NavigateFn } from "./use-table-url-state";

interface UseTableSortingStateParams {
  search: Record<string, unknown>;
  navigate: NavigateFn;
  pageKey?: string;
  sortByKey?: string;
  sortDirKey?: string;
  defaultSortBy?: string;
  defaultSortDir?: "asc" | "desc";
  validSortBy?: string[];
  enabled?: boolean;
}

export function useTableSortingState(params: UseTableSortingStateParams) {
  const {
    search,
    navigate,
    pageKey = "page",
    sortByKey = "sortBy",
    sortDirKey = "sortDir",
    defaultSortBy,
    defaultSortDir = "asc",
    validSortBy,
    enabled = true,
  } = params;

  const sorting: SortingState = useMemo(() => {
    if (!enabled || !defaultSortBy) {
      return [];
    }

    const sortByRaw = search[sortByKey];
    const sortDirRaw = search[sortDirKey];
    const hasExplicitSortBy = typeof sortByRaw === "string" && sortByRaw.trim() !== "";
    const sortBy = hasExplicitSortBy ? sortByRaw : defaultSortBy;
    const sortDir: "asc" | "desc" = hasExplicitSortBy
      ? sortDirRaw === "desc"
        ? "desc"
        : "asc"
      : defaultSortDir;
    const isValid = !validSortBy || validSortBy.includes(sortBy);

    if (!isValid) {
      return [{ desc: defaultSortDir === "desc", id: defaultSortBy }];
    }

    return [{ desc: sortDir === "desc", id: sortBy }];
  }, [defaultSortBy, defaultSortDir, search, sortByKey, sortDirKey, enabled, validSortBy]);

  const onSortingChange: OnChangeFn<SortingState> = (updater) => {
    if (!enabled || !defaultSortBy) {
      return;
    }

    const next = typeof updater === "function" ? updater(sorting) : updater;
    const [first] = next;
    const nextSortBy = first?.id ?? defaultSortBy;
    const nextSortDir = first?.desc ? "desc" : "asc";
    const isDefault = nextSortBy === defaultSortBy && nextSortDir === defaultSortDir;

    navigate({
      search: (prev) => ({
        ...prev,
        [pageKey]: undefined,
        [sortByKey]: isDefault ? undefined : nextSortBy,
        [sortDirKey]: isDefault ? undefined : nextSortDir,
      }),
    });
  };

  return {
    onSortingChange,
    sorting,
  };
}

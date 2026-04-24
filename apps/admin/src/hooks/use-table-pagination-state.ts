import { type OnChangeFn, type PaginationState } from "@tanstack/react-table";
import { useMemo } from "react";

import { type NavigateFn } from "./use-table-url-state";

interface UseTablePaginationStateParams {
  search: Record<string, unknown>;
  navigate: NavigateFn;
  pageKey?: string;
  pageSizeKey?: string;
  defaultPage?: number;
  defaultPageSize?: number;
}

export function useTablePaginationState(params: UseTablePaginationStateParams) {
  const {
    search,
    navigate,
    pageKey = "page",
    pageSizeKey = "pageSize",
    defaultPage = 1,
    defaultPageSize = 10,
  } = params;

  const pagination: PaginationState = useMemo(() => {
    const rawPage = search[pageKey];
    const rawPageSize = search[pageSizeKey];
    const pageNum = typeof rawPage === "number" ? rawPage : defaultPage;
    const pageSizeNum = typeof rawPageSize === "number" ? rawPageSize : defaultPageSize;
    return { pageIndex: Math.max(0, pageNum - 1), pageSize: pageSizeNum };
  }, [search, pageKey, pageSizeKey, defaultPage, defaultPageSize]);

  const onPaginationChange: OnChangeFn<PaginationState> = (updater) => {
    const next = typeof updater === "function" ? updater(pagination) : updater;
    const nextPage = next.pageIndex + 1;
    const nextPageSize = next.pageSize;
    navigate({
      search: (prev) => ({
        ...prev,
        [pageKey]: nextPage <= defaultPage ? undefined : nextPage,
        [pageSizeKey]: nextPageSize === defaultPageSize ? undefined : nextPageSize,
      }),
    });
  };

  const ensurePageInRange = (
    pageCount: number,
    opts: { resetTo?: "first" | "last" } = { resetTo: "first" }
  ) => {
    const currentPage = search[pageKey];
    const pageNum = typeof currentPage === "number" ? currentPage : defaultPage;
    if (pageCount > 0 && pageNum > pageCount) {
      navigate({
        replace: true,
        search: (prev) => ({
          ...prev,
          [pageKey]: opts.resetTo === "last" ? pageCount : undefined,
        }),
      });
    }
  };

  return {
    ensurePageInRange,
    onPaginationChange,
    pagination,
  };
}

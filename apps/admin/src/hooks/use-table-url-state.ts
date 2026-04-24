import {
  type ColumnFiltersState,
  type OnChangeFn,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table";
import { useEffect, useMemo, useRef, useState } from "react";

type SearchRecord = Record<string, unknown>;

export type NavigateFn = (opts: {
  search: true | SearchRecord | ((prev: SearchRecord) => Partial<SearchRecord> | SearchRecord);
  replace?: boolean;
}) => void;

interface UseTableUrlStateParams {
  search: SearchRecord;
  navigate: NavigateFn;
  pagination?: {
    pageKey?: string;
    pageSizeKey?: string;
    defaultPage?: number;
    defaultPageSize?: number;
  };
  globalFilter?: {
    enabled?: boolean;
    key?: string;
    trim?: boolean;
  };
  columnFilters?: (
    | {
        columnId: string;
        searchKey: string;
        type?: "string";
        // Optional transformers for custom types
        serialize?: (value: unknown) => unknown;
        deserialize?: (value: unknown) => unknown;
      }
    | {
        columnId: string;
        searchKey: string;
        type: "array";
        serialize?: (value: unknown) => unknown;
        deserialize?: (value: unknown) => unknown;
      }
  )[];
  /** When > 0, URL updates for `type: "string"` column filters wait until typing pauses (ms). */
  debounceStringColumnMs?: number;
  /**
   * When this value changes (e.g. active document view id), column filter state is reset from
   * `search` so URL-driven changes (view switch, back/forward) update the toolbar inputs.
   */
  columnFiltersSyncKey?: unknown;
  sorting?: {
    enabled?: boolean;
    sortByKey?: string;
    sortDirKey?: string;
    defaultSortBy?: string;
    defaultSortDir?: "asc" | "desc";
    validSortBy?: string[];
  };
}

interface UseTableUrlStateReturn {
  // Global filter
  globalFilter?: string;
  onGlobalFilterChange?: OnChangeFn<string>;
  // Column filters
  columnFilters: ColumnFiltersState;
  onColumnFiltersChange: OnChangeFn<ColumnFiltersState>;
  // Pagination
  pagination: PaginationState;
  onPaginationChange: OnChangeFn<PaginationState>;
  // Sorting
  sorting: SortingState;
  onSortingChange: OnChangeFn<SortingState>;
  // Helpers
  ensurePageInRange: (pageCount: number, opts?: { resetTo?: "first" | "last" }) => void;
}

function columnFiltersToSearchPatch(
  filters: ColumnFiltersState,
  columnFiltersCfg: NonNullable<UseTableUrlStateParams["columnFilters"]>
): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  for (const cfg of columnFiltersCfg) {
    const found = filters.find((f) => f.id === cfg.columnId);
    const serialize = cfg.serialize ?? ((v: unknown) => v);
    if (cfg.type === "string") {
      const value = typeof found?.value === "string" ? found.value : "";
      patch[cfg.searchKey] = value.trim() !== "" ? serialize(value) : undefined;
    } else {
      const value = Array.isArray(found?.value) ? (found.value as unknown[]) : [];
      patch[cfg.searchKey] = value.length > 0 ? serialize(value) : undefined;
    }
  }
  return patch;
}

function searchToColumnFilters(
  search: SearchRecord,
  columnFiltersCfg: NonNullable<UseTableUrlStateParams["columnFilters"]>
): ColumnFiltersState {
  const collected: ColumnFiltersState = [];
  for (const cfg of columnFiltersCfg) {
    const raw = search[cfg.searchKey];
    const deserialize = cfg.deserialize ?? ((v: unknown) => v);
    if (cfg.type === "string") {
      const value = (deserialize(raw) as string) ?? "";
      if (typeof value === "string" && value.trim() !== "") {
        collected.push({ id: cfg.columnId, value });
      }
    } else {
      const value = (deserialize(raw) as unknown[]) ?? [];
      if (Array.isArray(value) && value.length > 0) {
        collected.push({ id: cfg.columnId, value });
      }
    }
  }
  return collected;
}

/** Stable JSON for equality so URL sync does not set state every render when `search` is a new object reference. */
function columnFiltersStateKey(filters: ColumnFiltersState): string {
  return JSON.stringify(
    [...filters]
      .toSorted((a, b) => a.id.localeCompare(b.id))
      .map((f) => ({ id: f.id, value: f.value }))
  );
}

export function useTableUrlState(params: UseTableUrlStateParams): UseTableUrlStateReturn {
  const {
    search,
    navigate,
    pagination: paginationCfg,
    globalFilter: globalFilterCfg,
    columnFilters: columnFiltersCfg = [],
    debounceStringColumnMs = 0,
    columnFiltersSyncKey,
    sorting: sortingCfg,
  } = params;

  const pageKey = paginationCfg?.pageKey ?? "page";
  const pageSizeKey = paginationCfg?.pageSizeKey ?? "pageSize";
  const defaultPage = paginationCfg?.defaultPage ?? 1;
  const defaultPageSize = paginationCfg?.defaultPageSize ?? 10;

  const globalFilterKey = globalFilterCfg?.key ?? "filter";
  const globalFilterEnabled = globalFilterCfg?.enabled ?? true;
  const trimGlobal = globalFilterCfg?.trim ?? true;
  const sortByKey = sortingCfg?.sortByKey ?? "sortBy";
  const sortDirKey = sortingCfg?.sortDirKey ?? "sortDir";
  const sortEnabled = sortingCfg?.enabled ?? true;
  const defaultSortBy = sortingCfg?.defaultSortBy;
  const defaultSortDir = sortingCfg?.defaultSortDir ?? "asc";
  const validSortBy = sortingCfg?.validSortBy;

  const initialColumnFilters: ColumnFiltersState = useMemo(
    () => searchToColumnFilters(search, columnFiltersCfg),
    [columnFiltersCfg, search]
  );

  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>(initialColumnFilters);
  const columnFilterDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevColumnFiltersSyncKey = useRef<unknown>(undefined);

  // Drop pending string-filter debounce when the hook unmounts.
  useEffect(
    () => () => {
      if (columnFilterDebounceRef.current) {
        clearTimeout(columnFilterDebounceRef.current);
      }
    },
    []
  );

  // Mirror route `search` into column filter UI (links, in-app navigation, back/forward).
  // Uses a value compare before setState so a new `search` object reference alone does not loop renders.
  useEffect(() => {
    if (columnFiltersCfg.length === 0) {
      return;
    }
    setColumnFilters((prev) => {
      const next = searchToColumnFilters(search, columnFiltersCfg);
      return columnFiltersStateKey(prev) === columnFiltersStateKey(next) ? prev : next;
    });
    if (columnFilterDebounceRef.current) {
      clearTimeout(columnFilterDebounceRef.current);
      columnFilterDebounceRef.current = null;
    }
  }, [columnFiltersCfg, search]);

  // When `columnFiltersSyncKey` is set (e.g. active folder / sheet entity), re-apply `search` on key change.
  // Covers context switches where filter-related URL keys are unchanged but in-memory filter state should reset.
  // If the param is omitted, this effect no-ops immediately.
  useEffect(() => {
    if (columnFiltersSyncKey === undefined) {
      return;
    }
    if (prevColumnFiltersSyncKey.current === columnFiltersSyncKey) {
      return;
    }
    prevColumnFiltersSyncKey.current = columnFiltersSyncKey;
    setColumnFilters((prev) => {
      const next = searchToColumnFilters(search, columnFiltersCfg);
      return columnFiltersStateKey(prev) === columnFiltersStateKey(next) ? prev : next;
    });
    if (columnFilterDebounceRef.current) {
      clearTimeout(columnFilterDebounceRef.current);
      columnFilterDebounceRef.current = null;
    }
  }, [columnFiltersCfg, columnFiltersSyncKey, search]);

  const pagination: PaginationState = useMemo(() => {
    const rawPage = search[pageKey];
    const rawPageSize = search[pageSizeKey];
    const pageNum = typeof rawPage === "number" ? rawPage : defaultPage;
    const pageSizeNum = typeof rawPageSize === "number" ? rawPageSize : defaultPageSize;
    return { pageIndex: Math.max(0, pageNum - 1), pageSize: pageSizeNum };
  }, [search, pageKey, pageSizeKey, defaultPage, defaultPageSize]);

  const sorting: SortingState = useMemo(() => {
    if (!sortEnabled || !defaultSortBy) {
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
  }, [defaultSortBy, defaultSortDir, search, sortByKey, sortDirKey, sortEnabled, validSortBy]);

  const onSortingChange: OnChangeFn<SortingState> = (updater) => {
    if (!sortEnabled || !defaultSortBy) {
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

  const [globalFilter, setGlobalFilter] = useState<string | undefined>(() => {
    if (!globalFilterEnabled) {
      return undefined;
    }
    const raw = search[globalFilterKey];
    return typeof raw === "string" ? raw : "";
  });

  const onGlobalFilterChange: OnChangeFn<string> | undefined = globalFilterEnabled
    ? (updater) => {
        const next = typeof updater === "function" ? updater(globalFilter ?? "") : updater;
        const value = trimGlobal ? next.trim() : next;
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

  const onColumnFiltersChange: OnChangeFn<ColumnFiltersState> = (updater) => {
    const next = typeof updater === "function" ? updater(columnFilters) : updater;
    const prev = columnFilters;
    setColumnFilters(next);

    if (columnFilterDebounceRef.current) {
      clearTimeout(columnFilterDebounceRef.current);
      columnFilterDebounceRef.current = null;
    }

    const applySearchPatch = (filters: ColumnFiltersState) => {
      const patch = columnFiltersToSearchPatch(filters, columnFiltersCfg);
      navigate({
        search: (p) => ({
          ...p,
          [pageKey]: undefined,
          ...patch,
        }),
      });
    };

    let arrayColumnChanged = false;
    let stringColumnChanged = false;
    let stringCleared = false;

    for (const cfg of columnFiltersCfg) {
      const oldF = prev.find((f) => f.id === cfg.columnId);
      const newF = next.find((f) => f.id === cfg.columnId);
      if (cfg.type === "string") {
        const oldV = typeof oldF?.value === "string" ? oldF.value : "";
        const newV = typeof newF?.value === "string" ? newF.value : "";
        if (oldV !== newV) {
          stringColumnChanged = true;
          if (newV.trim() === "") {
            stringCleared = true;
          }
        }
      } else {
        const oldA = JSON.stringify(Array.isArray(oldF?.value) ? oldF.value : []);
        const newA = JSON.stringify(Array.isArray(newF?.value) ? newF.value : []);
        if (oldA !== newA) {
          arrayColumnChanged = true;
        }
      }
    }

    const shouldDebounce =
      debounceStringColumnMs > 0 && stringColumnChanged && !arrayColumnChanged && !stringCleared;

    if (shouldDebounce) {
      columnFilterDebounceRef.current = setTimeout(() => {
        columnFilterDebounceRef.current = null;
        applySearchPatch(next);
      }, debounceStringColumnMs);
      return;
    }

    applySearchPatch(next);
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
    columnFilters,
    ensurePageInRange,
    globalFilter: globalFilterEnabled ? (globalFilter ?? "") : undefined,
    onColumnFiltersChange,
    onGlobalFilterChange,
    onPaginationChange,
    onSortingChange,
    pagination,
    sorting,
  };
}

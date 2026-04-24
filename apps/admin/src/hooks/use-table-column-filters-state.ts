import { type ColumnFiltersState, type OnChangeFn } from "@tanstack/react-table";
import { useEffect, useMemo, useRef, useState } from "react";

import { type NavigateFn } from "./use-table-url-state";

interface ColumnFilterConfig {
  columnId: string;
  searchKey: string;
  type?: "string" | "array";
  serialize?: (value: unknown) => unknown;
  deserialize?: (value: unknown) => unknown;
}

interface UseTableColumnFiltersStateParams {
  search: Record<string, unknown>;
  navigate: NavigateFn;
  pageKey?: string;
  columnFiltersCfg: ColumnFilterConfig[];
  debounceStringColumnMs?: number;
  columnFiltersSyncKey?: unknown;
}

function columnFiltersToSearchPatch(
  filters: ColumnFiltersState,
  columnFiltersCfg: ColumnFilterConfig[]
): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  for (const cfg of columnFiltersCfg) {
    const found = filters.find((f) => f.id === cfg.columnId);
    const serialize = cfg.serialize ?? ((v: unknown) => v);
    if (cfg.type === "string" || !cfg.type) {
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
  search: Record<string, unknown>,
  columnFiltersCfg: ColumnFilterConfig[]
): ColumnFiltersState {
  const collected: ColumnFiltersState = [];
  for (const cfg of columnFiltersCfg) {
    const raw = search[cfg.searchKey];
    const deserialize = cfg.deserialize ?? ((v: unknown) => v);
    if (cfg.type === "string" || !cfg.type) {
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

export function useTableColumnFiltersState(params: UseTableColumnFiltersStateParams) {
  const {
    search,
    navigate,
    pageKey = "page",
    columnFiltersCfg,
    debounceStringColumnMs = 0,
    columnFiltersSyncKey,
  } = params;

  const initialColumnFilters: ColumnFiltersState = useMemo(
    () => searchToColumnFilters(search, columnFiltersCfg),
    [columnFiltersCfg, search]
  );

  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>(initialColumnFilters);
  const columnFilterDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevColumnFiltersSyncKey = useRef<unknown>(undefined);

  /** Keeps toolbar facet state in sync with the URL (back/forward, shared links). */
  const columnFilterUrlSignature = useMemo(
    () =>
      columnFiltersCfg
        .map((c) => {
          const raw = search[c.searchKey];
          if (raw === undefined || raw === null) {
            return "";
          }
          return typeof raw === "string" ? raw : JSON.stringify(raw);
        })
        .join("\0"),
    [columnFiltersCfg, search]
  );

  useEffect(
    () => () => {
      if (columnFilterDebounceRef.current) {
        clearTimeout(columnFilterDebounceRef.current);
      }
    },
    []
  );

  useEffect(() => {
    if (columnFiltersCfg.length === 0) {
      return;
    }
    setColumnFilters(searchToColumnFilters(search, columnFiltersCfg));
    if (columnFilterDebounceRef.current) {
      clearTimeout(columnFilterDebounceRef.current);
      columnFilterDebounceRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync when URL-derived signature changes; `search` identity is often unstable.
  }, [columnFilterUrlSignature]);

  useEffect(() => {
    if (columnFiltersSyncKey === undefined) {
      return;
    }
    if (prevColumnFiltersSyncKey.current === columnFiltersSyncKey) {
      return;
    }
    prevColumnFiltersSyncKey.current = columnFiltersSyncKey;
    setColumnFilters(searchToColumnFilters(search, columnFiltersCfg));
    if (columnFilterDebounceRef.current) {
      clearTimeout(columnFilterDebounceRef.current);
      columnFilterDebounceRef.current = null;
    }
  }, [columnFiltersCfg, columnFiltersSyncKey, search]);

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
      if (cfg.type === "string" || !cfg.type) {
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

  return {
    columnFilters,
    onColumnFiltersChange,
  };
}

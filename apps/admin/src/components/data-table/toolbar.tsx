import { Cross2Icon } from "@radix-ui/react-icons";
import { type Table } from "@tanstack/react-table";
import { type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { DataTableFacetedFilter } from "./faceted-filter";
import { DataTableViewOptions } from "./view-options";

interface DataTableToolbarProps<TData> {
  table: Table<TData>;
  searchPlaceholder?: string;
  searchKey?: string;
  extraFilters?: ReactNode;
  hasExternalFilters?: boolean;
  onResetExternalFilters?: () => void;
  filters?: {
    columnId: string;
    title: string;
    options: {
      label: string;
      value: string;
      icon?: React.ComponentType<{ className?: string }>;
    }[];
  }[];
}

export function DataTableToolbar<TData>({
  table,
  searchPlaceholder = "Filter...",
  searchKey,
  extraFilters,
  hasExternalFilters = false,
  onResetExternalFilters,
  filters = [],
}: DataTableToolbarProps<TData>) {
  const isFiltered =
    hasExternalFilters ||
    table.getState().columnFilters.length > 0 ||
    table.getState().globalFilter;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2" role="toolbar">
      <div className="flex min-w-0 flex-1 flex-col-reverse flex-wrap items-start gap-2 sm:flex-row sm:items-center">
        {searchKey ? (
          <Input
            placeholder={searchPlaceholder}
            value={(table.getColumn(searchKey)?.getFilterValue() as string) ?? ""}
            onChange={(event) => table.getColumn(searchKey)?.setFilterValue(event.target.value)}
            className="h-8 w-[150px] shrink-0 lg:w-[250px]"
          />
        ) : (
          <Input
            placeholder={searchPlaceholder}
            value={table.getState().globalFilter ?? ""}
            onChange={(event) => table.setGlobalFilter(event.target.value)}
            className="h-8 w-[150px] shrink-0 lg:w-[250px]"
          />
        )}
        <div className="flex w-full flex-wrap gap-2 sm:min-w-0 sm:flex-1">
          {filters.map((filter) => {
            const column = table.getColumn(filter.columnId);
            if (!column) {
              return null;
            }
            return (
              <DataTableFacetedFilter
                key={filter.columnId}
                column={column}
                title={filter.title}
                options={filter.options}
              />
            );
          })}
          {extraFilters}
        </div>
        {isFiltered && (
          <Button
            variant="ghost"
            onClick={() => {
              table.resetColumnFilters();
              table.setGlobalFilter("");
              onResetExternalFilters?.();
            }}
            className="h-8 shrink-0 px-2 lg:px-3"
          >
            Reset
            <Cross2Icon className="ms-2 h-4 w-4" />
          </Button>
        )}
      </div>
      <DataTableViewOptions table={table} />
    </div>
  );
}

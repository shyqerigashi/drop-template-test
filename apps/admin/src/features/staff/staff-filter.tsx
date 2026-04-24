import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";

import { DataTableAutocompleteFilter } from "@/components/data-table";
import { orpc } from "@/lib/api/orpc";
import { parseActorParam } from "@/lib/utils/actor";
import {
  type StaffListLabelsLabels,
  type StaffListLabelsList,
  type StaffListLabelsValues,
} from "~/modules/staff/staff.models";

export interface StaffFilterProps {
  enabled?: boolean;
  /** Map API option **`value`** to stored filter string (default: **`staff|<id>`** when **`values`** is **`id`**). */
  formatValue?: (rawValue: string) => string;
  labels: StaffListLabelsLabels;
  list: StaffListLabelsList;
  onValueChange: (value: string | undefined) => void;
  searchPlaceholder?: string;
  title: string;
  /** Stored filter value (e.g. **`staff|…`**). */
  value?: string;
  values: StaffListLabelsValues;
}

/**
 * Staff autocomplete backed by **`staff.listStaffLabels`**. For typed **`staff|<id>`** URL filters, use **`ActorFilter`**.
 */
export function StaffFilter({
  enabled = true,
  formatValue = (v) => `staff|${v}`,
  labels,
  list,
  onValueChange,
  searchPlaceholder,
  title,
  value: storedValue,
  values,
}: StaffFilterProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const { data, isPending } = useQuery({
    ...orpc.staff.listStaffLabels.queryOptions({
      input: {
        labels,
        limit: 50,
        list,
        q: searchQuery.trim() || undefined,
        values,
      },
    }),
    enabled,
  });

  const onSearchChange = useCallback((q: string) => {
    setSearchQuery(q);
  }, []);

  const options = data?.items ?? [];

  const selectedRaw = useMemo(() => {
    if (!storedValue?.trim()) {
      return undefined;
    }
    const p = parseActorParam(storedValue);
    return p.actorType === "staff" ? p.actorId : undefined;
  }, [storedValue]);

  const handleValueChange = useCallback(
    (raw: string | undefined) => {
      if (raw === undefined) {
        onValueChange(undefined);
        return;
      }
      onValueChange(formatValue(raw));
    },
    [formatValue, onValueChange]
  );

  return (
    <DataTableAutocompleteFilter
      emptyMessage="No matching staff."
      isLoading={isPending}
      onSearchChange={onSearchChange}
      onValueChange={handleValueChange}
      options={options}
      searchPlaceholder={searchPlaceholder}
      title={title}
      value={selectedRaw}
    />
  );
}

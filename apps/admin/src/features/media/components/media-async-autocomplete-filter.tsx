import { useQuery } from "@tanstack/react-query";
import { useCallback, useState } from "react";

import { DataTableAutocompleteFilter } from "@/components/data-table";
import { orpc } from "@/lib/api/orpc";
import { type MediaListLabelsField } from "~/common/storage/media/media.models";

export interface MediaAsyncAutocompleteFilterProps {
  enabled?: boolean;
  field: MediaListLabelsField;
  onValueChange: (value: string | undefined) => void;
  searchPlaceholder?: string;
  title: string;
  value?: string;
}

/** Autocomplete filter backed by **`media.listLabels`** (distinct MIME / resource type / provider). */
export function MediaAsyncAutocompleteFilter({
  enabled = true,
  field,
  onValueChange,
  searchPlaceholder,
  title,
  value,
}: MediaAsyncAutocompleteFilterProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const { data, isPending } = useQuery({
    ...orpc.media.listLabels.queryOptions({
      input: {
        field,
        limit: 50,
        q: searchQuery.trim() || undefined,
      },
    }),
    enabled,
  });

  const onSearchChange = useCallback((q: string) => {
    setSearchQuery(q);
  }, []);

  return (
    <DataTableAutocompleteFilter
      emptyMessage="No matches."
      isLoading={isPending}
      onSearchChange={onSearchChange}
      onValueChange={onValueChange}
      options={data?.items ?? []}
      searchPlaceholder={searchPlaceholder}
      title={title}
      value={value}
    />
  );
}

import { useQuery } from "@tanstack/react-query";

import { DataTableListFilter } from "@/components/data-table";
import { orpc } from "@/lib/api/orpc";

export interface MediaProviderFilterProps {
  enabled?: boolean;
  onValueChange: (value: string | undefined) => void;
  value?: string;
}

/** Registered providers only (no search). */
export function MediaProviderFilter({
  enabled = true,
  onValueChange,
  value,
}: MediaProviderFilterProps) {
  const { data, isPending } = useQuery({
    ...orpc.media.listLabels.queryOptions({
      input: {
        field: "provider",
        limit: 50,
      },
    }),
    enabled,
  });

  return (
    <DataTableListFilter
      emptyMessage="No providers."
      isLoading={isPending}
      onValueChange={onValueChange}
      options={data?.items ?? []}
      title="Provider"
      value={value}
    />
  );
}

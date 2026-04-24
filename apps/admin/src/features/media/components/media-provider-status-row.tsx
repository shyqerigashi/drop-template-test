import { useQuery } from "@tanstack/react-query";

import { ProviderStatusRow } from "@/components/provider-status/provider-status-row";
import { orpc } from "@/lib/api/orpc";

export interface MediaProviderStatusRowProps {
  enabled: boolean;
}

export function MediaProviderStatusRow({ enabled }: MediaProviderStatusRowProps) {
  const { data, isPending } = useQuery({
    ...orpc.storage.listStatuses.queryOptions({ input: {} }),
    enabled,
  });

  return (
    <ProviderStatusRow
      domainLabel="Media"
      isPending={isPending}
      providers={data?.providers ?? []}
    />
  );
}

import { useQuery } from "@tanstack/react-query";

import { ProviderStatusRow } from "@/components/provider-status/provider-status-row";
import { orpc } from "@/lib/api/orpc";

export interface EmailProviderStatusRowProps {
  enabled: boolean;
}

export function EmailProviderStatusRow({ enabled }: EmailProviderStatusRowProps) {
  const { data, isPending } = useQuery({
    ...orpc.emails.listEmailProviders.queryOptions({ input: {} }),
    enabled,
  });

  const providers =
    data?.map((p) => ({
      label: p.label,
      slug: p.id,
      status: p.status,
    })) ?? [];

  return <ProviderStatusRow domainLabel="Email" isPending={isPending} providers={providers} />;
}

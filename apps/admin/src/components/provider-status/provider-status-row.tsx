import { useCallback, useState } from "react";

import { type ProviderStatus } from "~/common/utils/provider-status.models";

import { ProviderStatusDetailSheet } from "./provider-status-detail-sheet";
import { ProviderStatusTriggerButton } from "./provider-status-trigger-button";

/** One backend in a provider-status list (media, email, …). */
export interface ProviderStatusRowItem {
  label: string;
  slug: string;
  status: ProviderStatus;
}

export interface ProviderStatusRowProps {
  /** Shown in the detail sheet description (e.g. `Media`, `Email`). */
  domainLabel: string;
  isPending?: boolean;
  providers: readonly ProviderStatusRowItem[];
}

/**
 * Toolbar row: one status trigger per provider; opens a shared detail sheet. Data is loaded by the parent (any query).
 */
export function ProviderStatusRow({ domainLabel, isPending, providers }: ProviderStatusRowProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [active, setActive] = useState<ProviderStatusRowItem | null>(null);

  const openDetail = useCallback((row: ProviderStatusRowItem) => {
    setActive(row);
    setSheetOpen(true);
  }, []);

  const onSheetOpenChange = useCallback((open: boolean) => {
    setSheetOpen(open);
    if (!open) {
      setActive(null);
    }
  }, []);

  if (isPending) {
    return (
      <span className="text-muted-foreground inline-flex min-h-9 items-center text-sm">
        Loading…
      </span>
    );
  }

  return (
    <>
      {providers.map((p) => (
        <ProviderStatusTriggerButton
          health={p.status.ok}
          key={p.slug}
          label={p.label}
          onClick={() => openDetail(p)}
        />
      ))}
      <ProviderStatusDetailSheet
        domainLabel={domainLabel}
        onOpenChange={onSheetOpenChange}
        open={sheetOpen}
        slug={active?.slug ?? ""}
        status={active?.status ?? null}
        title={active?.label ?? "Provider"}
      />
    </>
  );
}

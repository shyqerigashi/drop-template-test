import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import { type ProviderHealthState } from "~/common/utils/provider-status.models";

import {
  providerHealthIndicatorClass,
  providerHealthLabel,
  providerHealthOutlineRingClass,
} from "./provider-health-styles";

export interface ProviderStatusTriggerButtonProps {
  className?: string;
  health: ProviderHealthState;
  /** Shown beside the indicator (e.g. provider label or short name). */
  label: string;
  onClick: () => void;
}

/**
 * Compact outline control for a single provider’s health: colored dot + label, opens details elsewhere.
 */
export function ProviderStatusTriggerButton({
  className,
  health,
  label,
  onClick,
}: ProviderStatusTriggerButtonProps) {
  const statusLabel = providerHealthLabel(health);
  return (
    <Button
      className={cn(
        "h-9 gap-2 ring-1 ring-inset",
        providerHealthOutlineRingClass(health),
        className
      )}
      onClick={onClick}
      size="sm"
      type="button"
      variant="outline"
      aria-label={`${label}: ${statusLabel}`}
    >
      <span
        className={cn("size-2 shrink-0 rounded-full", providerHealthIndicatorClass(health))}
        aria-hidden
      />
      <span className="max-w-[10rem] truncate">{label}</span>
    </Button>
  );
}

import { cn } from "@/lib/utils/cn";
import { type ProviderHealthState } from "~/common/utils/provider-status.models";

/** Solid indicator (e.g. dot) for toolbar / compact rows. */
export function providerHealthIndicatorClass(ok: ProviderHealthState): string {
  switch (ok) {
    case "disabled": {
      return "bg-muted-foreground/50";
    }
    case "ok": {
      return "bg-emerald-500";
    }
    case "warning": {
      return "bg-amber-500";
    }
    case "error": {
      return "bg-destructive";
    }
    default: {
      const _exhaustive: never = ok;
      return _exhaustive;
    }
  }
}

/** Subtle outline button ring tint matching health (pairs with `variant="outline"`). */
export function providerHealthOutlineRingClass(ok: ProviderHealthState): string {
  switch (ok) {
    case "disabled": {
      return "ring-muted-foreground/30 hover:ring-muted-foreground/45";
    }
    case "ok": {
      return "ring-emerald-500/35 hover:ring-emerald-500/50";
    }
    case "warning": {
      return "ring-amber-500/40 hover:ring-amber-500/55";
    }
    case "error": {
      return "ring-destructive/40 hover:ring-destructive/55";
    }
    default: {
      const _exhaustive: never = ok;
      return _exhaustive;
    }
  }
}

export function providerHealthLabel(ok: ProviderHealthState): string {
  switch (ok) {
    case "disabled": {
      return "Disabled";
    }
    case "ok": {
      return "Healthy";
    }
    case "warning": {
      return "Degraded";
    }
    case "error": {
      return "Error";
    }
    default: {
      const _exhaustive: never = ok;
      return _exhaustive;
    }
  }
}

export function providerHealthSheetAccentClass(ok: ProviderHealthState): string {
  return cn("border-s-4 ps-4", {
    "border-s-amber-500": ok === "warning",
    "border-s-destructive": ok === "error",
    "border-s-emerald-500": ok === "ok",
    "border-s-muted-foreground/60": ok === "disabled",
  });
}

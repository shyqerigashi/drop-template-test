import { Fragment } from "react";

import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format-date-time";
import { type ProviderStatus } from "~/common/utils/provider-status.models";

import { providerHealthLabel, providerHealthSheetAccentClass } from "./provider-health-styles";

function detailGrid() {
  return "grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-sm sm:grid-cols-[minmax(0,8rem)_minmax(0,1fr)]";
}

export interface ProviderStatusDetailSheetProps {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  /** Optional domain prefix in the description (e.g. `Media`). */
  domainLabel?: string;
  slug: string;
  status: ProviderStatus | null;
  title: string;
}

/**
 * Read-only drawer for a single {@link ProviderStatus} payload (details grid + message).
 */
export function ProviderStatusDetailSheet({
  domainLabel,
  onOpenChange,
  open,
  slug,
  status,
  title,
}: ProviderStatusDetailSheetProps) {
  const health = status?.ok;
  const summary = health != null ? providerHealthLabel(health) : "—";

  return (
    <Sheet onOpenChange={onOpenChange} open={open}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <SheetHeader className="space-y-3 border-b px-6 py-5 pe-14 text-left">
          <div className="min-w-0 space-y-1 pr-2">
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription>
              {domainLabel ? (
                <span>
                  {domainLabel} · <span className="font-mono text-xs break-all">{slug}</span>
                </span>
              ) : (
                <span className="font-mono text-xs break-all">{slug}</span>
              )}
            </SheetDescription>
          </div>
        </SheetHeader>
        <ScrollArea className="min-h-0 flex-1">
          <div className="space-y-6 px-6 py-5 pr-8">
            {!status ? (
              <p className="text-muted-foreground text-sm">Loading…</p>
            ) : (
              <>
                <section
                  className={cn(
                    "space-y-2",
                    health != null && providerHealthSheetAccentClass(health)
                  )}
                >
                  <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                    Status
                  </h3>
                  <p className="text-foreground text-sm font-medium">{summary}</p>
                  {status.message ? (
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {status.message}
                    </p>
                  ) : null}
                  <p className="text-muted-foreground text-xs">
                    Checked {formatDateTime(status.checkedAt)}
                  </p>
                </section>

                <Separator />

                <section className="space-y-3">
                  <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                    Details
                  </h3>
                  <dl className={detailGrid()}>
                    {status.details.map((row) => (
                      <Fragment key={row.key}>
                        <dt className="text-muted-foreground">{row.label}</dt>
                        <dd className="break-all">{row.value}</dd>
                      </Fragment>
                    ))}
                  </dl>
                </section>
              </>
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}

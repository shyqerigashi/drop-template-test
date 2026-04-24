import { CalendarIcon } from "@radix-ui/react-icons";
import { format } from "date-fns";
import { useEffect, useMemo, useState } from "react";
import { type DateRange } from "react-day-picker";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { type NavigateFn } from "@/hooks/use-table-url-state";
import { cn } from "@/lib/utils/cn";

export interface DataTableTimeRangeFilterProps {
  from?: string;
  /** URL search key for range start (**ISO-8601** string). */
  fromSearchKey?: string;
  navigate: NavigateFn;
  /** URL search key cleared when the range changes (pagination reset). Default **`page`**. */
  pageSearchKey?: string;
  to?: string;
  /** URL search key for range end (**ISO-8601** string). */
  toSearchKey?: string;
  /** Trigger label. Default **`Time range`**. */
  title?: string;
}

function parseIsoDate(iso: string | undefined): Date | undefined {
  if (!iso?.trim()) {
    return undefined;
  }
  const d = new Date(iso.trim());
  return Number.isNaN(d.getTime()) ? undefined : d;
}

/** Local calendar date (strip time) for range UI. */
function toLocalCalendarDate(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function startOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

function endOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
}

function addLocalDays(base: Date, days: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}

function startOfWeekLocal(d: Date): Date {
  const start = startOfLocalDay(d);
  const day = start.getDay();
  const deltaFromMonday = (day + 6) % 7;
  start.setDate(start.getDate() - deltaFromMonday);
  return start;
}

function endOfWeekLocal(d: Date): Date {
  const start = startOfWeekLocal(d);
  const end = addLocalDays(start, 6);
  end.setHours(23, 59, 59, 999);
  return end;
}

function startOfMonthLocal(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
}

function endOfMonthLocal(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
}

const DEFAULT_PRESETS = [
  {
    getRange: (anchor: Date) => {
      const target = new Date(anchor.getFullYear(), anchor.getMonth() - 1, 1);
      return {
        from: startOfMonthLocal(target).toISOString(),
        to: endOfMonthLocal(target).toISOString(),
      };
    },
    id: "last-month" as const,
    label: "< month",
  },
  {
    getRange: (anchor: Date) => {
      const target = addLocalDays(anchor, -7);
      return {
        from: startOfWeekLocal(target).toISOString(),
        to: endOfWeekLocal(target).toISOString(),
      };
    },
    id: "last-week" as const,
    label: "< week",
  },
  {
    getRange: (anchor: Date) => {
      const target = addLocalDays(anchor, -1);
      return {
        from: startOfLocalDay(target).toISOString(),
        to: endOfLocalDay(target).toISOString(),
      };
    },
    id: "yesterday" as const,
    label: "< day",
  },
  {
    getRange: () => ({
      from: startOfLocalDay(new Date()).toISOString(),
      to: endOfLocalDay(new Date()).toISOString(),
    }),
    id: "today" as const,
    label: "today",
  },
  {
    getRange: (anchor: Date) => {
      const target = addLocalDays(anchor, 1);
      return {
        from: startOfLocalDay(target).toISOString(),
        to: endOfLocalDay(target).toISOString(),
      };
    },
    id: "tomorrow" as const,
    label: "day >",
  },
  {
    getRange: (anchor: Date) => {
      const target = addLocalDays(anchor, 7);
      return {
        from: startOfWeekLocal(target).toISOString(),
        to: endOfWeekLocal(target).toISOString(),
      };
    },
    id: "next-week" as const,
    label: "week >",
  },
  {
    getRange: (anchor: Date) => {
      const target = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1);
      return {
        from: startOfMonthLocal(target).toISOString(),
        to: endOfMonthLocal(target).toISOString(),
      };
    },
    id: "next-month" as const,
    label: "month >",
  },
] as const;

export function DataTableTimeRangeFilter({
  from,
  fromSearchKey = "from",
  navigate,
  pageSearchKey = "page",
  to,
  toSearchKey = "to",
  title = "Time range",
}: DataTableTimeRangeFilterProps) {
  const [open, setOpen] = useState(false);
  const [rangeDraft, setRangeDraft] = useState<DateRange | undefined>();

  useEffect(() => {
    if (!open) {
      return;
    }
    const fromD = parseIsoDate(from);
    const toD = parseIsoDate(to);
    setRangeDraft({
      from: fromD ? toLocalCalendarDate(fromD) : undefined,
      to: toD ? toLocalCalendarDate(toD) : undefined,
    });
  }, [open, from, to]);

  const isActive = Boolean(from?.trim() || to?.trim());
  const anchorDate = useMemo(() => {
    const parsed = parseIsoDate(from);
    return parsed ? toLocalCalendarDate(parsed) : toLocalCalendarDate(new Date());
  }, [from]);

  const summary = useMemo(() => {
    const fromD = parseIsoDate(from);
    const toD = parseIsoDate(to);
    if (!fromD && !toD) {
      return null;
    }
    if (fromD && toD) {
      return `${format(fromD, "PP")} — ${format(toD, "PP")}`;
    }
    if (fromD) {
      return `From ${format(fromD, "PP")}`;
    }
    return `Until ${format(toD!, "PP")}`;
  }, [from, to]);

  const applyRange = (nextFrom?: string, nextTo?: string, options?: { close?: boolean }) => {
    const shouldClose = options?.close ?? true;
    navigate({
      search: (prev) => ({
        ...prev,
        [fromSearchKey]: nextFrom?.trim() ? nextFrom : undefined,
        [pageSearchKey]: undefined,
        [toSearchKey]: nextTo?.trim() ? nextTo : undefined,
      }),
    });
    if (shouldClose) {
      setOpen(false);
    }
  };

  const applyCalendarRange = () => {
    if (!rangeDraft?.from || !rangeDraft?.to) {
      return;
    }
    applyRange(
      startOfLocalDay(rangeDraft.from).toISOString(),
      endOfLocalDay(rangeDraft.to).toISOString()
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn("h-8 border-dashed", !isActive && "text-muted-foreground")}
        >
          <CalendarIcon className="size-4" />
          {title}
          {summary ? (
            <>
              <Separator orientation="vertical" className="mx-2 h-4" />
              <Badge
                variant="secondary"
                className="max-w-[240px] truncate rounded-sm px-1 font-normal"
              >
                {summary}
              </Badge>
            </>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <div className="flex flex-col gap-2 p-3">
          <div className="grid w-full grid-cols-7 gap-1">
            {DEFAULT_PRESETS.map((p) => (
              <Button
                key={p.id}
                className="h-8 w-full px-2 font-normal"
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const r = p.getRange(anchorDate);
                  const fromDate = parseIsoDate(r.from);
                  const toDate = parseIsoDate(r.to);
                  setRangeDraft({
                    from: fromDate ? toLocalCalendarDate(fromDate) : undefined,
                    to: toDate ? toLocalCalendarDate(toDate) : undefined,
                  });
                  applyRange(r.from, r.to, { close: false });
                }}
              >
                {p.label}
              </Button>
            ))}
          </div>
          <Separator />
          <Calendar
            captionLayout="dropdown"
            defaultMonth={rangeDraft?.from ?? rangeDraft?.to ?? new Date()}
            mode="range"
            numberOfMonths={2}
            selected={rangeDraft}
            onSelect={setRangeDraft}
          />
          <div className="flex items-center justify-between gap-2 border-t px-3 py-2">
            <Button
              className="h-8"
              size="sm"
              type="button"
              variant="ghost"
              onClick={() => applyRange(undefined, undefined, { close: false })}
            >
              Clear
            </Button>
            <div className="flex items-center gap-2">
              <Button
                className="h-8"
                size="sm"
                type="button"
                variant="ghost"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button
                className="h-8"
                disabled={!rangeDraft?.from || !rangeDraft?.to}
                size="sm"
                type="button"
                onClick={() => applyCalendarRange()}
              >
                Apply range
              </Button>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

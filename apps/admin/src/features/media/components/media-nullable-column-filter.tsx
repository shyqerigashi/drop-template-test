import { CheckIcon } from "@radix-ui/react-icons";
import { ListFilterPlus } from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils/cn";
import { type MediaNullableColumnFilter } from "~/common/storage/media/media.models";

export interface MediaNullableColumnFilterProps {
  className?: string;
  /** Shown for the default row (URL param omitted). */
  defaultLabel: string;
  onChange: (value: MediaNullableColumnFilter | undefined) => void;
  title: string;
  value: MediaNullableColumnFilter | undefined;
}

function badgeLabel(value: MediaNullableColumnFilter | undefined): string {
  if (value === "is_null") {
    return "Null";
  }
  if (value === "is_not_null") {
    return "Not null";
  }
  return "";
}

export function MediaNullableColumnFilter({
  className,
  defaultLabel,
  onChange,
  title,
  value,
}: MediaNullableColumnFilterProps) {
  const [open, setOpen] = useState(false);
  const badge = useMemo(() => badgeLabel(value), [value]);

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>
        <Button
          aria-label={`${title} filter`}
          className={cn("h-8 border-dashed", className)}
          size="sm"
          type="button"
          variant="outline"
        >
          <ListFilterPlus className="size-4" />
          <span className="inline">{title}</span>
          {badge ? (
            <>
              <Separator className="mx-2 h-4" orientation="vertical" />
              <Badge className="rounded-sm px-1 font-normal" variant="secondary">
                {badge}
              </Badge>
            </>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[280px] p-0">
        <Command shouldFilter={false}>
          <CommandList>
            <CommandGroup>
              <CommandItem
                className="cursor-pointer"
                onPointerDown={(e) => {
                  e.preventDefault();
                }}
                onSelect={() => {
                  onChange(undefined);
                  setOpen(false);
                }}
                value="__default__"
              >
                <div
                  className={cn(
                    "flex size-4 items-center justify-center rounded-sm border border-primary",
                    value === undefined
                      ? "bg-primary text-primary-foreground"
                      : "opacity-50 [&_svg]:invisible"
                  )}
                >
                  <CheckIcon className="size-4 text-background" />
                </div>
                <span>{defaultLabel}</span>
              </CommandItem>
              <CommandItem
                className="cursor-pointer"
                onPointerDown={(e) => {
                  e.preventDefault();
                }}
                onSelect={() => {
                  onChange(value === "is_null" ? undefined : "is_null");
                  setOpen(false);
                }}
                value="is_null"
              >
                <div
                  className={cn(
                    "flex size-4 items-center justify-center rounded-sm border border-primary",
                    value === "is_null"
                      ? "bg-primary text-primary-foreground"
                      : "opacity-50 [&_svg]:invisible"
                  )}
                >
                  <CheckIcon className="size-4 text-background" />
                </div>
                <span>Null</span>
              </CommandItem>
              <CommandItem
                className="cursor-pointer"
                onPointerDown={(e) => {
                  e.preventDefault();
                }}
                onSelect={() => {
                  onChange(value === "is_not_null" ? undefined : "is_not_null");
                  setOpen(false);
                }}
                value="is_not_null"
              >
                <div
                  className={cn(
                    "flex size-4 items-center justify-center rounded-sm border border-primary",
                    value === "is_not_null"
                      ? "bg-primary text-primary-foreground"
                      : "opacity-50 [&_svg]:invisible"
                  )}
                >
                  <CheckIcon className="size-4 text-background" />
                </div>
                <span>Not null</span>
              </CommandItem>
            </CommandGroup>
            {value ? (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    className="cursor-pointer justify-center text-center"
                    onPointerDown={(e) => {
                      e.preventDefault();
                    }}
                    onSelect={() => {
                      onChange(undefined);
                      setOpen(false);
                    }}
                  >
                    Clear filter
                  </CommandItem>
                </CommandGroup>
              </>
            ) : null}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

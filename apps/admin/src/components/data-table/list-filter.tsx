import { CheckIcon } from "@radix-ui/react-icons";
import { ListFilterPlus, Loader2 } from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils/cn";

export interface DataTableListFilterOption {
  label: string;
  value: string;
}

export interface DataTableListFilterProps {
  title: string;
  showTriggerIcon?: boolean;
  titleClassName?: string;
  value?: string;
  options: DataTableListFilterOption[];
  isLoading?: boolean;
  emptyMessage?: string;
  onValueChange: (value: string | undefined) => void;
}

/**
 * Single-select filter: same popover list + checkmarks + “Clear filter” as
 * {@link DataTableAutocompleteFilter}, without a search field.
 */
export function DataTableListFilter({
  title,
  showTriggerIcon = true,
  titleClassName,
  value,
  options,
  isLoading = false,
  emptyMessage = "No results found.",
  onValueChange,
}: DataTableListFilterProps) {
  const [open, setOpen] = useState(false);
  const selectedOption = useMemo(
    () => options.find((option) => option.value === value),
    [options, value]
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          aria-label={`${title} filter`}
          className="h-8 border-dashed"
          size="sm"
          type="button"
          variant="outline"
        >
          {showTriggerIcon ? <ListFilterPlus className="size-4" /> : null}
          <span className={cn("inline", titleClassName)}>{title}</span>
          {value ? (
            <>
              <Separator className="mx-2 h-4" orientation="vertical" />
              <Badge className="rounded-sm px-1 font-normal" variant="secondary">
                {selectedOption?.label ?? value}
              </Badge>
            </>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[280px] p-0">
        <Command shouldFilter={false}>
          <CommandList>
            <CommandEmpty>{emptyMessage}</CommandEmpty>
            <CommandGroup>
              {isLoading ? (
                <CommandItem disabled>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Loading...</span>
                </CommandItem>
              ) : (
                options.map((option) => {
                  const isSelected = value === option.value;
                  return (
                    <CommandItem
                      key={option.value}
                      className="cursor-pointer"
                      value={option.value}
                      onPointerDown={(e) => {
                        e.preventDefault();
                      }}
                      onSelect={() => {
                        onValueChange(isSelected ? undefined : option.value);
                        setOpen(false);
                      }}
                    >
                      <div
                        className={cn(
                          "flex size-4 items-center justify-center rounded-sm border border-primary",
                          isSelected
                            ? "bg-primary text-primary-foreground"
                            : "opacity-50 [&_svg]:invisible"
                        )}
                      >
                        <CheckIcon className="size-4 text-background" />
                      </div>
                      <span>{option.label}</span>
                    </CommandItem>
                  );
                })
              )}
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
                      onValueChange(undefined);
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

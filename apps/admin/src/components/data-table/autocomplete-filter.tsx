import { CheckIcon } from "@radix-ui/react-icons";
import { ListFilterPlus, Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils/cn";

export interface DataTableAutocompleteFilterOption {
  label: string;
  value: string;
}

interface DataTableAutocompleteFilterProps {
  title: string;
  /** When false, the leading filter icon is omitted from the trigger (label + optional badge only). */
  showTriggerIcon?: boolean;
  /** Applied to the title segment of the trigger (e.g. `hidden sm:inline` for icon-only on small screens). */
  titleClassName?: string;
  value?: string;
  options: DataTableAutocompleteFilterOption[];
  isLoading?: boolean;
  searchPlaceholder?: string;
  emptyMessage?: string;
  debounceMs?: number;
  onValueChange: (value: string | undefined) => void;
  onSearchChange: (query: string) => void;
  onOpenChange?: (open: boolean) => void;
}

export function DataTableAutocompleteFilter({
  title,
  showTriggerIcon = true,
  titleClassName,
  value,
  options,
  isLoading = false,
  searchPlaceholder,
  emptyMessage = "No results found.",
  debounceMs = 300,
  onValueChange,
  onSearchChange,
  onOpenChange,
}: DataTableAutocompleteFilterProps) {
  const [open, setOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const selectedOption = useMemo(
    () => options.find((option) => option.value === value),
    [options, value]
  );

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      onSearchChange(searchValue);
    }, debounceMs);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [debounceMs, onSearchChange, searchValue]);

  useEffect(() => {
    if (!open) {
      setSearchValue("");
    }
  }, [open]);

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        onOpenChange?.(next);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          aria-label={`${title} filter`}
          variant="outline"
          size="sm"
          className="h-8 border-dashed"
        >
          {showTriggerIcon ? <ListFilterPlus className="size-4" /> : null}
          <span className={cn("inline", titleClassName)}>{title}</span>
          {value ? (
            <>
              <Separator orientation="vertical" className="mx-2 h-4" />
              <Badge variant="secondary" className="rounded-sm px-1 font-normal">
                {selectedOption?.label ?? value}
              </Badge>
            </>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[280px] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={searchPlaceholder ?? `Search ${title.toLowerCase()}...`}
            value={searchValue}
            onValueChange={setSearchValue}
          />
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
                        <CheckIcon className={cn("size-4 text-background")} />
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

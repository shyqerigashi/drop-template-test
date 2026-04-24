import { CheckIcon } from "@radix-ui/react-icons";
import { Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils/cn";

export interface InputAutocompleteOption {
  label: string;
  value: string;
}

interface InputAutocompleteProps {
  value?: string;
  options: InputAutocompleteOption[];
  isLoading?: boolean;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  debounceMs?: number;
  allowClear?: boolean;
  onSearchChange?: (query: string) => void;
  onValueChange: (value: string | undefined) => void;
}

export function InputAutocomplete({
  value,
  options,
  isLoading = false,
  placeholder = "Select option",
  searchPlaceholder = "Search...",
  emptyMessage = "No results found.",
  debounceMs = 300,
  allowClear = true,
  onSearchChange,
  onValueChange,
}: InputAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const selectedOption = useMemo(
    () => options.find((option) => option.value === value),
    [options, value]
  );

  useEffect(() => {
    if (!onSearchChange) {
      return;
    }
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
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" className="w-full justify-between">
          <span className="truncate text-left">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
        <Command>
          <CommandInput
            placeholder={searchPlaceholder}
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
                      value={`${option.label} ${option.value}`}
                      onSelect={() => {
                        onValueChange(isSelected ? undefined : option.value);
                        setOpen(false);
                      }}
                    >
                      <CheckIcon
                        className={cn("size-4", isSelected ? "opacity-100" : "opacity-0")}
                      />
                      <span>{option.label}</span>
                    </CommandItem>
                  );
                })
              )}
            </CommandGroup>
            {allowClear && value ? (
              <CommandGroup>
                <CommandItem
                  value="__clear__"
                  onSelect={() => {
                    onValueChange(undefined);
                    setOpen(false);
                  }}
                  className="justify-center text-center"
                >
                  Clear selection
                </CommandItem>
              </CommandGroup>
            ) : null}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

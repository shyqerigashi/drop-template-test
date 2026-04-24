import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { orpc } from "@/lib/api/orpc";

export function RocketModelField({
  enabled,
  onValueChange,
  value,
  valueLabel,
}: {
  enabled: boolean;
  onValueChange: (value: string | undefined) => void;
  value?: string;
  valueLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => {
      window.clearTimeout(timeout);
    };
  }, [search]);

  const modelsQuery = useQuery({
    ...orpc.rockets.listRocketLabels.queryOptions({
      input: {
        field: "modelOption",
        limit: 10,
        q: debouncedSearch.trim() || undefined,
      },
    }),
    enabled,
  });

  const options = useMemo(() => modelsQuery.data?.items ?? [], [modelsQuery.data?.items]);

  useEffect(() => {
    setSearch(valueLabel || "");
  }, [valueLabel, value]);

  return (
    <div className="relative">
      <Input
        value={search}
        placeholder="Select model"
        onFocus={() => setOpen(true)}
        onBlur={() => {
          window.setTimeout(() => setOpen(false), 120);
        }}
        onChange={(e) => {
          setSearch(e.target.value);
          onValueChange(undefined);
        }}
      />
      {open ? (
        <div className="bg-popover absolute z-50 mt-1 w-full rounded-md border shadow-md">
          <Command shouldFilter={false}>
            <CommandList>
              <CommandEmpty>
                {modelsQuery.isPending ? "Loading..." : "No matching models."}
              </CommandEmpty>
              <CommandGroup>
                {options.map((option) => (
                  <CommandItem
                    key={option.value}
                    value={option.value}
                    onPointerDown={(e) => e.preventDefault()}
                    onSelect={() => {
                      setSearch(option.label);
                      onValueChange(option.value);
                      setOpen(false);
                    }}
                  >
                    {option.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </div>
      ) : null}
    </div>
  );
}

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { orpc } from "@/lib/api/orpc";

export function ActorInput({
  enabled = true,
  onChange,
  actorId,
  actorLabel,
}: {
  enabled?: boolean;
  onChange: (value: { actorId?: string; actorType?: string }) => void;
  actorId?: string;
  actorLabel?: string;
}) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => {
      window.clearTimeout(timeout);
    };
  }, [search]);

  const labelsQuery = useQuery({
    ...orpc.staff.listStaffLabels.queryOptions({
      input: {
        labels: "name",
        limit: 10,
        list: "email",
        q: debouncedSearch.trim() || undefined,
        values: "id",
      },
    }),
    enabled,
  });

  useEffect(() => {
    setSearch(actorLabel || actorId || "");
  }, [actorId, actorLabel]);

  return (
    <div className="relative">
      <Input
        value={search}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          window.setTimeout(() => setOpen(false), 120);
        }}
        onChange={(e) => {
          setSearch(e.target.value);
          onChange({ actorId: e.target.value || undefined, actorType: "staff" });
        }}
        placeholder="Select or type staff id"
      />
      {open ? (
        <div className="bg-popover absolute z-50 mt-1 w-full rounded-md border shadow-md">
          <Command shouldFilter={false}>
            <CommandList>
              <CommandEmpty>
                {labelsQuery.isPending ? "Loading..." : "No matching staff."}
              </CommandEmpty>
              <CommandGroup>
                {(labelsQuery.data?.items ?? []).map((item) => (
                  <CommandItem
                    key={item.value}
                    value={item.value}
                    onPointerDown={(e) => e.preventDefault()}
                    onSelect={() => {
                      onChange({ actorId: item.value, actorType: "staff" });
                      setSearch(item.label);
                      setOpen(false);
                    }}
                  >
                    {item.label}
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

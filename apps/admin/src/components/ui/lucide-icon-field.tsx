import { Check, ChevronsUpDown, icons } from "lucide-react";
import { useMemo, useState } from "react";
import { type Control, type FieldValues, type Path } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils/cn";

const LUCIDE_ICON_NAMES = Object.keys(icons).toSorted((a, b) => a.localeCompare(b));
const MAX_VISIBLE_ICONS = 8;
const PERMISSION_ICON_CANDIDATES = [
  "Shield",
  "ShieldCheck",
  "ShieldAlert",
  "KeyRound",
  "Lock",
  "Unlock",
  "UserCheck",
  "Users",
  "BadgeCheck",
  "Fingerprint",
] as const;

interface LucideIconProps {
  className?: string;
  iconName?: string | null;
}

export function LucideIcon({ className, iconName }: LucideIconProps) {
  if (!iconName) {
    return null;
  }
  const IconComponent = icons[iconName as keyof typeof icons];
  if (!IconComponent) {
    return null;
  }
  return <IconComponent className={cn("size-4 shrink-0 text-muted-foreground", className)} />;
}

interface LucideIconFieldProps<TFieldValues extends FieldValues> {
  control: Control<TFieldValues>;
  inline?: boolean;
  label?: string;
  name: Path<TFieldValues>;
}

export function LucideIconField<TFieldValues extends FieldValues>({
  control,
  inline = false,
  label = "Icon",
  name,
}: LucideIconFieldProps<TFieldValues>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const defaultPermissionIconNames = useMemo(
    () => PERMISSION_ICON_CANDIDATES.filter((iconName) => LUCIDE_ICON_NAMES.includes(iconName)),
    []
  );
  const visibleIconNames = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) {
      return defaultPermissionIconNames.slice(0, MAX_VISIBLE_ICONS);
    }
    return LUCIDE_ICON_NAMES.filter((iconName) =>
      iconName.toLowerCase().includes(normalizedQuery)
    ).slice(0, MAX_VISIBLE_ICONS);
  }, [defaultPermissionIconNames, query]);

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem inline={inline} className={inline ? undefined : "flex flex-col"}>
          <FormLabel>{label}</FormLabel>
          <Popover
            open={open}
            onOpenChange={(nextOpen) => {
              setOpen(nextOpen);
              if (!nextOpen) {
                setQuery("");
              }
            }}
          >
            <PopoverTrigger asChild>
              <FormControl>
                <Button variant="outline" className="justify-between">
                  <span className="inline-flex min-w-0 items-center gap-2">
                    <LucideIcon iconName={field.value ?? ""} />
                    <span className="truncate">{(field.value ?? "") || "No icon"}</span>
                  </span>
                  <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                </Button>
              </FormControl>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-80 p-0">
              <Command shouldFilter={false}>
                <CommandInput
                  placeholder="Search Lucide icons..."
                  value={query}
                  onValueChange={(value) => {
                    setQuery(value);
                  }}
                />
                <CommandList>
                  <CommandEmpty>No icon found.</CommandEmpty>
                  <CommandItem
                    value="__none__"
                    onSelect={() => {
                      field.onChange("");
                      setOpen(false);
                    }}
                  >
                    <Check className={cn("size-4", !field.value ? "opacity-100" : "opacity-0")} />
                    <span>No icon</span>
                  </CommandItem>
                  {visibleIconNames.map((iconName) => (
                    <CommandItem
                      key={iconName}
                      value={iconName}
                      onSelect={() => {
                        field.onChange(iconName);
                        setOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "size-4",
                          field.value === iconName ? "opacity-100" : "opacity-0"
                        )}
                      />
                      <LucideIcon iconName={iconName} />
                      <span>{iconName}</span>
                    </CommandItem>
                  ))}
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

import { CirclePlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils/cn";

export interface AddFilterMenuItem {
  id: string;
  label: string;
}

export interface AddFilterMenuProps {
  /** Definitions for filters the user can add (value is chosen after adding). */
  items: readonly AddFilterMenuItem[];
  /** Ids already on the toolbar (URL-backed or user-pinned empty slot). */
  activeIds: ReadonlySet<string>;
  onAdd: (id: string) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * Dropdown to reveal optional table filters one at a time so the toolbar stays minimal by default.
 */
export function AddFilterMenu({
  items,
  activeIds,
  onAdd,
  disabled,
  className,
}: AddFilterMenuProps) {
  const available = items.filter((i) => !activeIds.has(i.id));
  if (available.length === 0) {
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label="Add filter"
          className={cn("h-8 border-dashed", className)}
          disabled={disabled}
          size="sm"
          type="button"
          variant="outline"
        >
          <CirclePlus className="size-4" />
          Add filter
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {available.map((item) => (
          <DropdownMenuItem key={item.id} onSelect={() => onAdd(item.id)}>
            {item.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

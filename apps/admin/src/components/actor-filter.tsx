import { StaffFilter } from "@/features/staff/staff-filter";

const DEFAULT_SEARCH_PLACEHOLDER = "Search actor…";
const DEFAULT_TITLE = "Actor";

export interface ActorFilterProps {
  enabled?: boolean;
  onValueChange: (value: string | undefined) => void;
  searchPlaceholder?: string;
  title?: string;
  /** Stored typed actor string (e.g. **`staff|<id>`**). */
  value?: string;
}

/**
 * Staff-backed filter for typed actors; wraps **`StaffFilter`** with fixed list config.
 */
export function ActorFilter({
  enabled = true,
  onValueChange,
  searchPlaceholder = DEFAULT_SEARCH_PLACEHOLDER,
  title = DEFAULT_TITLE,
  value,
}: ActorFilterProps) {
  return (
    <StaffFilter
      enabled={enabled}
      labels="name"
      list="email"
      onValueChange={onValueChange}
      searchPlaceholder={searchPlaceholder}
      title={title}
      value={value}
      values="id"
    />
  );
}

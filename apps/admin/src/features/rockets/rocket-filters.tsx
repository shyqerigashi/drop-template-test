import { DataTableAutocompleteFilter } from "@/components/data-table";

export interface RocketFilterOption {
  label: string;
  value: string;
}

interface RocketBaseFilterProps {
  onSearchChange: (q: string) => void;
  onOpenChange?: (open: boolean) => void;
  onValueChange: (value: string | undefined) => void;
  options: RocketFilterOption[];
  value?: string;
}

export function RocketModelFilter({
  onSearchChange,
  onOpenChange,
  onValueChange,
  options,
  value,
}: RocketBaseFilterProps) {
  return (
    <DataTableAutocompleteFilter
      title="Model"
      options={options}
      value={value}
      onSearchChange={onSearchChange}
      onOpenChange={onOpenChange}
      onValueChange={onValueChange}
    />
  );
}

export function RocketCompanyFilter({
  onSearchChange,
  onOpenChange,
  onValueChange,
  options,
  value,
}: RocketBaseFilterProps) {
  return (
    <DataTableAutocompleteFilter
      title="Company"
      options={options}
      value={value}
      onSearchChange={onSearchChange}
      onOpenChange={onOpenChange}
      onValueChange={onValueChange}
    />
  );
}

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

export interface RoleCheckboxOption {
  label: string;
  value: string;
}

interface RoleCheckboxGroupProps {
  onChange: (roles: string[]) => void;
  options: readonly RoleCheckboxOption[];
  value: string[];
}

export function RoleCheckboxGroup({ onChange, options, value }: RoleCheckboxGroupProps) {
  return (
    <div className="space-y-2">
      {options.map((item) => (
        <div key={item.value} className="flex flex-row items-center gap-3 rounded-md border p-3">
          <Checkbox
            id={`role-cb-${item.value}`}
            checked={value.includes(item.value)}
            onCheckedChange={(checked) => {
              if (checked) {
                onChange([...value, item.value]);
              } else {
                onChange(value.filter((v) => v !== item.value));
              }
            }}
          />
          <Label
            htmlFor={`role-cb-${item.value}`}
            className="cursor-pointer font-normal leading-none"
          >
            {item.label}
          </Label>
        </div>
      ))}
    </div>
  );
}

import { useQuery } from "@tanstack/react-query";
import { adminContractRouter } from "api/admin-contract";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { orpc } from "@/lib/api/orpc";
import { useCanAccess } from "@/lib/auth/procedure-access";

export interface StaffDirectoryCellProps {
  staffId: string;
}

/**
 * Resolves **staff** via `getStaff` and shows name with email in a tooltip when available.
 */
export function StaffDirectoryCell({ staffId }: StaffDirectoryCellProps) {
  const canAccess = useCanAccess();
  const canReadStaff = canAccess(adminContractRouter.staff.getStaff, {});

  const { data } = useQuery({
    ...orpc.staff.getStaff.queryOptions({ input: { staffId } }),
    enabled: Boolean(staffId) && canReadStaff,
  });

  const name = data?.name?.trim();
  const link = data?.email?.trim();
  const display = name || staffId;

  if (link) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="cursor-default border-b border-dotted border-muted-foreground/40 text-sm">
            {display}
          </span>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs break-all" side="right">
          {link}
        </TooltipContent>
      </Tooltip>
    );
  }

  return <span className="text-muted-foreground text-sm">{display}</span>;
}

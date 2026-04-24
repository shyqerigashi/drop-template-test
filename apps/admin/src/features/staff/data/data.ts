import { Globe, HelpCircle, KeyRound, Shield, ShieldCheck, type LucideIcon } from "lucide-react";

import { STAFF_ROLES } from "~/modules/staff/staff.models";

/** Connected-account providers for directory filters; values match `provider_id` in auth tables. */
export const connectedAccountProviderOptions = [
  { icon: KeyRound, label: "Credential", value: "credential" },
  { icon: Globe, label: "Google", value: "google" },
] as const;

/** Labels for operator staff roles; values match {@link STAFF_ROLES} on the contract. */
export const staffDirectoryRoleOptions = [
  { icon: ShieldCheck, label: "Super admin", value: STAFF_ROLES.SUPER_ADMIN },
  { icon: Shield, label: "Staff admin", value: STAFF_ROLES.STAFF_ADMIN },
] as const;

/** Icon + label for a role id; unknown server values use a question-mark icon and the raw id as label. */
export function staffDirectoryRoleDisplay(role: string): { Icon: LucideIcon; label: string } {
  const option = staffDirectoryRoleOptions.find((o) => o.value === role);
  if (option) {
    return { Icon: option.icon, label: option.label };
  }
  return { Icon: HelpCircle, label: role };
}

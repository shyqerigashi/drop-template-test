import type { AclPermissionString } from "~/common/auth/auth.models";

import { STAFF_ROLES } from "../staff.models";

/** Maps operator staff roles to permission tuples. */
export function computeStaffAcl(input: {
  staffId: string;
  roles: string[];
}): AclPermissionString[] {
  const acls: AclPermissionString[] = [];
  for (const role of input.roles) {
    if (role === STAFF_ROLES.SUPER_ADMIN) {
      acls.push(
        ["actionLogs:read"],
        ["media:read"],
        ["media:write"],
        ["staff:edit"],
        ["staff:read"],
        ["staff:delete"],
        ["emails:send"]
      );
    }
    if (role === STAFF_ROLES.STAFF_ADMIN) {
      acls.push(["media:read"], ["staff:edit"], ["staff:read"], ["staff:delete"]);
    }
  }
  return acls;
}

import type { WithAuth } from "~/common/auth/auth.interfaces";
import { UnauthorizedError } from "~/common/exceptions";

import { staffContract } from "../staff.contract";
import { type StaffService } from "../staff.service";

export function staffAdminRouter(service: StaffService, withAuth: WithAuth) {
  return {
    createStaff: withAuth(staffContract.createStaff).handler(({ input }) =>
      service.createStaff(input)
    ),

    getStaff: withAuth(staffContract.getStaff).handler(({ input }) => service.getStaff(input)),

    paginateStaff: withAuth(staffContract.paginateStaff).handler(({ input }) =>
      service.paginateStaff(input)
    ),

    listStaffLabels: withAuth(staffContract.listStaffLabels).handler(({ input }) =>
      service.listStaffLabels(input)
    ),

    updateStaff: withAuth(staffContract.updateStaff).handler(({ input }) =>
      service.updateStaff(input)
    ),

    deleteStaff: withAuth(staffContract.deleteStaff).handler(({ context, input }) => {
      const actorId = context.session?.userId;
      if (!actorId) {
        throw new UnauthorizedError({ message: "Authentication required" });
      }
      return service.deleteStaff(input.staffId, actorId);
    }),
  };
}

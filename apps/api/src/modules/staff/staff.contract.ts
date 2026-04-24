import { oc } from "@orpc/contract";

import { authSpec, aclMeta } from "~/common/auth/auth.contract";
import { orpcErrors } from "~/common/exceptions/exceptions.contract";

import {
  CreateStaffInputSchema,
  DeleteStaffInputSchema,
  DeleteStaffOutputSchema,
  GetStaffInputSchema,
  StaffListInputSchema,
  StaffListLabelsInputSchema,
  StaffListLabelsOutputSchema,
  StaffListOutputSchema,
  StaffSchema,
  UpdateStaffInputSchema,
} from "./staff.models";

export const staffContract = {
  createStaff: oc
    .route({ method: "POST", path: "/staff", spec: authSpec })
    .input(CreateStaffInputSchema)
    .output(StaffSchema)
    .meta(aclMeta([["staff:edit"]])),

  getStaff: oc
    .route({ method: "GET", path: "/staff/{staffId}", spec: authSpec })
    .input(GetStaffInputSchema)
    .output(StaffSchema.nullable())
    .errors({ NOT_FOUND: orpcErrors.NOT_FOUND })
    .meta(aclMeta([["staff:read"]])),

  paginateStaff: oc
    .route({ method: "GET", path: "/staff", spec: authSpec })
    .input(StaffListInputSchema)
    .output(StaffListOutputSchema)
    .meta(aclMeta([["staff:read"]])),

  /** Autocomplete for staff-scoped filters (actor, …). */
  listStaffLabels: oc
    .route({ method: "GET", path: "/staff/labels", spec: authSpec })
    .input(StaffListLabelsInputSchema)
    .output(StaffListLabelsOutputSchema)
    .meta(aclMeta([["staff:read"]])),

  updateStaff: oc
    .route({ method: "PUT", path: "/staff/{staffId}", spec: authSpec })
    .input(UpdateStaffInputSchema)
    .output(StaffSchema.nullable())
    .meta(aclMeta([["staff:edit"]])),

  deleteStaff: oc
    .route({ method: "DELETE", path: "/staff/{staffId}", spec: authSpec })
    .input(DeleteStaffInputSchema)
    .output(DeleteStaffOutputSchema)
    .meta(aclMeta([["staff:delete"]])),
};

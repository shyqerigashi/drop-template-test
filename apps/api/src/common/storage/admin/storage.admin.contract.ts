import { oc } from "@orpc/contract";

import { authSpec, aclMeta } from "~/common/auth/auth.contract";

import { ListStatusesInputSchema, ListStatusesOutputSchema } from "./storage.admin.models";

export const storageAdminContract = {
  listStatuses: oc
    .route({ method: "GET", path: "/storage/status", spec: authSpec })
    .input(ListStatusesInputSchema)
    .output(ListStatusesOutputSchema)
    .meta(aclMeta([["media:read"]])),
};

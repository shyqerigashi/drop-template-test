import { oc } from "@orpc/contract";

import { authSpec, aclMeta } from "~/common/auth/auth.contract";
import { ListLabelsOutputSchema } from "~/common/database/utils/labels.models";
import { orpcErrors } from "~/common/exceptions/exceptions.contract";

import {
  ActionLogDetailSchema,
  ActionLogListInputSchema,
  ActionLogListLabelsInputSchema,
  ActionLogListOutputSchema,
  GetActionLogInputSchema,
} from "./action-log.models";

export const actionLogsAdminContract = {
  listLabels: oc
    .route({ method: "GET", path: "/action-logs/labels", spec: authSpec })
    .input(ActionLogListLabelsInputSchema)
    .output(ListLabelsOutputSchema)
    .meta(aclMeta([["actionLogs:read"]])),

  getActionLog: oc
    .route({ method: "GET", path: "/action-logs/{logId}", spec: authSpec })
    .input(GetActionLogInputSchema)
    .output(ActionLogDetailSchema.nullable())
    .errors({ NOT_FOUND: orpcErrors.NOT_FOUND })
    .meta(aclMeta([["actionLogs:read"]])),

  listActionLogs: oc
    .route({ method: "GET", path: "/action-logs", spec: authSpec })
    .input(ActionLogListInputSchema)
    .output(ActionLogListOutputSchema)
    .meta(aclMeta([["actionLogs:read"]])),
};

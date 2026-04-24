import type { WithAuth } from "~/common/auth/auth.interfaces";

import { actionLogsAdminContract } from "../action-log.contract";
import { type ActionLogService } from "../action-log.service";

export function actionLogsAdminRouter(service: ActionLogService, withAuth: WithAuth) {
  return {
    getActionLog: withAuth(actionLogsAdminContract.getActionLog).handler(({ input }) =>
      service.getActionLog(input)
    ),

    listLabels: withAuth(actionLogsAdminContract.listLabels).handler(({ input }) =>
      service.listLabels(input)
    ),

    listActionLogs: withAuth(actionLogsAdminContract.listActionLogs).handler(({ input }) =>
      service.listActionLogs(input)
    ),
  };
}

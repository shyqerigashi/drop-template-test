import { createFileRoute } from "@tanstack/react-router";

import { ActionLogDetailPage } from "@/features/action-logs/action-log-detail-page";

export const Route = createFileRoute("/action-logs/$logId")({
  component: ActionLogDetailPage,
});

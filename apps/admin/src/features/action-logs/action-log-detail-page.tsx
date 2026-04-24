import { useQuery } from "@tanstack/react-query";
import { Link, getRouteApi } from "@tanstack/react-router";
import { adminContractRouter } from "api/admin-contract";

import { ActorCell } from "@/components/actor-cell";
import { DefaultHeader } from "@/components/layout/default-header";
import { Main } from "@/components/layout/main";
import { PageTitleBar } from "@/components/layout/page-title-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ForbiddenError } from "@/features/errors/forbidden";
import { orpc } from "@/lib/api/orpc";
import { useSession } from "@/lib/auth/client";
import { useCanAccess } from "@/lib/auth/procedure-access";
import { formatDateTime } from "@/lib/utils/format-date-time";
import { type ActionLogDetail } from "~/common/action-log/action-log.models";

const route = getRouteApi("/action-logs/$logId");

export function ActionLogDetailPage() {
  const { logId } = route.useParams();
  const canAccess = useCanAccess();
  const canReadActionLogs = canAccess(adminContractRouter.actionLogs.getActionLog, {
    logId,
  });
  const session = useSession();
  const isLoggedIn = Boolean(session?.data?.user);

  const { data, isPending } = useQuery({
    ...orpc.actionLogs.getActionLog.queryOptions({
      input: { logId },
    }),
    enabled: canReadActionLogs && isLoggedIn && logId.length > 0,
  });

  if (!canReadActionLogs) {
    return <ForbiddenError />;
  }

  return (
    <>
      <DefaultHeader />

      <Main className="flex flex-1 flex-col gap-4 sm:gap-6">
        <div className="flex flex-wrap items-center gap-3">
          <Button asChild size="sm" variant="ghost">
            <Link to="/action-logs">Back to list</Link>
          </Button>
          <PageTitleBar title="Action log" />
        </div>
        {isPending ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : !data ? (
          <p className="text-muted-foreground">Not found.</p>
        ) : (
          <ActionLogDetailBody data={data} />
        )}
      </Main>
    </>
  );
}

function ActionLogDetailBody({ data }: { data: ActionLogDetail }) {
  return (
    <div className="flex flex-col gap-6">
      <dl className="grid max-w-2xl gap-2 text-sm sm:grid-cols-[8rem_1fr] sm:gap-x-4">
        <dt className="text-muted-foreground">Time</dt>
        <dd>{formatDateTime(data.createdAt)}</dd>
        <dt className="text-muted-foreground">Level</dt>
        <dd>
          <Badge variant="outline">{data.level}</Badge>
        </dd>
        <dt className="text-muted-foreground">Source</dt>
        <dd className="font-mono text-xs">{data.source}</dd>
        <dt className="text-muted-foreground">Summary</dt>
        <dd>{data.summary}</dd>
        <dt className="text-muted-foreground">Actor</dt>
        <dd className="text-muted-foreground">
          <ActorCell actorId={data.actorId} actorType={data.actorType} />
        </dd>
      </dl>
      <div>
        <h3 className="mb-2 text-sm font-medium">Payload</h3>
        <pre className="max-h-[min(32rem,70vh)] overflow-auto rounded-md border bg-muted/30 p-4 font-mono text-xs">
          {JSON.stringify(data.payload, null, 2)}
        </pre>
      </div>
    </div>
  );
}

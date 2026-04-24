import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { adminContractRouter } from "api/admin-contract";
import { useMemo } from "react";

import { DefaultHeader } from "@/components/layout/default-header";
import { Main } from "@/components/layout/main";
import { PageTitleBar } from "@/components/layout/page-title-bar";
import { ForbiddenError } from "@/features/errors/forbidden";
import { orpc } from "@/lib/api/orpc";
import { useSession } from "@/lib/auth/client";
import { useCanAccess } from "@/lib/auth/procedure-access";
import { parseActorParam } from "@/lib/utils/actor";
import { parseSortBy, parseSortDirection } from "@/lib/utils/table-url-sort";
import {
  ActionLogLevelSchema,
  type ActionLogLevel,
  ActionLogListSortBySchema,
} from "~/common/action-log/action-log.models";

import { ActionLogsTable } from "./components/action-logs-table";

const route = getRouteApi("/action-logs/");

function parseLevel(raw: unknown): ActionLogLevel | undefined {
  if (typeof raw !== "string" || !raw.trim()) {
    return undefined;
  }
  const parsed = ActionLogLevelSchema.safeParse(raw.trim());
  return parsed.success ? parsed.data : undefined;
}

function parseOptionalIsoParam(raw: unknown): string | undefined {
  if (typeof raw !== "string" || !raw.trim()) {
    return undefined;
  }
  const t = Date.parse(raw.trim());
  return Number.isNaN(t) ? undefined : new Date(t).toISOString();
}

export function ActionLogsListPage() {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const canAccess = useCanAccess();
  const canReadActionLogs = canAccess(adminContractRouter.actionLogs.listActionLogs, {});

  const session = useSession();
  const isLoggedIn = Boolean(session?.data?.user);

  const level = useMemo(() => parseLevel(search.level), [search.level]);
  const createdAfter = useMemo(() => parseOptionalIsoParam(search.from), [search.from]);
  const createdBefore = useMemo(() => parseOptionalIsoParam(search.to), [search.to]);

  const actor = useMemo(() => {
    const raw = typeof search.actor === "string" ? search.actor.trim() : undefined;
    return raw ? parseActorParam(raw) : {};
  }, [search.actor]);

  const sortBy = parseSortBy(search.sortBy, ActionLogListSortBySchema);
  const sortDirection = parseSortDirection(search.sortDir);

  const { data, isPending } = useQuery({
    ...orpc.actionLogs.listActionLogs.queryOptions({
      input: {
        actorId: actor.actorId?.trim() || undefined,
        actorType: actor.actorType?.trim() || undefined,
        createdAfter,
        createdBefore,
        level,
        limit: search.pageSize ?? 20,
        page: search.page ?? 1,
        sortBy,
        sortDirection,
        source: typeof search.source === "string" ? search.source.trim() || undefined : undefined,
      },
    }),
    enabled: canReadActionLogs && isLoggedIn,
    placeholderData: keepPreviousData,
  });

  if (!canReadActionLogs) {
    return <ForbiddenError />;
  }

  const items = data?.items ?? [];
  const totalItems = data?.totalItems ?? 0;
  const pageSize = search.pageSize ?? 20;

  return (
    <>
      <DefaultHeader />

      <Main className="flex flex-1 flex-col gap-4 sm:gap-6">
        <PageTitleBar title="Action logs" />
        <ActionLogsTable
          data={items}
          isPending={isPending}
          navigate={navigate}
          pageCount={Math.ceil(totalItems / pageSize) || 1}
          search={search}
          totalRowCount={totalItems}
        />
      </Main>
    </>
  );
}

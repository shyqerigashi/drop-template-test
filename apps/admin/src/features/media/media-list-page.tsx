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
import { parseSortBy, parseSortDirection } from "@/lib/utils/table-url-sort";
import { MediaPaginateSortBySchema } from "~/common/storage/media/media.models";

import { MediaProviderStatusRow } from "./components/media-provider-status-row";
import { MediaTable, mediaSearchToListParams } from "./components/media-table";
import { MediaUpload } from "./components/media-upload";

const route = getRouteApi("/media/");

export function MediaListPage() {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const canAccess = useCanAccess();
  const canRead = canAccess(adminContractRouter.media.paginateMedia, {});
  const canWrite = canAccess(adminContractRouter.media.presignUploadMedia, {});

  const page = search.page ?? 1;
  const pageSize = search.pageSize ?? 20;
  const sortBy = parseSortBy(search.sortBy, MediaPaginateSortBySchema);
  const sortDirection = parseSortDirection(search.sortDirection);

  const filterParams = useMemo(() => mediaSearchToListParams(search), [search]);

  const session = useSession();
  const isLoggedIn = Boolean(session?.data?.user);

  const listQuery = useQuery({
    ...orpc.media.paginateMedia.queryOptions({
      input: {
        actorId: filterParams.actorId?.trim() || undefined,
        actorType: filterParams.actorType?.trim() || undefined,
        limit: pageSize,
        mimeType: filterParams.mimeType?.trim() || undefined,
        page,
        provider: filterParams.provider?.trim() || undefined,
        resourceRole: filterParams.resourceRole?.trim() || undefined,
        resourceType: filterParams.resourceType?.trim() || undefined,
        sortBy,
        sortDirection,
        ...(filterParams.deleted !== undefined ? { deleted: filterParams.deleted } : {}),
        ...(filterParams.uploaded !== undefined ? { uploaded: filterParams.uploaded } : {}),
        ...(filterParams.validated !== undefined ? { validated: filterParams.validated } : {}),
      },
    }),
    enabled: canRead && isLoggedIn,
    placeholderData: keepPreviousData,
  });

  const totalItems = listQuery.data?.totalItems ?? 0;
  const pageCount = Math.max(1, Math.ceil(totalItems / pageSize));

  if (!canRead) {
    return <ForbiddenError />;
  }

  const items = listQuery.data?.items ?? [];

  return (
    <>
      <DefaultHeader />

      <Main className="flex flex-1 flex-col gap-4 sm:gap-6">
        <PageTitleBar
          actions={
            <div className="flex flex-wrap items-center justify-end gap-2">
              <MediaProviderStatusRow enabled={canRead} />
              {canWrite ? (
                <MediaUpload
                  finalizeProcedure={orpc.media.finalizeUploadMedia}
                  presignProcedure={orpc.media.presignUploadMedia}
                />
              ) : null}
            </div>
          }
          title="Media"
        />

        <MediaTable
          data={items}
          isPending={listQuery.isPending}
          navigate={navigate}
          pageCount={pageCount}
          search={search}
          totalRowCount={totalItems}
        />
      </Main>
    </>
  );
}

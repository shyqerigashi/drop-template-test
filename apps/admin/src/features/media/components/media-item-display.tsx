import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { orpc } from "@/lib/api/orpc";
import { handleServerError } from "@/lib/utils/handle-server-error";
import { openMediaDownloadInNewTab } from "@/lib/utils/media-download";

export function MediaItemDisplay({
  actions,
  mediaId,
  mimeType,
  showViewButton = true,
  title,
}: {
  actions?: ReactNode;
  mediaId: string;
  mimeType?: string;
  showViewButton?: boolean;
  title?: string;
}) {
  const queryClient = useQueryClient();
  const isImage = Boolean(mimeType?.startsWith("image/"));
  const previewQuery = useQuery({
    ...orpc.media.getMediaDownloadUrl.queryOptions({
      input: { mediaId },
    }),
    enabled: isImage,
  });
  const viewMutation = useMutation({
    mutationFn: (id: string) => openMediaDownloadInNewTab(queryClient, id),
    onError: handleServerError,
  });

  return (
    <div className="flex items-center justify-between gap-2 rounded border p-2 text-sm">
      <div className="flex min-w-0 items-center gap-2">
        {isImage && previewQuery.data?.url ? (
          <img
            src={previewQuery.data.url}
            alt={title ?? mediaId}
            className="h-10 w-10 rounded border object-cover"
          />
        ) : null}
        <div className="min-w-0">
          <p className="truncate">{title ?? mediaId}</p>
          <p className="text-muted-foreground truncate text-xs">{mimeType ?? "unknown type"}</p>
        </div>
      </div>
      <div className="inline-flex items-center gap-2">
        {showViewButton ? (
          <Button
            size="sm"
            type="button"
            variant="outline"
            onClick={() => viewMutation.mutate(mediaId)}
            disabled={viewMutation.isPending}
          >
            View
          </Button>
        ) : null}
        {actions}
      </div>
    </div>
  );
}

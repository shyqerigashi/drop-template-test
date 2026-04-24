import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminContractRouter } from "api/admin-contract";
import { ExternalLink, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ActorCell } from "@/components/actor-cell";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { orpc } from "@/lib/api/orpc";
import { useCanAccess } from "@/lib/auth/procedure-access";
import { formatDateTime } from "@/lib/utils/format-date-time";
import { handleServerError } from "@/lib/utils/handle-server-error";
import { openMediaDownloadInNewTab } from "@/lib/utils/media-download";

function formatBytes(n: number | undefined): string {
  if (n == null) {
    return "—";
  }
  if (n < 1024) {
    return `${n} B`;
  }
  if (n < 1024 * 1024) {
    return `${(n / 1024).toFixed(1)} KB`;
  }
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

interface MediaDetailSheetProps {
  mediaId: string | null;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}

function detailGrid() {
  return "grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-sm sm:grid-cols-[minmax(0,8rem)_minmax(0,1fr)]";
}

export function MediaDetailSheet({ mediaId, onOpenChange, open }: MediaDetailSheetProps) {
  const queryClient = useQueryClient();
  const canAccess = useCanAccess();
  const canDelete = canAccess(adminContractRouter.media.deleteMedia, {});
  const canEdit = canAccess(adminContractRouter.media.updateMedia, {});
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [resourceKey, setResourceKey] = useState("");
  const [resourceRole, setResourceRole] = useState("");
  const [resourceType, setResourceType] = useState("");
  const [resourceId, setResourceId] = useState("");

  const { data, isPending } = useQuery({
    ...orpc.media.getMedia.queryOptions({
      input: {
        mediaId: mediaId as string,
      },
    }),
    enabled: open && Boolean(mediaId),
  });

  const canViewFile = Boolean(data?.uploadedAt && data?.mimeType);

  const viewMutation = useMutation({
    mutationFn: async () => {
      if (!mediaId) {
        throw new Error("Missing media id");
      }
      await openMediaDownloadInNewTab(queryClient, mediaId);
    },
    onError: handleServerError,
  });

  const deleteMutation = useMutation(
    orpc.media.deleteMedia.mutationOptions({
      onError: handleServerError,
      onSuccess: () => {
        toast.success("Media deleted");
        void queryClient.invalidateQueries({ queryKey: orpc.media.key() });
        setDeleteConfirmOpen(false);
        onOpenChange(false);
      },
    })
  );
  const updateMutation = useMutation(
    orpc.media.updateMedia.mutationOptions({
      onError: handleServerError,
      onSuccess: (updated) => {
        toast.success("Media updated");
        setResourceKey(updated.resourceKey);
        setResourceRole(updated.resourceRole ?? "");
        setResourceType(updated.resourceType ?? "");
        setResourceId(updated.resourceId ?? "");
        void queryClient.invalidateQueries({ queryKey: orpc.media.key() });
      },
    })
  );

  const showDelete = Boolean(canDelete && data && !data.deletedAt);

  useEffect(() => {
    if (!open) {
      setDeleteConfirmOpen(false);
    }
  }, [open]);

  useEffect(() => {
    if (!data) {
      return;
    }
    setResourceKey(data.resourceKey);
    setResourceRole(data.resourceRole ?? "");
    setResourceType(data.resourceType ?? "");
    setResourceId(data.resourceId ?? "");
  }, [data?.id, data]);

  return (
    <Sheet onOpenChange={onOpenChange} open={open}>
      <ConfirmDialog
        confirmText={deleteMutation.isPending ? "Deleting…" : "Delete"}
        desc={
          data ? (
            <>
              This soft-deletes the record and removes the file from storage when present. Resource
              key: <span className="text-foreground font-medium">{data.resourceKey}</span>
            </>
          ) : (
            ""
          )
        }
        destructive
        handleConfirm={() => {
          if (mediaId) {
            deleteMutation.mutate({ mediaId });
          }
        }}
        isLoading={deleteMutation.isPending}
        onOpenChange={setDeleteConfirmOpen}
        open={deleteConfirmOpen}
        title="Delete media"
      />
      <SheetContent className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <SheetHeader className="space-y-3 border-b px-6 py-5 pe-14 text-left">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1 pr-2">
              <SheetTitle>Media details</SheetTitle>
              <SheetDescription>
                {data?.id ? <span className="font-mono text-xs break-all">{data.id}</span> : null}
              </SheetDescription>
            </div>
            <div className="flex shrink-0 flex-wrap justify-end gap-2">
              <Button
                disabled={!canViewFile || viewMutation.isPending}
                onClick={() => viewMutation.mutate()}
                size="sm"
                type="button"
                variant="secondary"
              >
                <ExternalLink className="size-4" />
                View
              </Button>
              {showDelete ? (
                <Button
                  disabled={deleteMutation.isPending}
                  onClick={() => setDeleteConfirmOpen(true)}
                  size="sm"
                  type="button"
                  variant="destructive"
                >
                  <Trash2 className="size-4" />
                  Delete
                </Button>
              ) : null}
            </div>
          </div>
        </SheetHeader>
        <ScrollArea className="min-h-0 flex-1">
          <div className="space-y-6 px-6 py-5 pr-8">
            {isPending ? (
              <p className="text-muted-foreground text-sm">Loading…</p>
            ) : data ? (
              <>
                <section className="space-y-3">
                  <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                    Resource
                  </h3>
                  <dl className={detailGrid()}>
                    <dt className="text-muted-foreground">Resource key</dt>
                    <dd>
                      {canEdit ? (
                        <Input
                          disabled={updateMutation.isPending}
                          onChange={(e) => setResourceKey(e.target.value)}
                          value={resourceKey}
                        />
                      ) : (
                        <span className="break-all">{data.resourceKey}</span>
                      )}
                    </dd>
                    <dt className="text-muted-foreground">Resource type</dt>
                    <dd>
                      {canEdit ? (
                        <Input
                          disabled={updateMutation.isPending}
                          onChange={(e) => setResourceType(e.target.value)}
                          placeholder="Optional"
                          value={resourceType}
                        />
                      ) : (
                        (data.resourceType ?? "—")
                      )}
                    </dd>
                    <dt className="text-muted-foreground">Resource role</dt>
                    <dd>
                      {canEdit ? (
                        <Input
                          disabled={updateMutation.isPending}
                          onChange={(e) => setResourceRole(e.target.value)}
                          placeholder="Optional"
                          value={resourceRole}
                        />
                      ) : (
                        (data.resourceRole ?? "—")
                      )}
                    </dd>
                    <dt className="text-muted-foreground">Resource id</dt>
                    <dd>
                      {canEdit ? (
                        <Input
                          disabled={updateMutation.isPending}
                          onChange={(e) => setResourceId(e.target.value)}
                          placeholder="Optional"
                          value={resourceId}
                        />
                      ) : (
                        <span className="break-all">{data.resourceId ?? "—"}</span>
                      )}
                    </dd>
                  </dl>
                  {canEdit ? (
                    <div className="flex justify-end">
                      <Button
                        disabled={updateMutation.isPending || !resourceKey.trim()}
                        onClick={() => {
                          if (!mediaId) {
                            return;
                          }
                          updateMutation.mutate({
                            mediaId,
                            ...(resourceId.trim() ? { resourceId: resourceId.trim() } : {}),
                            resourceKey: resourceKey.trim(),
                            ...(resourceRole.trim() ? { resourceRole: resourceRole.trim() } : {}),
                            ...(resourceType.trim() ? { resourceType: resourceType.trim() } : {}),
                          });
                        }}
                        size="sm"
                        type="button"
                      >
                        {updateMutation.isPending ? "Saving..." : "Save resource"}
                      </Button>
                    </div>
                  ) : null}
                </section>

                <Separator />

                <section className="space-y-3">
                  <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                    Storage
                  </h3>
                  <dl className={detailGrid()}>
                    <dt className="text-muted-foreground">Provider</dt>
                    <dd>{data.provider}</dd>
                    <dt className="text-muted-foreground">Provider key</dt>
                    <dd className="break-all">{data.providerKey ?? "—"}</dd>
                    <dt className="text-muted-foreground">MIME</dt>
                    <dd className="break-all">{data.mimeType ?? "—"}</dd>
                    <dt className="text-muted-foreground">Size</dt>
                    <dd>{formatBytes(data.sizeBytes)}</dd>
                    <dt className="text-muted-foreground">File hash</dt>
                    <dd className="break-all font-mono text-xs">{data.fileHash ?? "—"}</dd>
                    <dt className="text-muted-foreground">Provider ETag</dt>
                    <dd className="break-all font-mono text-xs">{data.providerEtag ?? "—"}</dd>
                  </dl>
                </section>

                <Separator />

                <section className="space-y-3">
                  <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                    Details
                  </h3>
                  <dl className={detailGrid()}>
                    <dt className="text-muted-foreground">Created</dt>
                    <dd>{formatDateTime(data.createdAt)}</dd>
                    <dt className="text-muted-foreground">Updated</dt>
                    <dd>{formatDateTime(data.updatedAt)}</dd>
                    <dt className="text-muted-foreground">Uploaded</dt>
                    <dd>{data.uploadedAt ? formatDateTime(data.uploadedAt) : "—"}</dd>
                    <dt className="text-muted-foreground">Validated</dt>
                    <dd>{data.validatedAt ? formatDateTime(data.validatedAt) : "—"}</dd>
                    <dt className="text-muted-foreground">Deleted</dt>
                    <dd>{data.deletedAt ? formatDateTime(data.deletedAt) : "—"}</dd>
                    <dt className="text-muted-foreground">Original file</dt>
                    <dd className="break-all">{data.originalFileName ?? "—"}</dd>
                    <dt className="text-muted-foreground">Actor</dt>
                    <dd>
                      <ActorCell actorId={data.actorId} actorType={data.actorType} />
                    </dd>
                    <dt className="text-muted-foreground">Metadata</dt>
                    <dd>
                      <pre className="bg-muted text-foreground max-h-64 overflow-auto rounded-md border p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap">
                        {JSON.stringify(data.metadata, null, 2)}
                      </pre>
                    </dd>
                  </dl>
                </section>
              </>
            ) : (
              <p className="text-muted-foreground text-sm">Not found.</p>
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}

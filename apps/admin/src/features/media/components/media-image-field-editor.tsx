import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { orpc } from "@/lib/api/orpc";
import { handleServerError } from "@/lib/utils/handle-server-error";

import { MediaItemDisplay } from "./media-item-display";
import { MediaUpload } from "./media-upload";

export function MediaImageFieldEditor({
  editMode,
  imageMediaChange,
  onChanged,
  onImageMediaChange,
  resourceId,
  resourceKey,
  resourceRole,
  resourceType,
  serverImageMediaId,
  serverImageMimeType,
  title,
}: {
  editMode: boolean;
  imageMediaChange: string | null | undefined;
  onChanged: () => void;
  onImageMediaChange: (next: string | null | undefined) => void;
  resourceId: string;
  resourceKey: string;
  resourceRole: string;
  resourceType: string;
  serverImageMediaId?: string;
  serverImageMimeType?: string;
  title: string;
}) {
  const queryClient = useQueryClient();
  const deleteMediaMutation = useMutation(
    orpc.media.deleteMedia.mutationOptions({
      onError: handleServerError,
      onSuccess: () => {
        void queryClient.invalidateQueries({ queryKey: orpc.media.key() });
      },
    })
  );

  const displayedImageMediaId =
    imageMediaChange === undefined ? serverImageMediaId : (imageMediaChange ?? undefined);
  const displayedImageQuery = useQuery({
    ...orpc.media.getMedia.queryOptions({
      input: { mediaId: displayedImageMediaId ?? "" },
    }),
    enabled: Boolean(displayedImageMediaId),
  });
  const displayedImageMimeType = displayedImageQuery.data?.mimeType ?? serverImageMimeType;

  if (!displayedImageMediaId && !editMode) {
    return <p className="text-muted-foreground text-sm">No image set.</p>;
  }

  return (
    <>
      {displayedImageMediaId ? (
        <MediaItemDisplay
          mediaId={displayedImageMediaId}
          mimeType={displayedImageMimeType}
          title={title}
          actions={
            editMode ? (
              <Button
                size="sm"
                type="button"
                variant="destructive"
                onClick={() => {
                  const isUnsavedUpload =
                    imageMediaChange != null &&
                    imageMediaChange !== serverImageMediaId &&
                    imageMediaChange === displayedImageMediaId;
                  if (isUnsavedUpload) {
                    deleteMediaMutation.mutate({ mediaId: displayedImageMediaId });
                  }
                  onImageMediaChange(null);
                }}
                disabled={deleteMediaMutation.isPending}
              >
                <Trash2 className="size-4" />
                Delete
              </Button>
            ) : undefined
          }
        />
      ) : (
        <p className="text-muted-foreground text-sm">No image set.</p>
      )}
      {editMode && !displayedImageMediaId ? (
        <MediaUpload
          finalizeProcedure={orpc.media.finalizeUploadMedia}
          presignProcedure={orpc.media.presignUploadMedia}
          resourceId={resourceId}
          resourceKey={resourceKey}
          resourceRole={resourceRole}
          resourceType={resourceType}
          onUploaded={(row) => {
            onImageMediaChange(row.id);
            toast.success("Image uploaded");
            onChanged();
          }}
        />
      ) : null}
    </>
  );
}

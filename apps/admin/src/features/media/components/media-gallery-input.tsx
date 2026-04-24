import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { orpc } from "@/lib/api/orpc";
import { handleServerError } from "@/lib/utils/handle-server-error";
import { type MediaFieldValue } from "~/common/storage/media/media.models";

import { MediaGalleryDisplay } from "./media-gallery-display";
import { MediaUpload } from "./media-upload";
export function MediaGalleryInput({
  items,
  onChanged,
  resourceId,
  resourceRole = "gallery",
  resourceType,
}: {
  items: MediaFieldValue[];
  onChanged: () => void;
  resourceId: string;
  resourceRole?: string;
  resourceType: string;
}) {
  const queryClient = useQueryClient();
  const deleteMutation = useMutation(
    orpc.media.deleteMedia.mutationOptions({
      onError: handleServerError,
      onSuccess: () => {
        toast.success("Gallery media deleted");
        onChanged();
        void queryClient.invalidateQueries({ queryKey: orpc.media.key() });
      },
    })
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">Gallery input</p>
        <MediaUpload
          finalizeProcedure={orpc.media.finalizeUploadMedia}
          presignProcedure={orpc.media.presignUploadMedia}
          resourceId={resourceId}
          resourceKey={`${resourceType}/${resourceId}/${resourceRole}`}
          resourceRole={resourceRole}
          resourceType={resourceType}
          onUploaded={() => {
            toast.success("Gallery media added");
            onChanged();
            void queryClient.invalidateQueries({ queryKey: orpc.media.key() });
          }}
        />
      </div>
      <MediaGalleryDisplay
        items={items}
        deletingMediaId={deleteMutation.variables?.mediaId}
        onDeleteMedia={(mediaId) => deleteMutation.mutate({ mediaId })}
      />
    </div>
  );
}

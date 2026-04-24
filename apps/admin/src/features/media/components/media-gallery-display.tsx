import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { type MediaFieldValue } from "~/common/storage/media/media.models";

import { MediaItemDisplay } from "./media-item-display";

export function MediaGalleryDisplay({
  emptyText = "No gallery media.",
  items,
  onDeleteMedia,
  deletingMediaId,
}: {
  emptyText?: string;
  items: MediaFieldValue[];
  onDeleteMedia?: (mediaId: string) => void;
  deletingMediaId?: string;
}) {
  if (items.length === 0) {
    return <p className="text-muted-foreground text-sm">{emptyText}</p>;
  }

  return (
    <div className="grid gap-2">
      {items.map((item) => (
        <MediaItemDisplay
          key={item.mediaId}
          mediaId={item.mediaId}
          mimeType={item.mimeType}
          actions={
            onDeleteMedia ? (
              <Button
                size="sm"
                type="button"
                variant="destructive"
                onClick={() => onDeleteMedia(item.mediaId)}
                disabled={deletingMediaId === item.mediaId}
              >
                <Trash2 className="size-4" />
                Delete
              </Button>
            ) : undefined
          }
        />
      ))}
    </div>
  );
}

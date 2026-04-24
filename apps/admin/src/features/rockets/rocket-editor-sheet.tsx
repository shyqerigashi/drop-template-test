import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ActorInput } from "@/components/actor-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { MediaGalleryDisplay } from "@/features/media/components/media-gallery-display";
import { MediaGalleryInput } from "@/features/media/components/media-gallery-input";
import { MediaImageFieldEditor } from "@/features/media/components/media-image-field-editor";
import { orpc } from "@/lib/api/orpc";
import { handleServerError } from "@/lib/utils/handle-server-error";

import { RocketModelField } from "./rocket-model-field";

export function RocketEditorSheet({
  rocketId,
  open,
  onOpenChange,
  onRocketCreated,
}: {
  rocketId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRocketCreated: (rocketId: string) => void;
}) {
  const queryClient = useQueryClient();
  const [editMode, setEditMode] = useState(false);
  const [name, setName] = useState("");
  const [modelId, setModelId] = useState("");
  const [actorId, setActorId] = useState("");
  const [imageMediaChange, setImageMediaChange] = useState<string | null | undefined>(undefined);
  const isCreateMode = !rocketId;

  const rocketQuery = useQuery({
    ...orpc.rockets.getRocket.queryOptions({ input: { rocketId: rocketId as string } }),
    enabled: open && Boolean(rocketId),
  });
  const updateMutation = useMutation(
    orpc.rockets.updateRocket.mutationOptions({
      onError: handleServerError,
      onSuccess: () => {
        toast.success("Rocket updated");
        setEditMode(false);
        void queryClient.invalidateQueries({ queryKey: orpc.rockets.key() });
      },
    })
  );
  const createMutation = useMutation(
    orpc.rockets.createRocket.mutationOptions({
      onError: handleServerError,
      onSuccess: (created) => {
        toast.success("Rocket created");
        void queryClient.invalidateQueries({ queryKey: orpc.rockets.key() });
        onRocketCreated(created.id);
      },
    })
  );
  const current = rocketQuery.data;
  const refresh = () => {
    if (rocketId) {
      void queryClient.invalidateQueries({
        queryKey: orpc.rockets.getRocket.key({ input: { rocketId } }),
      });
      void queryClient.invalidateQueries({ queryKey: orpc.rockets.key() });
    }
  };

  useEffect(() => {
    if (!open) {
      return;
    }
    if (isCreateMode) {
      setEditMode(true);
      setName("");
      setModelId("");
      setActorId("");
      setImageMediaChange(undefined);
      return;
    }
    setEditMode(false);
  }, [isCreateMode, open, rocketId]);

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setEditMode(false);
        }
        onOpenChange(next);
      }}
    >
      <SheetContent className="flex w-full flex-col sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>{isCreateMode ? "Create rocket" : "Rocket details"}</SheetTitle>
        </SheetHeader>
        {isCreateMode || current ? (
          <>
            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              <div className="grid gap-2">
                <Label>Name</Label>
                {isCreateMode || editMode ? (
                  <Input value={name} onChange={(e) => setName(e.target.value)} />
                ) : (
                  <p>{current?.name ?? "—"}</p>
                )}
              </div>

              <div className="grid gap-2">
                <Label>Model</Label>
                {isCreateMode || editMode ? (
                  <RocketModelField
                    enabled={open}
                    value={modelId}
                    valueLabel={
                      current ? `${current.model.name} - ${current.model.company}` : undefined
                    }
                    onValueChange={(v) => setModelId(v ?? "")}
                  />
                ) : (
                  <p>
                    {current?.model.name ?? "—"} - {current?.model.company ?? "—"}
                  </p>
                )}
              </div>

              <div className="grid gap-2">
                <Label>Director</Label>
                {isCreateMode || editMode ? (
                  <ActorInput
                    enabled={open}
                    actorId={actorId || undefined}
                    actorLabel={
                      current && actorId === (current.actorId ?? "")
                        ? current.director?.name
                        : undefined
                    }
                    onChange={(value) => setActorId(value.actorId ?? "")}
                  />
                ) : (
                  <p>
                    {current?.director
                      ? `${current.director.name} (${current.director.email})`
                      : `${current?.actorType ?? "unknown"}|${current?.actorId ?? "unknown"}`}
                  </p>
                )}
              </div>

              {rocketId && current ? (
                <>
                  <div className="grid gap-2">
                    <Label>Image</Label>
                    <MediaImageFieldEditor
                      editMode={editMode}
                      imageMediaChange={imageMediaChange}
                      onChanged={refresh}
                      onImageMediaChange={setImageMediaChange}
                      resourceId={rocketId}
                      resourceKey={`rocket/${rocketId}/image`}
                      resourceRole="image"
                      resourceType="rocket"
                      serverImageMediaId={current.image?.mediaId}
                      serverImageMimeType={current.image?.mimeType}
                      title={`${current.name} image`}
                    />
                  </div>

                  <div className="grid gap-2">
                    <Label>Gallery</Label>
                    {editMode ? (
                      <MediaGalleryInput
                        items={current.gallery}
                        onChanged={refresh}
                        resourceId={rocketId}
                        resourceRole="gallery"
                        resourceType="rocket"
                      />
                    ) : (
                      <MediaGalleryDisplay items={current.gallery} />
                    )}
                  </div>
                </>
              ) : null}
            </div>
            <SheetFooter className="flex-row justify-end border-t pt-4">
              {!isCreateMode && !editMode ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditMode(true);
                    if (!current) {
                      return;
                    }
                    setName(current.name);
                    setModelId(current.model.id);
                    setActorId(current.actorId ?? "");
                    setImageMediaChange(undefined);
                  }}
                >
                  Edit
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => {
                    if (isCreateMode) {
                      createMutation.mutate({
                        actorType: "staff",
                        modelId,
                        name: name.trim(),
                        ...(actorId.trim() ? { actorId: actorId.trim() } : {}),
                      });
                      return;
                    }
                    if (!rocketId) {
                      return;
                    }
                    updateMutation.mutate({
                      actorId: actorId.trim() || undefined,
                      actorType: "staff",
                      ...(imageMediaChange === undefined
                        ? {}
                        : { imageMediaId: imageMediaChange ?? "" }),
                      modelId,
                      name: name.trim(),
                      rocketId,
                    });
                  }}
                  disabled={
                    !name.trim() || !modelId || createMutation.isPending || updateMutation.isPending
                  }
                >
                  {isCreateMode ? "Create" : "Save"}
                </Button>
              )}
            </SheetFooter>
          </>
        ) : (
          <p className="text-muted-foreground text-sm">Loading...</p>
        )}
      </SheetContent>
    </Sheet>
  );
}

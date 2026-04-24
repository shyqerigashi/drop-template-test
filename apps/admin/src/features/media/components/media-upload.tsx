import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Cog, Upload } from "lucide-react";
import { useCallback, useId, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { orpc } from "@/lib/api/orpc";
import { handleServerError } from "@/lib/utils/handle-server-error";
import { MediaProviderKeySchema } from "~/common/storage/media/media.models";

export interface UploadedMedia {
  id: string;
}

type MediaUploadProcedureProps =
  | {
      directUploadProcedure: typeof orpc.media.uploadMedia;
      finalizeProcedure?: never;
      presignProcedure?: never;
    }
  | {
      directUploadProcedure?: never;
      finalizeProcedure: typeof orpc.media.finalizeUploadMedia;
      presignProcedure: typeof orpc.media.presignUploadMedia;
    };

export type MediaUploadProps = MediaUploadProcedureProps & {
  onUploaded?: (row: UploadedMedia) => void;
  provider?: string;
  resourceId?: string;
  resourceRole?: string;
  resourceType?: string;
  resourceKey?: string;
  validateFile?: (file: File) => string | null | undefined | Promise<string | null | undefined>;
};

const DEFAULT_PROVIDER_SELECT = "__default__";

function normalizeResourceKey(input: string): string {
  const normalized = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._/-]+/g, "-")
    .replace(/\/+/g, "/")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return normalized
    .split("/")
    .filter((segment) => segment.length > 0)
    .filter((segment) => !/^\.+$/.test(segment))
    .join("/");
}

export function MediaUpload({
  directUploadProcedure,
  finalizeProcedure,
  onUploaded,
  presignProcedure,
  provider: providerProp,
  resourceId: resourceIdProp,
  resourceRole: resourceRoleProp,
  resourceType: resourceTypeProp,
  resourceKey: resourceKeyProp,
  validateFile,
}: MediaUploadProps) {
  const isDirectUploadMode = directUploadProcedure != null;
  const queryClient = useQueryClient();
  const fileInputId = useId();
  const providerSelectId = useId();
  const resourceKeyFieldId = useId();

  const [open, setOpen] = useState(false);
  const [fileInputResetKey, setFileInputResetKey] = useState(0);
  const [resourceKey, setResourceKey] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [providerChoice, setProviderChoice] = useState<string | undefined>(undefined);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const providersQuery = useQuery({
    ...orpc.media.listLabels.queryOptions({
      input: { field: "provider", limit: 50 },
    }),
    enabled: open && showAdvanced && providerProp == null,
  });

  const effectiveProvider = (providerProp ?? providerChoice)?.trim() || undefined;
  const effectiveResourceKey = normalizeResourceKey(resourceKeyProp?.trim() || resourceKey);

  const presignMutation = useMutation(
    presignProcedure
      ? presignProcedure.mutationOptions({
          onError: handleServerError,
        })
      : {
          mutationFn: async () => {
            throw new Error("Presign upload procedure is required.");
          },
          onError: handleServerError,
        }
  );
  const finalizeMutation = useMutation(
    finalizeProcedure
      ? finalizeProcedure.mutationOptions({
          onError: handleServerError,
        })
      : {
          mutationFn: async () => {
            throw new Error("Finalize upload procedure is required.");
          },
          onError: handleServerError,
        }
  );
  const directUploadMutation = useMutation(
    directUploadProcedure
      ? directUploadProcedure.mutationOptions({
          onError: handleServerError,
        })
      : {
          mutationFn: async () => {
            throw new Error("Direct upload procedure is required.");
          },
          onError: handleServerError,
        }
  );
  const isUploading =
    presignMutation.isPending || finalizeMutation.isPending || directUploadMutation.isPending;

  const onDialogOpenChange = useCallback(
    (next: boolean) => {
      setOpen(next);
      if (!next) {
        setFile(null);
        if (resourceKeyProp == null) {
          setResourceKey("");
        }
        setProviderChoice(undefined);
        setShowAdvanced(false);
        setFileInputResetKey((k) => k + 1);
      }
    },
    [resourceKeyProp]
  );

  const onPickFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const pickedFile = e.target.files?.[0];
    setFile(pickedFile ?? null);
  }, []);

  const onUpload = useCallback(() => {
    if (!file || !effectiveResourceKey || isUploading) {
      toast.error(
        resourceKeyProp != null ? "Choose a file." : "Choose a file and enter a resource key."
      );
      return;
    }

    void (async () => {
      try {
        const validationMessage = await validateFile?.(file);
        if (validationMessage) {
          toast.error(validationMessage);
          return;
        }
        const normalizedResourceKey = MediaProviderKeySchema.safeParse(effectiveResourceKey);
        if (!normalizedResourceKey.success) {
          toast.error("Resource key is invalid.");
          return;
        }
        if (isDirectUploadMode) {
          const row = await directUploadMutation.mutateAsync({
            file,
            ...(effectiveProvider ? { provider: effectiveProvider } : {}),
            ...(resourceIdProp ? { resourceId: resourceIdProp } : {}),
            ...(resourceRoleProp ? { resourceRole: resourceRoleProp } : {}),
            ...(resourceTypeProp ? { resourceType: resourceTypeProp } : {}),
            resourceKey: normalizedResourceKey.data,
          });
          toast.success(`Uploaded ${row.id}`);
          void queryClient.invalidateQueries({ queryKey: orpc.media.key() });
          onUploaded?.(row);
          setOpen(false);
          return;
        }
        const mimeType = (file.type || "application/octet-stream").trim().toLowerCase();
        const presigned = await presignMutation.mutateAsync({
          mimeType,
          originalFileName: file.name,
          sizeBytes: file.size,
          ...(effectiveProvider ? { provider: effectiveProvider } : {}),
          ...(resourceIdProp ? { resourceId: resourceIdProp } : {}),
          ...(resourceRoleProp ? { resourceRole: resourceRoleProp } : {}),
          ...(resourceTypeProp ? { resourceType: resourceTypeProp } : {}),
          resourceKey: normalizedResourceKey.data,
        });
        const uploadResponse = await fetch(
          presigned.url,
          presigned.method === "POST"
            ? {
                body: (() => {
                  const form = new FormData();
                  form.set("file", file);
                  return form;
                })(),
                headers: {
                  ...presigned.headers,
                },
                method: presigned.method,
              }
            : {
                body: file,
                headers: {
                  "content-type": mimeType,
                  ...presigned.headers,
                },
                method: presigned.method,
              }
        );
        if (!uploadResponse.ok) {
          throw new Error(`Presigned upload failed (${uploadResponse.status})`);
        }
        const row = await finalizeMutation.mutateAsync({ mediaId: presigned.mediaId });
        toast.success(`Uploaded ${row.id}`);
        void queryClient.invalidateQueries({ queryKey: orpc.media.key() });
        onUploaded?.(row);
        setOpen(false);
      } catch (error) {
        handleServerError(error);
      }
    })();
  }, [
    effectiveProvider,
    effectiveResourceKey,
    directUploadMutation,
    isDirectUploadMode,
    finalizeMutation,
    file,
    isUploading,
    onUploaded,
    presignMutation,
    queryClient,
    resourceIdProp,
    resourceKeyProp,
    resourceRoleProp,
    resourceTypeProp,
    validateFile,
  ]);

  return (
    <>
      <Button onClick={() => setOpen(true)} type="button">
        <Upload className="size-4" />
        Upload
      </Button>

      <Dialog onOpenChange={onDialogOpenChange} open={open}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Upload media</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-1">
            <div className="grid gap-2">
              <Label htmlFor={fileInputId}>File</Label>
              <Input
                accept="image/*,video/*,audio/*,application/pdf,text/plain"
                id={fileInputId}
                key={fileInputResetKey}
                onChange={onPickFile}
                type="file"
              />
            </div>
            {showAdvanced ? (
              <>
                {resourceTypeProp != null ||
                resourceRoleProp != null ||
                resourceIdProp != null ||
                resourceKeyProp != null ? (
                  <section className="space-y-2 rounded-md border p-3">
                    <h4 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                      Resource
                    </h4>
                    <dl className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
                      <dt className="text-muted-foreground">Type</dt>
                      <dd className="break-all">{resourceTypeProp ?? "—"}</dd>
                      <dt className="text-muted-foreground">Role</dt>
                      <dd className="break-all">{resourceRoleProp ?? "—"}</dd>
                      <dt className="text-muted-foreground">Id</dt>
                      <dd className="break-all">{resourceIdProp ?? "—"}</dd>
                      <dt className="text-muted-foreground">Key</dt>
                      <dd className="break-all">{resourceKeyProp ?? "—"}</dd>
                    </dl>
                  </section>
                ) : null}
                {providerProp != null ? (
                  <div className="text-muted-foreground text-sm">
                    Provider: <span className="text-foreground font-medium">{providerProp}</span>
                  </div>
                ) : (
                  <div className="grid gap-2">
                    <Label htmlFor={providerSelectId}>Provider</Label>
                    <Select
                      disabled={providersQuery.isPending}
                      onValueChange={(value) =>
                        setProviderChoice(value === DEFAULT_PROVIDER_SELECT ? undefined : value)
                      }
                      value={providerChoice ?? DEFAULT_PROVIDER_SELECT}
                    >
                      <SelectTrigger id={providerSelectId}>
                        <SelectValue placeholder="Default (server)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={DEFAULT_PROVIDER_SELECT}>Default (server)</SelectItem>
                        {(providersQuery.data?.items ?? []).map((provider) => (
                          <SelectItem key={provider.value} value={provider.value}>
                            {provider.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                {resourceKeyProp == null ? (
                  <div className="grid gap-2">
                    <Label htmlFor={resourceKeyFieldId}>Resource key</Label>
                    <Input
                      id={resourceKeyFieldId}
                      onBlur={(e) => setResourceKey(normalizeResourceKey(e.target.value))}
                      onChange={(e) => setResourceKey(e.target.value)}
                      placeholder="e.g. staff-avatar or profile-banner"
                      value={resourceKey}
                    />
                  </div>
                ) : null}
              </>
            ) : null}
          </div>
          <DialogFooter>
            <div className="flex w-full items-center justify-between gap-2">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={showAdvanced ? "Hide advanced" : "Show advanced"}
                title={showAdvanced ? "Hide advanced" : "Show advanced"}
                onClick={() => setShowAdvanced((prev) => !prev)}
              >
                <Cog className="size-4" />
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  disabled={isUploading}
                  onClick={() => onDialogOpenChange(false)}
                  type="button"
                  variant="outline"
                >
                  Cancel
                </Button>
                <Button
                  disabled={isUploading || !file || !effectiveResourceKey}
                  onClick={onUpload}
                  type="button"
                >
                  {isUploading ? "Uploading..." : "Upload"}
                </Button>
              </div>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

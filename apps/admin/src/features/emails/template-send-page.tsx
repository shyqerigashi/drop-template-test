import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminContractRouter } from "api/admin-contract";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { DefaultHeader } from "@/components/layout/default-header";
import { Main } from "@/components/layout/main";
import { PageTitleBar } from "@/components/layout/page-title-bar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ForbiddenError } from "@/features/errors/forbidden";
import { orpc } from "@/lib/api/orpc";
import { useCanAccess } from "@/lib/auth/procedure-access";
import { getMessageFromError, handleServerError } from "@/lib/utils/handle-server-error";
import { isAbortError } from "@/lib/utils/is-abort-error";

import { filesToAttachmentsSafe, parseToList } from "./attachment-helpers";
import { EmailProviderStatusRow } from "./components/email-provider-status-row";
import { defaultValueFromJsonSchema, JsonSchemaTemplateForm } from "./json-schema-template-form";

function EmailSendOptionsGrid({
  compatibleProviders,
  fromOverride,
  onFilesChange,
  onFromOverrideChange,
  onProviderChange,
  onToChange,
  providerListLength,
  providerSelectValue,
  providersPending,
  template,
  toRaw,
}: {
  compatibleProviders: { id: string; isDefault: boolean; label: string }[];
  fromOverride: string;
  onFilesChange: (files: FileList | null) => void;
  onFromOverrideChange: (value: string) => void;
  onProviderChange: (value: string) => void;
  onToChange: (value: string) => void;
  providerListLength: number;
  providerSelectValue: string | undefined;
  providersPending: boolean;
  template: { defaultProviderId?: string };
  toRaw: string;
}) {
  const providerPlaceholder = compatibleProviders.length
    ? "Default"
    : providerListLength
      ? "No provider supports this send mode"
      : "No providers";

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="grid gap-2">
        <Label className="text-muted-foreground" htmlFor="send-to">
          To
        </Label>
        <Input
          className="min-w-0 w-full"
          id="send-to"
          onChange={(e) => onToChange(e.target.value)}
          placeholder="Comma or space separated"
          value={toRaw}
        />
      </div>

      <div className="grid gap-2">
        <Label className="text-muted-foreground" htmlFor="send-provider">
          Provider
        </Label>
        <div className="min-w-0 w-full">
          <Select
            disabled={providersPending || compatibleProviders.length === 0}
            onValueChange={onProviderChange}
            value={providerSelectValue}
          >
            <SelectTrigger className="w-full" id="send-provider">
              <SelectValue placeholder={providerPlaceholder} />
            </SelectTrigger>
            <SelectContent>
              {compatibleProviders.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.label}
                  {p.isDefault ? " (server default)" : ""}
                  {template.defaultProviderId === p.id ? " (template default)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-2">
        <Label className="text-muted-foreground" htmlFor="send-from">
          Send from email
        </Label>
        <Input
          className="min-w-0 w-full"
          id="send-from"
          onChange={(e) => onFromOverrideChange(e.target.value)}
          placeholder="Uses config default if empty"
          value={fromOverride}
        />
      </div>

      <div className="grid gap-2">
        <Label className="text-muted-foreground" htmlFor="send-files">
          Attachments
        </Label>
        <Input
          className="min-w-0 w-full cursor-pointer file:me-3 file:cursor-pointer"
          id="send-files"
          multiple
          onChange={(e) => onFilesChange(e.target.files)}
          type="file"
        />
      </div>
    </div>
  );
}

export function EmailTemplateSendPage({ templateId }: { templateId: string }) {
  const canAccess = useCanAccess();
  const canSendEmails = canAccess(adminContractRouter.emails.sendTemplateEmail, {});
  const queryClient = useQueryClient();

  const templatesQuery = useQuery({
    ...orpc.emails.listEmailTemplates.queryOptions({ input: {} }),
    enabled: canSendEmails,
  });
  const providersQuery = useQuery({
    ...orpc.emails.listEmailProviders.queryOptions({ input: {} }),
    enabled: canSendEmails,
  });

  const template = templatesQuery.data?.find((t) => t.id === templateId);
  const providerList = providersQuery.data ?? [];
  const needsCompiledEmail = template?.sendMode === "mjml" || template?.sendMode === "html";
  const compatibleProviders = template
    ? providerList.filter((p) =>
        needsCompiledEmail ? p.supportsCompiledEmail : p.supportsTemplateReferenceEmail
      )
    : [];

  const allowedProviderIds = new Set(compatibleProviders.map((p) => p.id));
  const globalDefaultCompatibleId =
    compatibleProviders.find((p) => p.isDefault)?.id ?? compatibleProviders[0]?.id ?? "";

  const tid = template?.defaultProviderId?.trim();
  const templateResolvedProviderId =
    tid && allowedProviderIds.has(tid) ? tid : globalDefaultCompatibleId;

  const [payload, setPayload] = useState<unknown>({});
  const [toRaw, setToRaw] = useState("");
  const [providerId, setProviderId] = useState("");
  const [fromOverride, setFromOverride] = useState("");
  const [files, setFiles] = useState<FileList | null>(null);

  useEffect(() => {
    setProviderId("");
  }, [templateId]);

  useEffect(() => {
    if (template) {
      setPayload(
        template.adminPreviewPayload !== undefined
          ? structuredClone(template.adminPreviewPayload)
          : defaultValueFromJsonSchema(template.inputJsonSchema)
      );
    }
  }, [template]);

  const payloadJson = useMemo(() => JSON.stringify(payload), [payload]);

  const previewMutation = useMutation(orpc.emails.previewTemplateEmail.mutationOptions({}));

  const { mutate: runPreview } = previewMutation;

  useEffect(() => {
    if (!templateId || !template) {
      return;
    }
    const handle = window.setTimeout(() => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(payloadJson) as unknown;
      } catch {
        return;
      }
      runPreview({ templateId, templatePayload: parsed });
    }, 450);
    return () => window.clearTimeout(handle);
  }, [templateId, template, payloadJson, runPreview]);

  const sendMutation = useMutation(
    orpc.emails.sendTemplateEmail.mutationOptions({
      onError: handleServerError,
      onSuccess: (data) => {
        toast.success(`Sent via ${data.providerId}${data.messageId ? ` (${data.messageId})` : ""}`);
        void queryClient.invalidateQueries({ queryKey: orpc.emails.key() });
      },
    })
  );

  if (!canSendEmails) {
    return <ForbiddenError />;
  }

  const onSend = async () => {
    const to = parseToList(toRaw);
    if (!template) {
      toast.error("Template not found.");
      return;
    }
    if (compatibleProviders.length === 0) {
      toast.error("No provider supports this template’s send mode.");
      return;
    }
    const attachments = await filesToAttachmentsSafe(files);
    sendMutation.mutate({
      attachments,
      fromOverride: fromOverride.trim() || null,
      providerId: providerId.trim() || null,
      templateId,
      templatePayload: payload,
      to,
    });
  };

  const manualProviderId = providerId.trim();
  const providerSelectValue =
    manualProviderId && allowedProviderIds.has(manualProviderId)
      ? manualProviderId
      : templateResolvedProviderId || undefined;
  const preview = previewMutation.data;
  const previewError =
    previewMutation.isError && !isAbortError(previewMutation.error)
      ? (getMessageFromError(previewMutation.error) ?? "Preview failed")
      : null;

  return (
    <>
      <DefaultHeader />

      <Main className="flex flex-1 flex-col gap-4 sm:gap-6">
        <PageTitleBar
          actions={<EmailProviderStatusRow enabled={canSendEmails} />}
          breadcrumbs={[
            { label: "Email templates", to: "/emails" },
            { current: true, label: template ? template.title : "Template" },
          ]}
        />

        {!template && !templatesQuery.isPending ? (
          <p className="text-destructive text-sm">Unknown template id.</p>
        ) : null}

        {template ? (
          <div className="grid flex-1 gap-6 lg:grid-cols-2 lg:gap-8">
            <div className="flex min-w-0 flex-col gap-6">
              <EmailSendOptionsGrid
                compatibleProviders={compatibleProviders}
                fromOverride={fromOverride}
                onFilesChange={setFiles}
                onFromOverrideChange={setFromOverride}
                onProviderChange={setProviderId}
                onToChange={setToRaw}
                providerListLength={providerList.length}
                providerSelectValue={providerSelectValue}
                providersPending={providersQuery.isPending}
                template={template}
                toRaw={toRaw}
              />

              <Card className="gap-3 border-dashed bg-muted/25 py-4 shadow-none ring-1 ring-border/40">
                <CardContent className="px-6 pt-0">
                  <JsonSchemaTemplateForm
                    key={templateId}
                    onChange={setPayload}
                    schema={template.inputJsonSchema}
                    value={payload}
                  />
                </CardContent>
              </Card>

              <Button
                disabled={sendMutation.isPending || compatibleProviders.length === 0}
                onClick={() => void onSend()}
                type="button"
              >
                {sendMutation.isPending ? "Sending…" : "Send email"}
              </Button>

              <div className="flex flex-col gap-2">
                <p className="text-muted-foreground font-mono text-sm">{templateId}</p>
                {template.description ? (
                  <p className="text-muted-foreground max-w-2xl text-sm">{template.description}</p>
                ) : null}
              </div>
            </div>

            <div className="flex min-h-0 min-w-0 flex-col gap-3 rounded-xl bg-muted/50 p-4 sm:p-5 lg:sticky lg:top-4 lg:self-start lg:min-h-[min(70vh,720px)] dark:bg-muted/35">
              {previewMutation.isPending ? (
                <div className="flex justify-end">
                  <span className="text-muted-foreground text-xs">Updating…</span>
                </div>
              ) : null}
              {previewError ? <p className="text-destructive text-sm">{previewError}</p> : null}
              {preview ? (
                <div className="min-w-0 shrink-0">
                  <p className="text-muted-foreground text-[11px] font-semibold uppercase tracking-wide">
                    Subject
                  </p>
                  <p className="text-foreground mt-0.5 text-sm font-medium leading-snug">
                    {preview.subject || "(No subject)"}
                  </p>
                </div>
              ) : null}
              <div className="flex min-h-[min(64vh,600px)] min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-border/40 bg-white shadow-md dark:shadow-black/20">
                {preview?.html ? (
                  <iframe
                    className="min-h-[min(60vh,520px)] h-full w-full flex-1 border-0 bg-white"
                    sandbox="allow-same-origin"
                    srcDoc={preview.html}
                    title="Email preview"
                  />
                ) : (
                  <div className="text-muted-foreground flex flex-1 items-center justify-center bg-white p-6 text-sm">
                    {previewMutation.isPending ? "Rendering preview…" : "Preview appears here"}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </Main>
    </>
  );
}

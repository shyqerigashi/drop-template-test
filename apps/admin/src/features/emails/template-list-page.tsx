import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, getRouteApi } from "@tanstack/react-router";
import { adminContractRouter } from "api/admin-contract";
import { ScrollText } from "lucide-react";
import { useMemo } from "react";

import { DefaultHeader } from "@/components/layout/default-header";
import { Main } from "@/components/layout/main";
import { PageTitleBar } from "@/components/layout/page-title-bar";
import { Button } from "@/components/ui/button";
import { ForbiddenError } from "@/features/errors/forbidden";
import { orpc } from "@/lib/api/orpc";
import { useCanAccess } from "@/lib/auth/procedure-access";

import { EmailProviderStatusRow } from "./components/email-provider-status-row";
import { EmailTemplatesTable } from "./components/email-templates-table";

/** Action log `source` for template sends (`EmailService`). */
const EMAIL_ACTION_LOG_SOURCE = "email.send";

const route = getRouteApi("/emails/");

export function EmailTemplatesList() {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const canAccess = useCanAccess();
  const canSendEmails = canAccess(adminContractRouter.emails.listEmailTemplates, {});
  const canReadActionLogs = canAccess(adminContractRouter.actionLogs.listActionLogs, {});

  const templatesQuery = useQuery({
    ...orpc.emails.listEmailTemplates.queryOptions({ input: {} }),
    enabled: canSendEmails,
    placeholderData: keepPreviousData,
  });

  const providersQuery = useQuery({
    ...orpc.emails.listEmailProviders.queryOptions({ input: {} }),
    enabled: canSendEmails,
    placeholderData: keepPreviousData,
  });

  const providerFilterOptions = useMemo(() => {
    const labels = new Map<string, string>();
    for (const p of providersQuery.data ?? []) {
      labels.set(p.id, p.label);
    }
    for (const t of templatesQuery.data ?? []) {
      const id = t.defaultProviderId;
      if (id && !labels.has(id)) {
        labels.set(id, id);
      }
    }
    const sorted = [...labels.entries()].toSorted((a, b) => a[1].localeCompare(b[1]));
    return [
      { label: "No default", value: "__none__" },
      ...sorted.map(([value, label]) => ({ label, value })),
    ];
  }, [providersQuery.data, templatesQuery.data]);

  if (!canSendEmails) {
    return <ForbiddenError />;
  }

  const data = templatesQuery.data ?? [];

  return (
    <>
      <DefaultHeader />

      <Main className="flex flex-1 flex-col gap-4 sm:gap-6">
        <PageTitleBar
          actions={
            <div className="flex flex-wrap items-center justify-end gap-2">
              {canReadActionLogs ? (
                <Button asChild size="sm" variant="outline">
                  <Link
                    className="inline-flex items-center gap-2"
                    search={{ page: 1, source: EMAIL_ACTION_LOG_SOURCE }}
                    to="/action-logs"
                  >
                    <ScrollText className="size-4 shrink-0" />
                    Logs
                  </Link>
                </Button>
              ) : null}
              <EmailProviderStatusRow enabled={canSendEmails} />
            </div>
          }
          title="Email templates"
        />
        <EmailTemplatesTable
          data={data}
          isPending={templatesQuery.isPending}
          navigate={navigate}
          providerFilterOptions={providerFilterOptions}
          search={search}
        />
      </Main>
    </>
  );
}

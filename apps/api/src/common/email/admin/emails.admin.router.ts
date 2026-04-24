import type { WithAuth } from "~/common/auth/auth.interfaces";

import type { EmailService } from "../email.service";

import { emailsAdminContract } from "./emails.admin.contract";

export function emailsAdminRouter(service: EmailService, withAuth: WithAuth) {
  return {
    listEmailTemplates: withAuth(emailsAdminContract.listEmailTemplates).handler(() =>
      service.listTemplates()
    ),

    listEmailProviders: withAuth(emailsAdminContract.listEmailProviders).handler(async () =>
      service.listProviders()
    ),

    previewTemplateEmail: withAuth(emailsAdminContract.previewTemplateEmail).handler(
      async ({ input }) =>
        service.previewTemplate({
          template: input.templateId,
          templatePayload: input.templatePayload,
        })
    ),

    sendTemplateEmail: withAuth(emailsAdminContract.sendTemplateEmail).handler(
      ({ context, input }) =>
        service.sendTemplate({
          actionLog: context.session?.userId
            ? { actorId: context.session.userId, actorType: "staff" }
            : { actorType: "system" },
          attachments: input.attachments,
          data: input.templatePayload,
          from: input.fromOverride,
          providerId: input.providerId,
          template: input.templateId,
          to: input.to,
        })
    ),
  };
}

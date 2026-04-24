import { oc } from "@orpc/contract";
import { z } from "zod";

import { authSpec, aclMeta } from "~/common/auth/auth.contract";
import { orpcErrors } from "~/common/exceptions/exceptions.contract";

import {
  EmailProviderListItemSchema,
  EmailSendOutputSchema,
  EmailTemplateListItemSchema,
  PreviewTemplateEmailInputSchema,
  PreviewTemplateEmailOutputSchema,
  SendTemplateEmailInputSchema,
} from "./emails.admin.models";

export const emailsAdminContract = {
  listEmailTemplates: oc
    .route({ method: "GET", path: "/emails/templates", spec: authSpec })
    .input(z.object({}))
    .output(z.array(EmailTemplateListItemSchema))
    .meta(aclMeta([["emails:send"]])),

  listEmailProviders: oc
    .route({ method: "GET", path: "/emails/providers", spec: authSpec })
    .input(z.object({}))
    .output(z.array(EmailProviderListItemSchema))
    .meta(aclMeta([["emails:send"]])),

  previewTemplateEmail: oc
    .route({ method: "POST", path: "/emails/preview-template", spec: authSpec })
    .input(PreviewTemplateEmailInputSchema)
    .output(PreviewTemplateEmailOutputSchema)
    .errors({
      BAD_REQUEST: orpcErrors.BAD_REQUEST,
      NOT_FOUND: orpcErrors.NOT_FOUND,
    })
    .meta(aclMeta([["emails:send"]])),

  sendTemplateEmail: oc
    .route({ method: "POST", path: "/emails/send-template", spec: authSpec })
    .input(SendTemplateEmailInputSchema)
    .output(EmailSendOutputSchema)
    .errors({
      BAD_REQUEST: orpcErrors.BAD_REQUEST,
      NOT_FOUND: orpcErrors.NOT_FOUND,
    })
    .meta(aclMeta([["emails:send"]])),
};

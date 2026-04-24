import { createFileRoute } from "@tanstack/react-router";

import { EmailTemplateSendPage } from "@/features/emails/template-send-page";

export const Route = createFileRoute("/emails/$templateId/send")({
  component: EmailTemplateSendRoute,
});

function EmailTemplateSendRoute() {
  const { templateId } = Route.useParams();
  return <EmailTemplateSendPage templateId={templateId} />;
}

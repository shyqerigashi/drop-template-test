import { createFileRoute } from "@tanstack/react-router";
import z from "zod";

import { EmailTemplatesList } from "@/features/emails/template-list-page";

const emailTemplatesSearchSchema = z.object({
  modes: z.string().optional().catch(""),
  page: z.number().optional().catch(1),
  pageSize: z.number().optional().catch(10),
  providers: z.string().optional().catch(""),
  q: z.string().optional().catch(""),
});

export const Route = createFileRoute("/emails/")({
  component: EmailTemplatesList,
  validateSearch: emailTemplatesSearchSchema,
});

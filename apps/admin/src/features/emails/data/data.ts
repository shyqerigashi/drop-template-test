import { type EmailTemplateListItem } from "./schema";

export function sendModeLabel(sendMode: EmailTemplateListItem["sendMode"]): string {
  switch (sendMode) {
    case "html": {
      return "HTML";
    }
    case "mjml": {
      return "MJML";
    }
    case "template_id": {
      return "Template id";
    }
    default: {
      return sendMode;
    }
  }
}

/** Faceted filter options for template `sendMode` (values match API enum). */
export const emailTemplateSendModeFilterOptions = [
  { label: "HTML", value: "html" },
  { label: "MJML", value: "mjml" },
  { label: "Template id", value: "template_id" },
] as const;

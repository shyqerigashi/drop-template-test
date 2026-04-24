import type { EmailAttachmentInput } from "../email.models";
import type { EmailAttachment } from "../email.types";

export type { EmailAttachmentInput } from "../email.models";
export { EmailAttachmentInputSchema } from "../email.models";

export function parseAndValidateAttachments(
  inputs: EmailAttachmentInput[] | undefined,
  limits: { maxAttachmentBytes: number; maxAttachmentCount: number }
): EmailAttachment[] {
  if (!inputs?.length) {
    return [];
  }
  if (inputs.length > limits.maxAttachmentCount) {
    throw new Error(`Too many attachments (max ${limits.maxAttachmentCount})`);
  }
  let total = 0;
  const out: EmailAttachment[] = [];
  for (const row of inputs) {
    let buf: Buffer;
    try {
      buf = Buffer.from(row.contentBase64, "base64");
    } catch {
      throw new Error(`Invalid base64 for attachment "${row.filename}"`);
    }
    if (buf.length === 0) {
      throw new Error(`Empty attachment "${row.filename}"`);
    }
    total += buf.length;
    if (total > limits.maxAttachmentBytes) {
      throw new Error(`Attachments exceed max total size (${limits.maxAttachmentBytes} bytes)`);
    }
    out.push({
      filename: row.filename,
      contentType: row.contentType,
      content: buf,
      contentId: row.contentId,
      disposition: row.disposition,
    });
  }
  return out;
}

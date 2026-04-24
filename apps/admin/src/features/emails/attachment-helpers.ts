/** Avoid spread on large files (chunk btoa). */
export async function fileToBase64(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = "";
  const chunk = 0x80_00;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export async function filesToAttachmentsSafe(files: FileList | null) {
  if (!files?.length) {
    return undefined;
  }
  return Promise.all(
    [...files].map(async (file) => ({
      contentBase64: await fileToBase64(file),
      contentType: file.type || undefined,
      filename: file.name,
    }))
  );
}

export function parseToList(raw: string): string[] {
  return raw
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Shared limits for operator media uploads (admin API + UI). */
export const MEDIA_UPLOAD_MAX_BYTES = 20 * 1024 * 1024;

export const MEDIA_UPLOAD_ALLOWED_MIME_TYPES = [
  "image/*",
  "video/*",
  "audio/*",
  "application/pdf",
  "text/plain",
] as const;

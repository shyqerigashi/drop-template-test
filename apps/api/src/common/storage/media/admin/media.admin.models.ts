import { z } from "zod";

import { createPaginatedResponseSchema } from "~/common/database/utils/pagination.models";

import { MediaProviderKeySchema } from "../media.models";

export const MEDIA_ADMIN_DOWNLOAD_PATH = "/media/download";
export const MEDIA_ADMIN_DOWNLOAD_JWT_AUDIENCE = "media-download";

export const MediaAdminItemSchema = z.object({
  actorId: z.string().optional(),
  actorType: z.string().optional(),
  createdAt: z.string(),
  deletedAt: z.string().optional(),
  fileHash: z.string().optional(),
  id: z.string(),
  metadata: z.record(z.string(), z.unknown()),
  mimeType: z.string().optional(),
  originalFileName: z.string().optional(),
  providerEtag: z.string().optional(),
  providerKey: z.string(),
  provider: z.string(),
  resourceId: z.string().optional(),
  resourceKey: z.string(),
  resourceRole: z.string().optional(),
  resourceType: z.string().optional(),
  sizeBytes: z.number().optional(),
  updatedAt: z.string(),
  uploadedAt: z.string().optional(),
  validatedAt: z.string().optional(),
});
export type MediaAdminItem = z.infer<typeof MediaAdminItemSchema>;

export const MediaAdminPaginateOutputSchema = createPaginatedResponseSchema(MediaAdminItemSchema);
export type MediaAdminPaginateOutput = z.infer<typeof MediaAdminPaginateOutputSchema>;

export const MediaAdminGetMediaInputSchema = z.object({
  mediaId: z.string().min(1),
});
export type MediaAdminGetMediaInput = z.infer<typeof MediaAdminGetMediaInputSchema>;

export const MediaAdminUpdateMediaInputSchema = MediaAdminGetMediaInputSchema.extend({
  resourceId: z.string().optional(),
  resourceKey: MediaProviderKeySchema.optional(),
  resourceRole: z.string().optional(),
  resourceType: z.string().optional(),
});
export type MediaAdminUpdateMediaInput = z.infer<typeof MediaAdminUpdateMediaInputSchema>;

export const MediaAdminUploadInputSchema = z.object({
  file: z.instanceof(File),
  provider: z.string().min(1).optional(),
  resourceId: z.string().min(1).optional(),
  resourceKey: MediaProviderKeySchema,
  resourceRole: z.string().min(1).optional(),
  resourceType: z.string().min(1).optional(),
});
export type MediaAdminUploadInput = z.infer<typeof MediaAdminUploadInputSchema>;

export const MediaAdminPresignUploadInputSchema = z.object({
  mimeType: z.string().min(1),
  originalFileName: z.string().min(1),
  provider: z.string().min(1).optional(),
  resourceId: z.string().min(1).optional(),
  resourceKey: MediaProviderKeySchema,
  resourceRole: z.string().min(1).optional(),
  resourceType: z.string().min(1).optional(),
  sizeBytes: z.number().int().positive(),
});
export type MediaAdminPresignUploadInput = z.infer<typeof MediaAdminPresignUploadInputSchema>;

export const MediaAdminPresignUploadOutputSchema = z.object({
  headers: z.record(z.string(), z.string()).optional(),
  mediaId: z.string(),
  method: z.enum(["PUT", "POST"]),
  provider: z.string(),
  providerKey: z.string(),
  url: z.string(),
});
export type MediaAdminPresignUploadOutput = z.infer<typeof MediaAdminPresignUploadOutputSchema>;

export const MediaAdminFinalizeUploadInputSchema = z.object({
  mediaId: z.string().min(1),
});
export type MediaAdminFinalizeUploadInput = z.infer<typeof MediaAdminFinalizeUploadInputSchema>;

export const MediaAdminUploadMediaWithTokenInputSchema = z.object({
  file: z.instanceof(File),
  t: z.string().min(1),
});
export type MediaAdminUploadMediaWithTokenInput = z.infer<
  typeof MediaAdminUploadMediaWithTokenInputSchema
>;

export const MediaAdminUploadMediaWithTokenOutputSchema = z.object({
  uploaded: z.literal(true),
});
export type MediaAdminUploadMediaWithTokenOutput = z.infer<
  typeof MediaAdminUploadMediaWithTokenOutputSchema
>;

export const MediaAdminGetMediaDownloadUrlInputSchema = z.object({
  mediaId: z.string().min(1),
});
export type MediaAdminGetMediaDownloadUrlInput = z.infer<
  typeof MediaAdminGetMediaDownloadUrlInputSchema
>;

export const MediaAdminGetMediaDownloadUrlOutputSchema = z.object({
  method: z.literal("GET"),
  url: z.string(),
});
export type MediaAdminGetMediaDownloadUrlOutput = z.infer<
  typeof MediaAdminGetMediaDownloadUrlOutputSchema
>;

export const MediaAdminDownloadMediaInputSchema = z.object({
  t: z.string().min(1),
});
export type MediaAdminDownloadMediaInput = z.infer<typeof MediaAdminDownloadMediaInputSchema>;

export const MediaAdminFileDownloadOutputSchema = z.instanceof(File);

export const MediaAdminDeleteMediaOutputSchema = z.object({ deleted: z.literal(true) });
export type MediaAdminDeleteMediaOutput = z.infer<typeof MediaAdminDeleteMediaOutputSchema>;

export {
  MediaListLabelsInputSchema,
  MediaPaginateInputSchema,
  MediaProviderKeySchema,
} from "../media.models";

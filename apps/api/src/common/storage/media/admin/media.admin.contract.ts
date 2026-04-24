import { oc } from "@orpc/contract";

import { authSpec, aclMeta } from "~/common/auth/auth.contract";
import { ListLabelsOutputSchema } from "~/common/database/utils/labels.models";
import { orpcErrors } from "~/common/exceptions/exceptions.contract";

import {
  MediaAdminDeleteMediaOutputSchema,
  MediaAdminDownloadMediaInputSchema,
  MediaAdminFileDownloadOutputSchema,
  MediaAdminFinalizeUploadInputSchema,
  MediaAdminGetMediaDownloadUrlInputSchema,
  MediaAdminGetMediaDownloadUrlOutputSchema,
  MediaAdminGetMediaInputSchema,
  MediaAdminItemSchema,
  MediaAdminPresignUploadInputSchema,
  MediaAdminPresignUploadOutputSchema,
  MediaAdminUpdateMediaInputSchema,
  MediaAdminUploadInputSchema,
  MediaAdminUploadMediaWithTokenInputSchema,
  MediaAdminUploadMediaWithTokenOutputSchema,
  MEDIA_ADMIN_DOWNLOAD_PATH,
  MediaListLabelsInputSchema,
  MediaPaginateInputSchema,
  MediaAdminPaginateOutputSchema,
} from "./media.admin.models";

export const mediaAdminContract = {
  uploadMedia: oc
    .route({ method: "POST", path: "/media/upload", spec: authSpec })
    .input(MediaAdminUploadInputSchema)
    .output(MediaAdminItemSchema)
    .errors({ BAD_REQUEST: orpcErrors.BAD_REQUEST })
    .meta(aclMeta([["media:write"]])),

  presignUploadMedia: oc
    .route({ method: "POST", path: "/media/upload/presign", spec: authSpec })
    .input(MediaAdminPresignUploadInputSchema)
    .output(MediaAdminPresignUploadOutputSchema)
    .errors({ BAD_REQUEST: orpcErrors.BAD_REQUEST })
    .meta(aclMeta([["media:write"]])),

  finalizeUploadMedia: oc
    .route({ method: "POST", path: "/media/upload/finalize", spec: authSpec })
    .input(MediaAdminFinalizeUploadInputSchema)
    .output(MediaAdminItemSchema)
    .errors({ BAD_REQUEST: orpcErrors.BAD_REQUEST, NOT_FOUND: orpcErrors.NOT_FOUND })
    .meta(aclMeta([["media:write"]])),

  uploadMediaWithToken: oc
    .route({ method: "POST", path: "/media/upload/token/{t}" })
    .input(MediaAdminUploadMediaWithTokenInputSchema)
    .output(MediaAdminUploadMediaWithTokenOutputSchema)
    .errors({
      BAD_REQUEST: orpcErrors.BAD_REQUEST,
      NOT_FOUND: orpcErrors.NOT_FOUND,
      UNAUTHORIZED: orpcErrors.UNAUTHORIZED,
    }),

  getMedia: oc
    .route({ method: "GET", path: "/media/{mediaId}", spec: authSpec })
    .input(MediaAdminGetMediaInputSchema)
    .output(MediaAdminItemSchema.nullable())
    .meta(aclMeta([["media:read"]])),

  updateMedia: oc
    .route({ method: "PATCH", path: "/media/{mediaId}", spec: authSpec })
    .input(MediaAdminUpdateMediaInputSchema)
    .output(MediaAdminItemSchema)
    .errors({ NOT_FOUND: orpcErrors.NOT_FOUND, BAD_REQUEST: orpcErrors.BAD_REQUEST })
    .meta(aclMeta([["media:write"]])),

  downloadMedia: oc
    .route({ method: "GET", path: MEDIA_ADMIN_DOWNLOAD_PATH })
    .input(MediaAdminDownloadMediaInputSchema)
    .output(MediaAdminFileDownloadOutputSchema)
    .errors({
      BAD_REQUEST: orpcErrors.BAD_REQUEST,
      NOT_FOUND: orpcErrors.NOT_FOUND,
      UNAUTHORIZED: orpcErrors.UNAUTHORIZED,
    }),

  getMediaDownloadUrl: oc
    .route({ method: "GET", path: "/media/{mediaId}/download-url", spec: authSpec })
    .input(MediaAdminGetMediaDownloadUrlInputSchema)
    .output(MediaAdminGetMediaDownloadUrlOutputSchema)
    .errors({ BAD_REQUEST: orpcErrors.BAD_REQUEST, NOT_FOUND: orpcErrors.NOT_FOUND })
    .meta(aclMeta([["media:read"]])),

  paginateMedia: oc
    .route({ method: "GET", path: "/media", spec: authSpec })
    .input(MediaPaginateInputSchema)
    .output(MediaAdminPaginateOutputSchema)
    .meta(aclMeta([["media:read"]])),

  listLabels: oc
    .route({ method: "GET", path: "/media/labels", spec: authSpec })
    .input(MediaListLabelsInputSchema)
    .output(ListLabelsOutputSchema)
    .meta(aclMeta([["media:read"]])),

  deleteMedia: oc
    .route({ method: "DELETE", path: "/media/{mediaId}", spec: authSpec })
    .input(MediaAdminGetMediaInputSchema)
    .output(MediaAdminDeleteMediaOutputSchema)
    .errors({ NOT_FOUND: orpcErrors.NOT_FOUND })
    .meta(aclMeta([["media:write"]])),
};

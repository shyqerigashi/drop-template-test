import { buffer } from "node:stream/consumers";

import { implement } from "@orpc/server";

import type { WithAuth } from "~/common/auth/auth.interfaces";
import { UnauthorizedError } from "~/common/exceptions";

import { mediaAdminContract } from "./media.admin.contract";
import { type MediaAdminService } from "./media.admin.service";

export function mediaAdminRouter(service: MediaAdminService, withAuth: WithAuth) {
  return {
    uploadMedia: withAuth(mediaAdminContract.uploadMedia).handler(({ context, input }) => {
      const actorId = context.session?.userId;
      const actorType = context.session?.userType ?? "staff";
      if (!actorId) {
        throw new UnauthorizedError({ message: "Authentication required" });
      }
      return service.uploadMedia(input, { actorId, actorType });
    }),

    presignUploadMedia: withAuth(mediaAdminContract.presignUploadMedia).handler(
      ({ context, input }) => {
        const actorId = context.session?.userId;
        const actorType = context.session?.userType ?? "staff";
        if (!actorId) {
          throw new UnauthorizedError({ message: "Authentication required" });
        }
        return service.presignUploadMedia(input, { actorId, actorType });
      }
    ),

    finalizeUploadMedia: withAuth(mediaAdminContract.finalizeUploadMedia).handler(
      ({ context, input }) => {
        const actorId = context.session?.userId;
        const actorType = context.session?.userType ?? "staff";
        if (!actorId) {
          throw new UnauthorizedError({ message: "Authentication required" });
        }
        return service.finalizeUploadMedia(input, { actorId, actorType });
      }
    ),

    uploadMediaWithToken: implement(mediaAdminContract.uploadMediaWithToken).handler(({ input }) =>
      service.uploadMediaWithToken({ file: input.file, token: input.t })
    ),

    getMedia: withAuth(mediaAdminContract.getMedia).handler(({ input }) => service.getMedia(input)),

    updateMedia: withAuth(mediaAdminContract.updateMedia).handler(({ context, input }) => {
      const actorId = context.session?.userId;
      if (!actorId) {
        throw new UnauthorizedError({ message: "Authentication required" });
      }
      return service.updateMedia(input, { actorId, actorType: "staff" });
    }),

    paginateMedia: withAuth(mediaAdminContract.paginateMedia).handler(({ input }) =>
      service.paginateMedia(input)
    ),

    listLabels: withAuth(mediaAdminContract.listLabels).handler(({ input }) =>
      service.listLabels(input)
    ),

    getMediaDownloadUrl: withAuth(mediaAdminContract.getMediaDownloadUrl).handler(({ input }) =>
      service.getMediaDownloadUrl(input)
    ),

    downloadMedia: implement(mediaAdminContract.downloadMedia).handler(async ({ input }) => {
      const { row, stream } = await service.getMediaStreamByToken(input);
      const bytes = await buffer(stream);
      const name = row.originalFileName?.trim() || "media";
      return new globalThis.File([Buffer.from(bytes)], name, { type: row.mimeType });
    }),

    deleteMedia: withAuth(mediaAdminContract.deleteMedia).handler(({ input }) =>
      service.deleteMedia(input)
    ),
  };
}

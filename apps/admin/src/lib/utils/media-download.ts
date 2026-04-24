import { type QueryClient } from "@tanstack/react-query";

import { orpc } from "@/lib/api/orpc";

export async function openMediaDownloadInNewTab(
  queryClient: QueryClient,
  mediaId: string
): Promise<void> {
  const { url } = await queryClient.fetchQuery({
    ...orpc.media.getMediaDownloadUrl.queryOptions({ input: { mediaId } }),
    staleTime: 0,
  });
  window.open(url, "_blank", "noopener,noreferrer");
}

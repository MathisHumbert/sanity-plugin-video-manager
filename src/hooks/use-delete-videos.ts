import { useCallback } from "react";
import { useClient } from "sanity";

import { useVideos } from "../components/video-context";
import { callApi } from "../lib/api";
import { API_VERSION } from "../lib/constants";
import type { VideoDetails } from "../types";

type DeleteResult = {
  deleted: number;
  filesLeft: boolean;
  error?: Error;
};

export function useDeleteVideos() {
  const { apiUrl } = useVideos();
  const client = useClient({ apiVersion: API_VERSION });

  return useCallback(
    async (videos: VideoDetails[]): Promise<DeleteResult> => {
      const { token } = client.config();
      const result: DeleteResult = { deleted: 0, filesLeft: false };

      for (const video of videos) {
        try {
          const response = await callApi<{ failed: string[] }>(
            apiUrl,
            "delete",
            token,
            { id: video._id },
          );

          result.deleted += 1;

          if (response.failed?.length > 0) {
            result.filesLeft = true;
          }
        } catch (error) {
          result.error = error as Error;

          break;
        }

        const assetIds = [video.thumbnail?.asset?._ref, video.storyboardRef];

        for (const assetId of assetIds) {
          if (assetId) {
            await client.delete(assetId).catch(() => undefined);
          }
        }
      }

      return result;
    },
    [apiUrl, client],
  );
}

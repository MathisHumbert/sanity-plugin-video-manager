import { useMemo } from "react";
import { useClient } from "sanity";

import { API_VERSION } from "../lib/constants";
import { applyTagChanges } from "../lib/tags";
import { toTextPatch, type VideoFormValues } from "../lib/video-form";
import type { VideoDetails } from "../types";

export type BulkChanges = {
  addTags: string[];
  removeTags: string[];
};

export function useVideoMutations() {
  const client = useClient({ apiVersion: API_VERSION });

  return useMemo(
    () => ({
      saveVideo(video: VideoDetails, values: VideoFormValues) {
        const { set, unset } = toTextPatch(values);
        const patch = client
          .patch(video._id)
          .set({ ...set, tags: values.tags });

        return (unset.length > 0 ? patch.unset(unset) : patch).commit();
      },

      applyToVideos(videos: VideoDetails[], changes: BulkChanges) {
        const transaction = client.transaction();

        for (const video of videos) {
          transaction.patch(video._id, (patch) =>
            patch.set({
              tags: applyTagChanges(
                video.tags ?? [],
                changes.addTags,
                changes.removeTags,
              ),
            }),
          );
        }

        return transaction.commit();
      },

      async setPoster(video: VideoDetails, blob: Blob, filename: string) {
        const asset = await client.assets.upload("image", blob, {
          filename,
          source: { name: "video-manager", id: video.storageKey },
        });

        const previousId = video.thumbnail?.asset?._ref;

        try {
          await client
            .patch(video._id)
            .set({
              thumbnail: {
                _type: "image",
                asset: { _type: "reference", _ref: asset._id },
              },
            })
            .commit();
        } catch (error) {
          if (asset._id !== previousId) {
            await client.delete(asset._id).catch(() => undefined);
          }

          throw error;
        }

        if (previousId && previousId !== asset._id) {
          await client.delete(previousId).catch(() => undefined);
        }
      },
    }),
    [client],
  );
}

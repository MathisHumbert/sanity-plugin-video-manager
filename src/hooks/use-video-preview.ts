import { useEffect, useState } from "react";
import { useClient } from "sanity";

import { API_VERSION } from "../lib/constants";
import { videoPreviewQuery } from "../lib/queries";
import type { VideoItem } from "../types";

type VideoPreview = {
  video: VideoItem | null;
  loading: boolean;
};

export function useVideoPreview(id: string | undefined): VideoPreview {
  const client = useClient({ apiVersion: API_VERSION });
  const [preview, setPreview] = useState<VideoPreview>({
    video: null,
    loading: Boolean(id),
  });

  useEffect(() => {
    if (!id) {
      setPreview({ video: null, loading: false });

      return;
    }

    let active = true;

    const load = () =>
      client.fetch<VideoItem | null>(videoPreviewQuery, { id }).then(
        (video) => {
          if (active) {
            setPreview({ video, loading: false });
          }
        },
        () => {
          if (active) {
            setPreview({ video: null, loading: false });
          }
        },
      );

    setPreview((previous) => ({ ...previous, loading: true }));
    load();

    const subscription = client
      .listen(
        "*[_id == $id]",
        { id },
        { includeResult: false, visibility: "query" },
      )
      .subscribe(() => load());

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [client, id]);

  return preview;
}

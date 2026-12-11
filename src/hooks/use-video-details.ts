import { useEffect, useState } from "react";
import { useClient } from "sanity";

import { API_VERSION } from "../lib/constants";
import { videoDetailsQuery } from "../lib/queries";
import type { VideoDetails } from "../types";

export function useVideoDetails(ids: string[], revision: number) {
  const client = useClient({ apiVersion: API_VERSION });
  const [videos, setVideos] = useState<VideoDetails[]>([]);
  const [loading, setLoading] = useState(false);
  const key = ids.join(",");

  useEffect(() => {
    if (!key) {
      setVideos([]);
      setLoading(false);

      return;
    }

    const requested = key.split(",");
    let active = true;

    setLoading(true);

    client.fetch<VideoDetails[]>(videoDetailsQuery, { ids: requested }).then(
      (result) => {
        if (!active) return;

        const byId = new Map(result.map((video) => [video._id, video]));

        setVideos(
          requested.flatMap((id) => {
            const video = byId.get(id);

            return video ? [video] : [];
          }),
        );
        setLoading(false);
      },
      () => {
        if (active) {
          setLoading(false);
        }
      },
    );

    return () => {
      active = false;
    };
  }, [client, key, revision]);

  const current = videos.filter((video) => ids.includes(video._id));

  return { videos: current, loading };
}

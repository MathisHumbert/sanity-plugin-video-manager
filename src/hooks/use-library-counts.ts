import { useEffect, useState } from "react";
import { useClient } from "sanity";

import { useVideos } from "../components/video-context";
import { API_VERSION } from "../lib/constants";
import { countTags } from "../lib/filters";
import { libraryCountsQuery } from "../lib/queries";
import type { LibraryCounts } from "../types";

type CountsResult = Omit<LibraryCounts, "tags"> & { tags: string[] | null };

export function useLibraryCounts() {
  const client = useClient({ apiVersion: API_VERSION });
  const { revision } = useVideos();
  const [counts, setCounts] = useState<LibraryCounts>();

  useEffect(() => {
    let active = true;

    client.fetch<CountsResult>(libraryCountsQuery).then(
      (result) => {
        if (active) {
          setCounts({ ...result, tags: countTags(result.tags ?? []) });
        }
      },
      () => undefined,
    );

    return () => {
      active = false;
    };
  }, [client, revision]);

  return counts;
}

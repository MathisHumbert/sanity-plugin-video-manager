import { useToast } from "@sanity/ui/toast";
import { useCallback } from "react";
import { useClient } from "sanity";

import { useVideos } from "../components/video-context";
import { labels } from "../labels";
import { API_VERSION } from "../lib/constants";
import { fill } from "../lib/text";

type TaggedDocument = {
  _id: string;
  tags?: string[];
};

export function useAddToCategory() {
  const client = useClient({ apiVersion: API_VERSION });
  const { selection } = useVideos();
  const toast = useToast();

  return useCallback(
    async (name: string) => {
      try {
        const docs = await client.fetch<TaggedDocument[]>(
          `*[_id in $ids]{_id, tags}`,
          { ids: selection.ids },
        );
        const missing = docs.filter((doc) => !(doc.tags ?? []).includes(name));

        if (missing.length > 0) {
          const transaction = client.transaction();

          for (const doc of missing) {
            transaction.patch(doc._id, {
              set: { tags: [...(doc.tags ?? []), name] },
            });
          }

          await transaction.commit();
        }

        toast.push({
          status: "success",
          title: fill(labels.categories.added, { name }),
        });
      } catch (error) {
        toast.push({
          status: "error",
          title: labels.inspector.saveError,
          description: error instanceof Error ? error.message : undefined,
        });
      }
    },
    [client, selection.ids, toast],
  );
}

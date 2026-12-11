import { Flex, Spinner } from "@sanity/ui";

import { BulkInspector } from "./bulk-inspector";
import { SingleInspector } from "./single-inspector";
import { useVideos } from "./video-context";

export function Inspector() {
  const { selection, selectedVideos, selectedLoading } = useVideos();
  const [first] = selectedVideos;

  if (!first) {
    return (
      <Flex align="center" justify="center" height="fill">
        <Spinner muted />
      </Flex>
    );
  }

  if (selection.ids.length > 1) {
    return (
      <BulkInspector
        key={selection.ids.join(",")}
        videos={selectedVideos}
        count={selection.ids.length}
        loading={selectedLoading}
      />
    );
  }

  return <SingleInspector key={first._id} video={first} />;
}

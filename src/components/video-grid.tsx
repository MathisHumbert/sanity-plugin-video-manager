import { Grid } from "@sanity/ui";
import type { ReactNode } from "react";

import { useLayoutMode } from "../hooks/use-layout-mode";
import { MIN_TILE_SIZE } from "../lib/constants";
import type { SelectMode } from "../lib/selection";
import type { VideoItem } from "../types";
import type { UploadItem } from "../lib/upload";
import { useVideos } from "./video-context";
import { UploadTile } from "./upload-tile";
import { VideoTile } from "./video-tile";

type VideoGridProps = {
  videos: VideoItem[];
  uploads?: UploadItem[];
  checkable?: boolean;
  getNote?: (video: VideoItem) => ReactNode;
  onSelect: (id: string, mode: SelectMode) => void;
  onOpen?: (id: string) => void;
};

export function VideoGrid({
  videos,
  uploads = [],
  checkable,
  getNote,
  onSelect,
  onOpen,
}: VideoGridProps) {
  const { state, selection } = useVideos();
  const { compact } = useLayoutMode();
  const tileSize = compact ? MIN_TILE_SIZE : state.tileSize;
  const multiple = selection.ids.length > 1;

  return (
    <Grid
      gap={compact ? 2 : 3}
      padding={compact ? 2 : 3}
      style={{
        gridTemplateColumns: `repeat(auto-fill, minmax(${tileSize}px, 1fr))`,
      }}
    >
      {uploads.map((item) => (
        <UploadTile key={item.id} item={item} />
      ))}

      {videos.map((video) => (
        <VideoTile
          key={video._id}
          video={video}
          selected={selection.ids.includes(video._id)}
          focused={selection.anchor === video._id}
          showCheckbox={multiple}
          checkable={checkable}
          note={getNote?.(video)}
          onSelect={onSelect}
          onOpen={onOpen}
        />
      ))}
    </Grid>
  );
}

import { PlayIcon } from "@sanity/icons/Play";
import { Card, Flex, Text } from "@sanity/ui";

import { getImageUrl } from "../lib/format";
import type { VideoItem } from "../types";

const THUMBNAIL_SIZE = 33;

type VideoThumbnailProps = {
  video: VideoItem;
  width?: number;
  height?: number;
};

export function VideoThumbnail({
  video,
  width = THUMBNAIL_SIZE,
  height = THUMBNAIL_SIZE,
}: VideoThumbnailProps) {
  return (
    <Card
      tone="transparent"
      radius={2}
      overflow="hidden"
      style={{ width, height, flexShrink: 0 }}
    >
      {video.poster ? (
        <img
          src={getImageUrl(video.poster, width * 2, height * 2)}
          alt=""
          loading="lazy"
          style={{
            display: "block",
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      ) : (
        <Flex align="center" justify="center" height="fill">
          <Text size={1} muted>
            <PlayIcon />
          </Text>
        </Flex>
      )}
    </Card>
  );
}

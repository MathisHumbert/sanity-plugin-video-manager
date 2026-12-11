import { Card, Flex, Text } from "@sanity/ui";
import type { RefObject } from "react";

import { labels } from "../labels";
import { getImageUrl } from "../lib/format";
import { getPlaybackUrl } from "../lib/server";
import type { VideoDetails } from "../types";
import { useVideos } from "./video-context";

const MEDIA_STYLE = {
  display: "block",
  width: "100%",
  height: "100%",
  objectFit: "contain",
} as const;

type VideoPlayerProps = {
  video: VideoDetails;
  playerRef: RefObject<HTMLVideoElement | null>;
};

export function VideoPlayer({ video, playerRef }: VideoPlayerProps) {
  const { server } = useVideos();
  const poster = video.poster ? getImageUrl(video.poster, 640, 400, "max") : "";

  return (
    <Card
      tone="transparent"
      radius={2}
      overflow="hidden"
      style={{ aspectRatio: "16 / 10" }}
    >
      {server.status === "ready" ? (
        <video
          ref={playerRef}
          controls
          preload="metadata"
          crossOrigin="anonymous"
          poster={poster || undefined}
          src={getPlaybackUrl(server.config.cdnUrl, video.storageKey)}
          style={MEDIA_STYLE}
        />
      ) : (
        <Flex direction="column" height="fill">
          <Flex flex={1} style={{ minHeight: 0 }}>
            {poster && <img src={poster} alt="" style={MEDIA_STYLE} />}
          </Flex>

          <Card padding={2} borderTop>
            <Text size={0} muted align="center">
              {labels.inspector.noPlayback}
            </Text>
          </Card>
        </Flex>
      )}
    </Card>
  );
}

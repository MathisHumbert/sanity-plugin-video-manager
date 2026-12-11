import { PlayIcon } from "@sanity/icons/Play";
import { Box, Card, Flex, Stack, Text } from "@sanity/ui";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { labels } from "../labels";
import { formatBytes, formatDimensions, getImageUrl } from "../lib/format";
import { getSelectMode, type SelectMode } from "../lib/selection";
import type { VideoItem } from "../types";
import { CautionBadge } from "./caution-badge";
import { DurationBadge } from "./duration-badge";
import { SelectCheckbox } from "./select-checkbox";
import { StoryboardScrub } from "./storyboard-scrub";

type VideoTileProps = {
  video: VideoItem;
  selected: boolean;
  focused: boolean;
  showCheckbox: boolean;
  checkable?: boolean;
  note?: ReactNode;
  onSelect: (id: string, mode: SelectMode) => void;
  onOpen?: (id: string) => void;
};

export function VideoTile({
  video,
  selected,
  focused,
  showCheckbox,
  checkable = true,
  note,
  onSelect,
  onOpen,
}: VideoTileProps) {
  const [hovered, setHovered] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const name = video.title || labels.video.untitled;
  const details = [
    video.width && video.height
      ? formatDimensions(video.width, video.height)
      : null,
    video.size ? formatBytes(video.size) : null,
  ]
    .filter(Boolean)
    .join(" · ");

  useEffect(() => {
    if (focused) {
      ref.current?.scrollIntoView({ block: "nearest" });
    }
  }, [focused]);

  return (
    <Box
      style={{ position: "relative" }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <Card
        ref={ref}
        as="button"
        type="button"
        padding={1}
        radius={3}
        selected={selected}
        style={{ width: "100%", textAlign: "left" }}
        onClick={(event) => onSelect(video._id, getSelectMode(event))}
        onDoubleClick={onOpen ? () => onOpen(video._id) : undefined}
      >
        <Stack gap={2}>
          <Card
            tone="transparent"
            radius={2}
            overflow="hidden"
            style={{ position: "relative", aspectRatio: "4 / 3" }}
          >
            <StoryboardScrub
              storyboard={video.storyboard}
              columns={video.storyboardColumns ?? null}
              rows={video.storyboardRows ?? null}
              aspectRatio={
                video.width && video.height ? video.width / video.height : null
              }
            >
              {video.poster ? (
                <img
                  src={getImageUrl(video.poster, 640, 480)}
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
                  <Text size={4} muted>
                    <PlayIcon />
                  </Text>
                </Flex>
              )}

              {!video.poster && (
                <Box style={{ position: "absolute", top: 8, right: 8 }}>
                  <CautionBadge>{labels.video.noPoster}</CautionBadge>
                </Box>
              )}

              {note && (
                <Box style={{ position: "absolute", bottom: 8, left: 8 }}>
                  {note}
                </Box>
              )}

              {typeof video.duration === "number" && (
                <DurationBadge seconds={video.duration} />
              )}
            </StoryboardScrub>
          </Card>

          <Stack gap={2} paddingX={1} paddingTop={1} paddingBottom={2}>
            <Text size={1} weight="medium" textOverflow="ellipsis">
              {name}
            </Text>

            <Text size={0} muted textOverflow="ellipsis">
              {details}
            </Text>
          </Stack>
        </Stack>
      </Card>

      {checkable && (showCheckbox || hovered || selected) && (
        <Box style={{ position: "absolute", top: 12, left: 12 }}>
          <SelectCheckbox
            name={name}
            checked={selected}
            onToggle={() => onSelect(video._id, "toggle")}
          />
        </Box>
      )}
    </Box>
  );
}

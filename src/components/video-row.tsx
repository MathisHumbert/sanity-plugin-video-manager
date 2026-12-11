import { Box, Card, Flex, Text } from "@sanity/ui";

import { useEffect, useRef } from "react";

import { useLayoutMode } from "../hooks/use-layout-mode";
import { labels } from "../labels";
import {
  formatBytes,
  formatDate,
  formatDimensions,
  formatDuration,
  formatUsage,
} from "../lib/format";
import { isJobActive, type RenditionJob } from "../lib/renditions";
import { getSelectMode, type SelectMode } from "../lib/selection";
import type { VideoItem } from "../types";
import { CautionBadge } from "./caution-badge";
import { getListColumnKeys, LIST_COLUMNS, ListCell } from "./list-cell";
import { useRenditions } from "./rendition-context";
import { SelectCheckbox } from "./select-checkbox";
import { VideoThumbnail } from "./video-thumbnail";

function getRenditionCell(video: VideoItem, job: RenditionJob | undefined) {
  if (job && isJobActive(job)) {
    return `${labels.renditions.encoding} ${Math.round(job.progress * 100)}%`;
  }

  if (job?.phase === "error") {
    return labels.renditions.failedShort;
  }

  if (!video.renditionWidths) {
    return <CautionBadge>{labels.renditions.missing}</CautionBadge>;
  }

  return video.renditionWidths.length > 0
    ? video.renditionWidths.join(", ")
    : "—";
}

type VideoRowProps = {
  video: VideoItem;
  selected: boolean;
  focused: boolean;
  onSelect: (id: string, mode: SelectMode) => void;
};

export function VideoRow({
  video,
  selected,
  focused,
  onSelect,
}: VideoRowProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const { compact } = useLayoutMode();
  const { enabled, jobs } = useRenditions();
  const columnKeys = getListColumnKeys(compact, enabled);
  const name = video.title || labels.video.untitled;

  const cells = {
    duration: video.duration ? formatDuration(video.duration) : "—",
    dimensions:
      video.width && video.height
        ? formatDimensions(video.width, video.height)
        : "—",
    size: video.size ? formatBytes(video.size) : "—",
    usage: formatUsage(video.usage),
    uploaded: formatDate(video._createdAt),
    renditions: getRenditionCell(video, jobs[video._id]),
  };

  useEffect(() => {
    if (focused) {
      ref.current?.scrollIntoView({ block: "nearest" });
    }
  }, [focused]);

  return (
    <Flex align="center">
      <Flex
        align="center"
        justify="center"
        style={{ width: LIST_COLUMNS.checkbox, flexShrink: 0 }}
      >
        <SelectCheckbox
          name={name}
          checked={selected}
          onToggle={() => onSelect(video._id, "toggle")}
        />
      </Flex>

      <Card
        ref={ref}
        as="button"
        type="button"
        flex={1}
        radius={2}
        paddingX={2}
        paddingY={1}
        selected={selected}
        style={{ minWidth: 0, textAlign: "left" }}
        onClick={(event) => onSelect(video._id, getSelectMode(event))}
      >
        <Flex align="center" gap={3}>
          <VideoThumbnail video={video} />

          <Flex align="center" gap={2} flex={1} style={{ minWidth: 0 }}>
            <Box style={{ minWidth: 0 }}>
              <Text size={1} weight="medium" textOverflow="ellipsis">
                {name}
              </Text>
            </Box>

            {!compact && !video.poster && (
              <CautionBadge>{labels.video.noPoster}</CautionBadge>
            )}
          </Flex>

          {columnKeys.map((key) => (
            <ListCell key={key} width={LIST_COLUMNS[key]}>
              {cells[key]}
            </ListCell>
          ))}
        </Flex>
      </Card>
    </Flex>
  );
}

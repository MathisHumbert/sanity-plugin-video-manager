import { Box, Card, Checkbox, Flex, Label, Stack } from "@sanity/ui";

import { useLayoutMode } from "../hooks/use-layout-mode";
import { labels } from "../labels";
import type { SelectMode } from "../lib/selection";
import type { VideoItem } from "../types";
import { getListColumnKeys, LIST_COLUMNS } from "./list-cell";
import { useRenditions } from "./rendition-context";
import { useVideos } from "./video-context";
import { VideoRow } from "./video-row";

type VideoListProps = {
  videos: VideoItem[];
  onSelect: (id: string, mode: SelectMode) => void;
  onSelectAll: () => void;
};

export function VideoList({ videos, onSelect, onSelectAll }: VideoListProps) {
  const { selection, clearSelection } = useVideos();
  const { compact } = useLayoutMode();
  const { enabled } = useRenditions();
  const columnKeys = getListColumnKeys(compact, enabled);
  const selectedCount = videos.filter((video) =>
    selection.ids.includes(video._id),
  ).length;
  const allSelected = videos.length > 0 && selectedCount === videos.length;

  return (
    <Stack paddingX={2} paddingBottom={3}>
      <Card borderBottom paddingY={3}>
        <Flex align="center">
          <Flex
            justify="center"
            style={{ width: LIST_COLUMNS.checkbox, flexShrink: 0 }}
          >
            <Checkbox
              checked={allSelected}
              indeterminate={selectedCount > 0 && !allSelected}
              aria-label={labels.selection.selectAll}
              onChange={() => (allSelected ? clearSelection() : onSelectAll())}
            />
          </Flex>

          <Flex align="center" gap={3} flex={1} paddingX={2}>
            <Box flex={1} paddingLeft={6}>
              <Label size={1} muted>
                {labels.columns.name}
              </Label>
            </Box>

            {columnKeys.map((key) => (
              <Box
                key={key}
                style={{ width: LIST_COLUMNS[key], flexShrink: 0 }}
              >
                <Label size={1} muted>
                  {labels.columns[key]}
                </Label>
              </Box>
            ))}
          </Flex>
        </Flex>
      </Card>

      {videos.map((video) => (
        <VideoRow
          key={video._id}
          video={video}
          selected={selection.ids.includes(video._id)}
          focused={selection.anchor === video._id}
          onSelect={onSelect}
        />
      ))}
    </Stack>
  );
}

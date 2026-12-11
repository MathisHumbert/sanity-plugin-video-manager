import { ImageIcon } from "@sanity/icons/Image";
import { StackIcon } from "@sanity/icons/Stack";
import { PlayIcon } from "@sanity/icons/Play";
import { TagIcon } from "@sanity/icons/Tag";
import { UnlinkIcon } from "@sanity/icons/Unlink";
import { Box, Flex, Stack } from "@sanity/ui";

import { useLibraryCounts } from "../hooks/use-library-counts";
import { labels } from "../labels";
import { PaneHeader } from "./pane-header";
import { useRenditions } from "./rendition-context";
import { SidebarItem } from "./sidebar-item";
import { SidebarSection } from "./sidebar-section";

export function Sidebar() {
  const counts = useLibraryCounts();
  const { enabled: renditionsEnabled } = useRenditions();

  return (
    <Flex direction="column" height="fill">
      <PaneHeader title={labels.sidebar.title} />

      <Box flex={1} overflow="auto">
        <Stack padding={2} gap={2}>
          <SidebarSection title={labels.sidebar.library}>
            <SidebarItem
              icon={PlayIcon}
              scope={{ type: "all" }}
              count={counts?.all}
            />
          </SidebarSection>

          <SidebarSection title={labels.sidebar.needsAttention}>
            <SidebarItem
              icon={UnlinkIcon}
              scope={{ type: "unused" }}
              count={counts?.unused}
            />
            <SidebarItem
              icon={ImageIcon}
              scope={{ type: "missingPoster" }}
              count={counts?.missingPoster}
              attention
            />
            {renditionsEnabled && (
              <SidebarItem
                icon={StackIcon}
                scope={{ type: "missingRenditions" }}
                count={counts?.missingRenditions}
                attention
              />
            )}
          </SidebarSection>

          <SidebarSection title={labels.sidebar.categories}>
            {counts?.tags.map((tag) => (
              <SidebarItem
                key={tag.name}
                icon={TagIcon}
                scope={{ type: "tag", name: tag.name }}
                count={tag.count}
              />
            ))}
            <SidebarItem
              icon={TagIcon}
              scope={{ type: "uncategorized" }}
              count={counts?.uncategorized}
            />
          </SidebarSection>
        </Stack>
      </Box>
    </Flex>
  );
}

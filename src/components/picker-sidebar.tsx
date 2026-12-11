import { PlayIcon } from "@sanity/icons/Play";
import { TagIcon } from "@sanity/icons/Tag";
import { Box, Stack } from "@sanity/ui";

import { useLibraryCounts } from "../hooks/use-library-counts";
import { labels } from "../labels";
import { SidebarItem } from "./sidebar-item";
import { SidebarSection } from "./sidebar-section";

export function PickerSidebar() {
  const counts = useLibraryCounts();

  return (
    <Box height="fill" overflow="auto">
      <Stack padding={2} gap={2}>
        <SidebarSection title={labels.sidebar.library}>
          <SidebarItem
            icon={PlayIcon}
            scope={{ type: "all" }}
            count={counts?.all}
          />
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
  );
}

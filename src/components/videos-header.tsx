import { FilterIcon } from "@sanity/icons/Filter";
import { PanelLeftIcon } from "@sanity/icons/PanelLeft";
import { ThLargeIcon } from "@sanity/icons/ThLarge";
import { ThListIcon } from "@sanity/icons/ThList";
import { Box, Button, Flex, useElementSize } from "@sanity/ui";
import { useState } from "react";

import { labels } from "../labels";
import { getScopeLabel } from "../lib/filters";
import { FilterMenu } from "./filter-menu";
import { useVideos } from "./video-context";
import { PaneHeader } from "./pane-header";
import { SearchInput } from "./search-input";
import { SortMenu } from "./sort-menu";
import { TileSizeSlider } from "./tile-size-slider";
import { UploadButton } from "./upload-button";

const COMPACT_HEADER_WIDTH = 800;

type VideosHeaderProps = {
  total: number;
  loading: boolean;
};

export function VideosHeader({ total, loading }: VideosHeaderProps) {
  const { state, update } = useVideos();
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const size = useElementSize(element);
  const compact = size !== null && size.border.width < COMPACT_HEADER_WIDTH;

  return (
    <Box ref={setElement} style={{ flexShrink: 0 }}>
      <PaneHeader
        title={compact ? undefined : getScopeLabel(state.scope)}
        leading={
          <Button
            mode="bleed"
            icon={PanelLeftIcon}
            padding={2}
            fontSize={1}
            selected={state.sidebarOpen}
            aria-label={
              state.sidebarOpen
                ? labels.header.hideSidebar
                : labels.header.showSidebar
            }
            onClick={() => update({ sidebarOpen: !state.sidebarOpen })}
          />
        }
        count={compact ? undefined : loading ? labels.header.loading : total}
      >
        <SearchInput fill={compact} />

        <FilterMenu
          id="video-filter-menu"
          button={
            <Button
              mode="bleed"
              icon={FilterIcon}
              text={compact ? undefined : labels.header.filter}
              aria-label={labels.header.filter}
              fontSize={1}
              padding={2}
            />
          }
        />

        <SortMenu compact={compact} />

        {!compact && state.view === "grid" && <TileSizeSlider />}

        <Flex gap={1}>
          <Button
            mode="bleed"
            icon={ThLargeIcon}
            padding={2}
            fontSize={1}
            selected={state.view === "grid"}
            aria-label={labels.header.gridView}
            onClick={() => update({ view: "grid" })}
          />
          <Button
            mode="bleed"
            icon={ThListIcon}
            padding={2}
            fontSize={1}
            selected={state.view === "list"}
            aria-label={labels.header.listView}
            onClick={() => update({ view: "list" })}
          />
        </Flex>

        <UploadButton compact={compact} />
      </PaneHeader>
    </Box>
  );
}

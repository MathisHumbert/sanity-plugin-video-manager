import { CloseIcon } from "@sanity/icons/Close";
import { SearchIcon } from "@sanity/icons/Search";
import { VideoIcon } from "@sanity/icons/Video";
import { Badge, Box, Button, Card, Dialog, Flex, Text } from "@sanity/ui";
import { useCallback, useEffect, useId, useMemo, useRef } from "react";

import { useLayoutMode } from "../hooks/use-layout-mode";
import { useVideoList } from "../hooks/use-videos";
import { labels } from "../labels";
import { getUploadTiles, isFinished } from "../lib/upload";
import type { VideoItem } from "../types";
import { DropZone } from "./drop-zone";
import { EmptyState } from "./empty-state";
import { ErrorState } from "./error-state";
import { FilterChips } from "./filter-chips";
import { LoadMore } from "./load-more";
import { PickerFooter } from "./picker-footer";
import { PickerSidebar } from "./picker-sidebar";
import { PickerToolbar } from "./picker-toolbar";
import { UploadButton } from "./upload-button";
import { useUploads } from "./upload-context";
import { UploadQueue } from "./upload-queue";
import { useVideos } from "./video-context";
import { VideoGrid } from "./video-grid";
import { VideosSkeleton } from "./videos-skeleton";

type VideoPickerProps = {
  subtitle?: string;
  currentId?: string;
  onClose: () => void;
  onSelect: (id: string) => void;
};

export function VideoPicker({
  subtitle,
  currentId,
  onClose,
  onSelect,
}: VideoPickerProps) {
  const id = useId();
  const { compact } = useLayoutMode();
  const { state, selection, changeSelection } = useVideos();
  const videos = useVideoList();
  const { items: uploads } = useUploads();
  const handledUploads = useRef(new Set<string>());
  const tiles = useMemo(
    () =>
      getUploadTiles(
        uploads,
        new Set(videos.items.map((video) => video._id)),
        videos.listedFrom,
      ),
    [uploads, videos.items, videos.listedFrom],
  );
  const [selectedId] = selection.ids;

  const getNote = useCallback(
    (video: VideoItem) =>
      video._id === currentId ? (
        <Badge tone="primary" fontSize={0} radius={2} padding={1}>
          {labels.picker.inField}
        </Badge>
      ) : null,
    [currentId],
  );

  useEffect(() => {
    for (const item of uploads) {
      if (!item.videoId || !isFinished(item)) continue;

      if (handledUploads.current.has(item.id)) continue;

      handledUploads.current.add(item.id);
      changeSelection({ ids: [item.videoId], anchor: item.videoId });
    }
  }, [uploads, changeSelection]);

  function handleSelect(videoId: string) {
    changeSelection({ ids: [videoId], anchor: videoId });
  }

  function renderBody() {
    if (videos.status === "loading") {
      return <VideosSkeleton view="grid" tileSize={state.tileSize} />;
    }

    if (videos.status === "error") {
      return <ErrorState error={videos.error} onRetry={videos.retry} />;
    }

    if (videos.items.length === 0 && tiles.length === 0) {
      const refined =
        state.search.length > 0 || Object.keys(state.filters).length > 0;

      return (
        <EmptyState
          icon={refined ? SearchIcon : VideoIcon}
          title={refined ? labels.states.noResults : labels.states.emptyLibrary}
        >
          <UploadButton mode="ghost" />
        </EmptyState>
      );
    }

    return (
      <>
        <VideoGrid
          videos={videos.items}
          uploads={tiles}
          checkable={false}
          getNote={getNote}
          onSelect={handleSelect}
          onOpen={onSelect}
        />

        {videos.hasMore && (
          <LoadMore
            loaded={videos.items.length}
            loading={videos.loadingMore}
            onLoadMore={videos.loadMore}
          />
        )}
      </>
    );
  }

  return (
    <Dialog
      id={id}
      width={3}
      padding={0}
      cardRadius={3}
      onClose={onClose}
      __unstable_hideCloseButton
    >
      <Card border radius={3} overflow="hidden">
        <Card
          borderBottom
          paddingLeft={4}
          paddingRight={2}
          style={{ height: 49 }}
        >
          <Flex align="center" gap={3} height="fill">
            <Flex flex={1} align="center" gap={3} style={{ minWidth: 0 }}>
              <Text size={1} weight="semibold">
                {labels.picker.title}
              </Text>

              {subtitle && (
                <Box flex={1} style={{ minWidth: 0 }}>
                  <Text size={1} muted textOverflow="ellipsis">
                    {subtitle}
                  </Text>
                </Box>
              )}
            </Flex>

            <Button
              mode="bleed"
              icon={CloseIcon}
              padding={2}
              fontSize={1}
              aria-label={labels.picker.cancel}
              onClick={onClose}
            />
          </Flex>
        </Card>

        <Flex style={{ height: compact ? "80vh" : "min(700px, 70vh)" }}>
          {!compact && (
            <Card borderRight style={{ flex: "0 0 220px" }}>
              <PickerSidebar />
            </Card>
          )}

          <Card flex={1} style={{ position: "relative", minWidth: 0 }}>
            <Flex direction="column" height="fill">
              <PickerToolbar />
              <FilterChips />
              <DropZone>{renderBody()}</DropZone>
            </Flex>

            <UploadQueue />
          </Card>
        </Flex>

        <PickerFooter
          hasSelection={Boolean(selectedId)}
          canSelect={Boolean(selectedId)}
          onCancel={onClose}
          onSelect={() => selectedId && onSelect(selectedId)}
        />
      </Card>
    </Dialog>
  );
}

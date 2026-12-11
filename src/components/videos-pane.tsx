import { SearchIcon } from "@sanity/icons/Search";
import { VideoIcon } from "@sanity/icons/Video";
import { Button, Flex } from "@sanity/ui";
import { useToast } from "@sanity/ui/toast";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useVideoList } from "../hooks/use-videos";
import { useSelectionShortcuts } from "../hooks/use-selection-shortcuts";
import { labels } from "../labels";
import { getScopeLabel } from "../lib/filters";
import { selectAsset, type SelectMode } from "../lib/selection";
import { fill } from "../lib/text";
import { getUploadTiles } from "../lib/upload";
import { DeleteVideosDialog } from "./delete-videos-dialog";
import { DropZone } from "./drop-zone";
import { EmptyState } from "./empty-state";
import { ErrorState } from "./error-state";
import { FilterChips } from "./filter-chips";
import { LoadMore } from "./load-more";
import { SelectionBar } from "./selection-bar";
import { ServerUnavailableCard } from "./server-unavailable-card";
import { UploadButton } from "./upload-button";
import { useUploads } from "./upload-context";
import { useVideos, type VideoState } from "./video-context";
import { VideoGrid } from "./video-grid";
import { VideoList } from "./video-list";
import { VideosHeader } from "./videos-header";
import { VideosSkeleton } from "./videos-skeleton";

function EmptyScope({ state }: { state: VideoState }) {
  if (state.scope.type === "all") {
    return (
      <EmptyState
        icon={VideoIcon}
        title={labels.states.emptyLibrary}
        description={labels.states.emptyLibraryHint}
      >
        <UploadButton />
      </EmptyState>
    );
  }

  return (
    <EmptyState
      icon={VideoIcon}
      title={fill(labels.states.emptyScope, {
        scope: getScopeLabel(state.scope),
      })}
    />
  );
}

export function VideosPane() {
  const {
    state,
    selection,
    server,
    retryServer,
    clearRefinements,
    changeSelection,
    setVisible,
  } = useVideos();
  const { items: uploads } = useUploads();
  const toast = useToast();
  const videos = useVideoList();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const openDelete = useCallback(() => setDeleteOpen(true), []);
  const { items, listedFrom, fetchAllIds } = videos;
  const orderedIds = useMemo(() => items.map((video) => video._id), [items]);
  const tiles = useMemo(
    () => getUploadTiles(uploads, new Set(orderedIds), listedFrom),
    [uploads, orderedIds, listedFrom],
  );

  useSelectionShortcuts(orderedIds, openDelete);

  useEffect(() => {
    setVisible({ ids: orderedIds, total: videos.total });
  }, [orderedIds, videos.total, setVisible]);

  const handleSelect = useCallback(
    (id: string, mode: SelectMode) =>
      changeSelection((previous) =>
        selectAsset(previous, id, mode, orderedIds),
      ),
    [changeSelection, orderedIds],
  );

  const handleSelectLoaded = useCallback(
    () =>
      changeSelection({ ids: orderedIds, anchor: orderedIds.at(-1) ?? null }),
    [changeSelection, orderedIds],
  );

  const handleSelectAll = useCallback(() => {
    fetchAllIds().then(
      (ids) => changeSelection({ ids, anchor: ids.at(-1) ?? null }),
      (error: unknown) =>
        toast.push({
          status: "error",
          title: labels.selection.selectAllError,
          description: error instanceof Error ? error.message : undefined,
        }),
    );
  }, [changeSelection, fetchAllIds, toast]);

  const refined =
    state.search.length > 0 || Object.keys(state.filters).length > 0;
  const empty = videos.items.length === 0;

  function renderBody() {
    if (videos.status === "loading") {
      return <VideosSkeleton view={state.view} tileSize={state.tileSize} />;
    }

    if (videos.status === "error") {
      return <ErrorState error={videos.error} onRetry={videos.retry} />;
    }

    if (empty && refined) {
      return (
        <EmptyState
          icon={SearchIcon}
          title={labels.states.noResults}
          description={labels.states.noResultsHint}
        >
          <Button
            mode="ghost"
            text={labels.states.clearFilters}
            fontSize={1}
            padding={2}
            onClick={clearRefinements}
          />
        </EmptyState>
      );
    }

    if (empty && !(state.view === "grid" && tiles.length > 0)) {
      return <EmptyScope state={state} />;
    }

    return (
      <>
        {state.view === "grid" ? (
          <VideoGrid
            videos={videos.items}
            uploads={tiles}
            onSelect={handleSelect}
          />
        ) : (
          <VideoList
            videos={videos.items}
            onSelect={handleSelect}
            onSelectAll={handleSelectLoaded}
          />
        )}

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
    <Flex direction="column" height="fill">
      <VideosHeader
        total={videos.total}
        loading={videos.status === "loading"}
      />

      {selection.ids.length > 1 && (
        <SelectionBar
          total={videos.total}
          onSelectAll={handleSelectAll}
          onDelete={openDelete}
        />
      )}

      <FilterChips />

      <DropZone>
        {server.status === "unavailable" && (
          <ServerUnavailableCard
            message={server.message}
            onRetry={retryServer}
          />
        )}

        {renderBody()}
      </DropZone>

      <DeleteVideosDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
      />
    </Flex>
  );
}

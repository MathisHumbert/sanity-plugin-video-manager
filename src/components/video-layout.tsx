import { Box, Card, Flex, useTheme_v2 } from "@sanity/ui";
import { useEffect, type CSSProperties } from "react";

import { useLayoutMode } from "../hooks/use-layout-mode";
import { DiscardChangesDialog } from "./discard-changes-dialog";
import { Inspector } from "./inspector";
import { Sidebar } from "./sidebar";
import { UploadQueue } from "./upload-queue";
import { useVideos } from "./video-context";
import { VideosPane } from "./videos-pane";

const SIDEBAR_WIDTH = 260;
const INSPECTOR_WIDTH = 360;

const OVERLAY_STYLE: CSSProperties = {
  position: "absolute",
  top: 0,
  bottom: 0,
  zIndex: 3,
};

export function VideoLayout() {
  const { state, update, selection } = useVideos();
  const { compact, narrow } = useLayoutMode();
  const { color } = useTheme_v2();
  const inspectorOpen = selection.ids.length > 0;

  useEffect(() => {
    if (narrow) {
      update({ sidebarOpen: false });
    }
  }, [narrow, state.scope, update]);

  if (narrow) {
    return (
      <Box height="fill" style={{ position: "relative", overflow: "hidden" }}>
        <Card height="fill" overflow="hidden" style={{ position: "relative" }}>
          <VideosPane />

          <UploadQueue />
        </Card>

        {state.sidebarOpen && (
          <>
            <Box
              aria-hidden
              style={{
                ...OVERLAY_STYLE,
                left: 0,
                right: 0,
                background: `color-mix(in srgb, ${color.bg} 60%, transparent)`,
              }}
              onClick={() => update({ sidebarOpen: false })}
            />

            <Card
              borderRight
              shadow={3}
              overflow="hidden"
              style={{
                ...OVERLAY_STYLE,
                left: 0,
                width: `min(${SIDEBAR_WIDTH}px, 85%)`,
              }}
            >
              <Sidebar />
            </Card>
          </>
        )}

        {inspectorOpen && (
          <Card
            borderLeft={!compact}
            shadow={compact ? undefined : 3}
            overflow="hidden"
            style={{
              ...OVERLAY_STYLE,
              right: 0,
              width: compact ? "100%" : INSPECTOR_WIDTH,
            }}
          >
            <Inspector />
          </Card>
        )}

        <DiscardChangesDialog />
      </Box>
    );
  }

  return (
    <Flex height="fill">
      {state.sidebarOpen && (
        <Card
          borderRight
          overflow="hidden"
          style={{ flex: `0 0 ${SIDEBAR_WIDTH}px` }}
        >
          <Sidebar />
        </Card>
      )}

      <Card flex={1} overflow="hidden" style={{ position: "relative" }}>
        <VideosPane />

        <UploadQueue />
      </Card>

      {inspectorOpen && (
        <Card
          borderLeft
          overflow="hidden"
          style={{ flex: `0 0 ${INSPECTOR_WIDTH}px` }}
        >
          <Inspector />
        </Card>
      )}

      <DiscardChangesDialog />
    </Flex>
  );
}

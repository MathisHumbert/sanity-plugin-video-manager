import { Box, Grid, Skeleton, Stack, TextSkeleton } from "@sanity/ui";

import type { ViewMode } from "../lib/preferences";

const SKELETON_COUNT = 12;

type VideosSkeletonProps = {
  view: ViewMode;
  tileSize: number;
};

export function VideosSkeleton({ view, tileSize }: VideosSkeletonProps) {
  const items = Array.from({ length: SKELETON_COUNT }, (_, index) => index);

  if (view === "list") {
    return (
      <Stack gap={2} padding={3}>
        {items.map((item) => (
          <Skeleton key={item} animated radius={2} style={{ height: 33 }} />
        ))}
      </Stack>
    );
  }

  return (
    <Grid
      gap={3}
      padding={3}
      style={{
        gridTemplateColumns: `repeat(auto-fill, minmax(${tileSize}px, 1fr))`,
      }}
    >
      {items.map((item) => (
        <Stack key={item} gap={3} padding={1}>
          <Skeleton animated radius={2} style={{ aspectRatio: "4 / 3" }} />

          <Box paddingX={1}>
            <Stack gap={2}>
              <TextSkeleton animated size={1} style={{ width: "70%" }} />
              <TextSkeleton animated size={0} style={{ width: "45%" }} />
            </Stack>
          </Box>
        </Stack>
      ))}
    </Grid>
  );
}

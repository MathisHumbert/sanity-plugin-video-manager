import { CloseIcon } from "@sanity/icons/Close";
import { WarningOutlineIcon } from "@sanity/icons/WarningOutline";
import { Box, Button, Card, Flex, Grid, Stack, Text } from "@sanity/ui";
import { useToast } from "@sanity/ui/toast";
import { useMemo, useState } from "react";

import { useDirtyReport } from "../hooks/use-dirty-report";
import {
  useVideoMutations,
  type BulkChanges,
} from "../hooks/use-video-mutations";
import { labels } from "../labels";
import { formatBytes, formatDuration, getImageUrl } from "../lib/format";
import { groupReferences } from "../lib/references";
import { countVideoTags } from "../lib/tags";
import { fill, plural } from "../lib/text";
import type { VideoDetails } from "../types";
import { CategoryField } from "./category-field";
import { InspectorFooter } from "./inspector-footer";
import { MetadataRow } from "./metadata-row";
import { PaneHeader } from "./pane-header";
import { useVideos } from "./video-context";

const PREVIEW_COUNT = 4;

const PREVIEW_HEIGHT = 74;

const NO_CHANGES: BulkChanges = { addTags: [], removeTags: [] };

type BulkInspectorProps = {
  videos: VideoDetails[];
  count: number;
  loading: boolean;
};

export function BulkInspector({ videos, count, loading }: BulkInspectorProps) {
  const { clearSelection } = useVideos();
  const { applyToVideos } = useVideoMutations();
  const toast = useToast();
  const [changes, setChanges] = useState<BulkChanges>(NO_CHANGES);
  const [saving, setSaving] = useState(false);
  const counts = useMemo(() => countVideoTags(videos), [videos]);
  const missingPoster = videos.filter((video) => !video.poster).length;
  const documents = groupReferences(
    videos.flatMap((video) => video.references),
  );
  const totalSize = videos.reduce((sum, video) => sum + (video.size ?? 0), 0);
  const totalDuration = videos.reduce(
    (sum, video) => sum + (video.duration ?? 0),
    0,
  );
  const dirty = changes.addTags.length > 0 || changes.removeTags.length > 0;

  useDirtyReport(dirty);

  const tags = [
    ...[...counts.keys()].filter((tag) => !changes.removeTags.includes(tag)),
    ...changes.addTags.filter((tag) => !counts.has(tag)),
  ];

  function getCount(tag: string) {
    if (changes.addTags.includes(tag)) return undefined;

    const tagCount = counts.get(tag) ?? 0;

    return tagCount < videos.length
      ? `${tagCount}/${videos.length}`
      : undefined;
  }

  function addTag(tag: string) {
    setChanges((previous) => ({
      addTags: previous.addTags.includes(tag)
        ? previous.addTags
        : [...previous.addTags, tag],
      removeTags: previous.removeTags.filter((item) => item !== tag),
    }));
  }

  function removeTag(tag: string) {
    setChanges((previous) => ({
      addTags: previous.addTags.filter((item) => item !== tag),
      removeTags: counts.has(tag)
        ? [...previous.removeTags, tag]
        : previous.removeTags,
    }));
  }

  function handleApply() {
    setSaving(true);

    applyToVideos(videos, changes)
      .then(
        () => {
          setChanges(NO_CHANGES);
          toast.push({
            status: "success",
            title: fill(labels.inspector.applied, { count: videos.length }),
          });
        },
        (error: Error) =>
          toast.push({
            status: "error",
            title: labels.inspector.saveError,
            description: error.message,
          }),
      )
      .finally(() => setSaving(false));
  }

  return (
    <Flex direction="column" height="fill">
      <PaneHeader title={fill(labels.inspector.videosSelected, { count })}>
        <Button
          mode="bleed"
          icon={CloseIcon}
          padding={2}
          fontSize={1}
          aria-label={labels.inspector.close}
          onClick={clearSelection}
        />
      </PaneHeader>

      <Box flex={1} overflow="auto">
        <Stack gap={5} padding={4}>
          <Grid gridTemplateColumns={PREVIEW_COUNT} gap={2}>
            {videos.slice(0, PREVIEW_COUNT).map((video) => (
              <Card
                key={video._id}
                tone="transparent"
                radius={2}
                overflow="hidden"
                style={{ height: PREVIEW_HEIGHT }}
              >
                {video.poster && (
                  <img
                    src={getImageUrl(video.poster, 200, PREVIEW_HEIGHT * 2)}
                    alt=""
                    style={{
                      display: "block",
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                )}
              </Card>
            ))}
          </Grid>

          {missingPoster > 0 && (
            <Card tone="caution" border radius={2} padding={3}>
              <Flex gap={3}>
                <Text size={1}>
                  <WarningOutlineIcon />
                </Text>

                <Text size={1}>
                  {fill(labels.inspector.missingPoster, {
                    count: missingPoster,
                  })}
                </Text>
              </Flex>
            </Card>
          )}

          <CategoryField
            tags={tags}
            getCount={getCount}
            onAdd={addTag}
            onRemove={removeTag}
          />

          <Card borderTop paddingTop={4}>
            <Stack gap={3}>
              <MetadataRow
                label={labels.inspector.totalSize}
                value={formatBytes(totalSize)}
              />

              <MetadataRow
                label={labels.inspector.totalDuration}
                value={formatDuration(totalDuration)}
              />

              <MetadataRow
                label={labels.inspector.usedInLabel}
                value={`${documents.length} ${plural(
                  documents.length,
                  labels.inspector.document,
                  labels.inspector.documents,
                )}`}
              />
            </Stack>
          </Card>
        </Stack>
      </Box>

      <InspectorFooter
        dirty={dirty}
        saving={saving || loading}
        saveText={fill(labels.inspector.apply, { count: videos.length })}
        onDiscard={() => setChanges(NO_CHANGES)}
        onSave={handleApply}
      />
    </Flex>
  );
}

import { CloseIcon } from "@sanity/icons/Close";
import { DownloadIcon } from "@sanity/icons/Download";
import { LinkIcon } from "@sanity/icons/Link";
import { Box, Button, Flex, Stack, TextArea, TextInput } from "@sanity/ui";
import { useToast } from "@sanity/ui/toast";
import { useEffect, useMemo, useRef, useState } from "react";

import { useDirtyReport } from "../hooks/use-dirty-report";
import { useVideoMutations } from "../hooks/use-video-mutations";
import { labels } from "../labels";
import {
  formatBytes,
  formatDate,
  formatDimensions,
  formatDuration,
} from "../lib/format";
import { getPlaybackUrl } from "../lib/server";
import {
  isSameForm,
  toFormValues,
  type TextField,
  type VideoFormValues,
} from "../lib/video-form";
import type { VideoDetails } from "../types";
import { CategoryField } from "./category-field";
import { DeleteVideosDialog } from "./delete-videos-dialog";
import { FormField } from "./form-field";
import { InspectorFooter } from "./inspector-footer";
import { MetadataRow } from "./metadata-row";
import { PaneHeader } from "./pane-header";
import { PosterField } from "./poster-field";
import { RenditionSection } from "./rendition-section";
import { useRenditions } from "./rendition-context";
import { UsageList } from "./usage-list";
import { useVideos } from "./video-context";
import { VideoPlayer } from "./video-player";

type SingleInspectorProps = {
  video: VideoDetails;
};

export function SingleInspector({ video }: SingleInspectorProps) {
  const { server, clearSelection, permissions } = useVideos();
  const { saveVideo } = useVideoMutations();
  const { enabled: renditionsEnabled } = useRenditions();
  const toast = useToast();
  const playerRef = useRef<HTMLVideoElement>(null);
  const initial = useMemo(() => toFormValues(video), [video]);
  const [base, setBase] = useState(initial);
  const [values, setValues] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const readOnly = !permissions.canEdit;
  const dirty = !isSameForm(values, base);
  const playbackUrl =
    server.status === "ready"
      ? getPlaybackUrl(server.config.cdnUrl, video.storageKey)
      : undefined;

  useDirtyReport(dirty);

  useEffect(() => {
    if (dirty) return;

    setBase(initial);
    setValues(initial);
  }, [initial]);

  function setField(field: TextField, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
  }

  function setTags(update: (tags: string[]) => string[]) {
    setValues((previous) => ({ ...previous, tags: update(previous.tags) }));
  }

  function handleSave() {
    const saved: VideoFormValues = values;

    setSaving(true);

    saveVideo(video, saved)
      .then(
        () => {
          setBase(saved);
          toast.push({ status: "success", title: labels.inspector.saved });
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

  function handleCopyUrl() {
    if (!playbackUrl) return;

    navigator.clipboard
      .writeText(playbackUrl)
      .then(() =>
        toast.push({ status: "success", title: labels.inspector.urlCopied }),
      );
  }

  return (
    <Flex direction="column" height="fill">
      <PaneHeader title={video.title || video.filename || video._id}>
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
          <Stack gap={2}>
            <VideoPlayer video={video} playerRef={playerRef} />

            <Flex gap={1}>
              <Button
                mode="ghost"
                icon={LinkIcon}
                text={labels.inspector.copyUrl}
                fontSize={1}
                padding={2}
                disabled={!playbackUrl}
                onClick={handleCopyUrl}
              />

              <Box flex={1} />

              {playbackUrl && (
                <Button
                  as="a"
                  mode="ghost"
                  icon={DownloadIcon}
                  fontSize={1}
                  padding={2}
                  href={playbackUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={labels.inspector.download}
                />
              )}
            </Flex>
          </Stack>

          <FormField title={labels.inspector.titleField}>
            <TextInput
              value={values.title}
              readOnly={readOnly}
              onChange={(event) => setField("title", event.currentTarget.value)}
            />
          </FormField>

          <FormField
            title={labels.inspector.altText}
            description={labels.inspector.altTextHint}
          >
            <TextInput
              value={values.altText}
              readOnly={readOnly}
              placeholder={labels.inspector.altTextPlaceholder}
              onChange={(event) =>
                setField("altText", event.currentTarget.value)
              }
            />
          </FormField>

          <FormField title={labels.inspector.description}>
            <TextArea
              rows={3}
              value={values.description}
              readOnly={readOnly}
              onChange={(event) =>
                setField("description", event.currentTarget.value)
              }
            />
          </FormField>

          <PosterField video={video} playerRef={playerRef} />

          <CategoryField
            tags={values.tags}
            onAdd={(tag) =>
              setTags((tags) => (tags.includes(tag) ? tags : [...tags, tag]))
            }
            onRemove={(tag) =>
              setTags((tags) => tags.filter((item) => item !== tag))
            }
          />

          <UsageList references={video.references} />

          {renditionsEnabled && <RenditionSection video={video} />}

          <Stack gap={3}>
            {video.duration !== undefined && (
              <MetadataRow
                label={labels.inspector.duration}
                value={formatDuration(video.duration)}
              />
            )}

            {video.width && video.height && (
              <MetadataRow
                label={labels.inspector.dimensions}
                value={formatDimensions(video.width, video.height)}
              />
            )}

            <MetadataRow
              label={labels.inspector.sizeType}
              value={[
                video.size !== undefined ? formatBytes(video.size) : undefined,
                video.contentType,
              ]
                .filter(Boolean)
                .join(" · ")}
            />

            <MetadataRow
              label={labels.inspector.uploaded}
              value={formatDate(video.uploadedAt ?? video._createdAt)}
            />

            {video.uploadedBy && (
              <MetadataRow
                label={labels.inspector.uploadedBy}
                value={video.uploadedBy}
              />
            )}
          </Stack>
        </Stack>
      </Box>

      <InspectorFooter
        dirty={dirty}
        canSave={dirty && values.title.trim().length > 0}
        saving={saving}
        saveText={labels.inspector.save}
        onDiscard={() => setValues(base)}
        onSave={handleSave}
        deleteBlocked={
          !permissions.canDelete
            ? labels.permissions.cannotDelete
            : server.status !== "ready"
              ? labels.server.unavailable
              : video.usage > 0
                ? labels.deletion.deleteBlocked
                : null
        }
        onDelete={() => setDeleteOpen(true)}
      />

      <DeleteVideosDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
      />
    </Flex>
  );
}

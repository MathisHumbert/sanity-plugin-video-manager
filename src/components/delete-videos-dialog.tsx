import { Box, Button, Dialog, Flex, Text } from "@sanity/ui";
import { useToast } from "@sanity/ui/toast";
import { useState } from "react";

import { useDeleteVideos } from "../hooks/use-delete-videos";
import { labels } from "../labels";
import { EMPTY_SELECTION } from "../lib/selection";
import { fill, plural } from "../lib/text";
import { useVideos } from "./video-context";

type DeleteVideosDialogProps = {
  open: boolean;
  onClose: () => void;
};

export function DeleteVideosDialog({ open, onClose }: DeleteVideosDialogProps) {
  const {
    selection,
    selectedVideos,
    selectedLoading,
    changeSelection,
    setDirty,
  } = useVideos();
  const deleteVideos = useDeleteVideos();
  const toast = useToast();
  const [deleting, setDeleting] = useState(false);

  if (!open) return null;

  const count = selection.ids.length;
  const videosLabel = plural(
    count,
    labels.deletion.video,
    labels.deletion.videos,
  );
  const usedCount = selectedVideos.filter((video) => video.usage > 0).length;
  const ready = !selectedLoading && selectedVideos.length === count;

  async function handleDelete() {
    setDeleting(true);

    const result = await deleteVideos(selectedVideos);

    if (result.deleted > 0) {
      setDirty(false);
      changeSelection(EMPTY_SELECTION);
      toast.push({
        status: "success",
        title: fill(labels.deletion.deleted, {
          count: result.deleted,
          videos: plural(
            result.deleted,
            labels.deletion.video,
            labels.deletion.videos,
          ),
        }),
      });
    }

    if (result.filesLeft) {
      toast.push({ status: "warning", title: labels.deletion.filesLeft });
    }

    if (result.error) {
      toast.push({
        status: "error",
        title: labels.deletion.error,
        description: result.error.message,
      });
    } else {
      onClose();
    }

    setDeleting(false);
  }

  return (
    <Dialog
      id="video-delete-videos"
      header={fill(labels.deletion.title, { count, videos: videosLabel })}
      width={1}
      onClose={onClose}
      footer={
        <Flex justify="flex-end" gap={2} padding={3}>
          <Button
            mode="bleed"
            text={
              usedCount > 0 ? labels.deletion.close : labels.deletion.cancel
            }
            onClick={onClose}
          />

          {usedCount === 0 && (
            <Button
              tone="critical"
              text={labels.deletion.confirm}
              disabled={!ready || deleting}
              loading={deleting}
              onClick={handleDelete}
            />
          )}
        </Flex>
      }
    >
      <Box padding={4}>
        <Text size={1}>
          {usedCount > 0
            ? fill(labels.deletion.blocked, { count: usedCount })
            : labels.deletion.body}
        </Text>
      </Box>
    </Dialog>
  );
}

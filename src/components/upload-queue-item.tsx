import { CheckmarkCircleIcon } from "@sanity/icons/CheckmarkCircle";
import { CloseIcon } from "@sanity/icons/Close";
import { RetryIcon } from "@sanity/icons/Retry";
import { Box, Button, Card, Flex, Stack, Text } from "@sanity/ui";

import { labels } from "../labels";
import {
  describeUpload,
  isActive,
  isFinished,
  type UploadItem,
} from "../lib/upload";
import { ProgressBar } from "./progress-bar";
import { useUploads } from "./upload-context";
import { UploadThumbnail } from "./upload-thumbnail";

type UploadQueueItemProps = {
  item: UploadItem;
};

export function UploadQueueItem({ item }: UploadQueueItemProps) {
  const { limits, retry, remove } = useUploads();
  const failed =
    item.status === "error" ||
    item.status === "tooLarge" ||
    item.status === "unsupported";
  const tone = failed
    ? "critical"
    : item.status === "duplicate"
      ? "caution"
      : "default";
  const removeLabel = isActive(item)
    ? labels.upload.cancel
    : labels.upload.remove;

  function renderStatus() {
    if (item.status === "uploading") {
      return (
        <Flex align="center" gap={2}>
          <ProgressBar value={item.progress} />

          <Text size={0} muted>
            {item.progress}%
          </Text>
        </Flex>
      );
    }

    return (
      <Card tone={tone} style={{ background: "none" }}>
        <Text size={0} muted textOverflow="ellipsis">
          {item.status === "queued"
            ? labels.upload.queued
            : limits
              ? describeUpload(item, limits)
              : ""}
        </Text>
      </Card>
    );
  }

  function renderActions() {
    if (isFinished(item)) {
      return (
        <Card tone="positive" padding={1} style={{ background: "none" }}>
          <Text size={1} muted={item.status === "duplicate"}>
            <CheckmarkCircleIcon />
          </Text>
        </Card>
      );
    }

    return (
      <Flex gap={1}>
        {item.status === "error" && (
          <Button
            mode="bleed"
            icon={RetryIcon}
            padding={1}
            fontSize={1}
            aria-label={labels.upload.retry}
            title={labels.upload.retry}
            onClick={() => retry(item.id)}
          />
        )}

        <Button
          mode="bleed"
          icon={CloseIcon}
          padding={1}
          fontSize={1}
          aria-label={removeLabel}
          title={removeLabel}
          onClick={() => remove(item.id)}
        />
      </Flex>
    );
  }

  return (
    <Flex align="center" gap={3} paddingY={1} paddingLeft={1} paddingRight={2}>
      <UploadThumbnail
        item={item}
        iconSize={1}
        style={{ width: 33, height: 33 }}
      />

      <Stack gap={2} flex={1} style={{ minWidth: 0 }}>
        <Text size={1} weight="medium" textOverflow="ellipsis">
          {item.file.name}
        </Text>

        {renderStatus()}
      </Stack>

      <Box flex="none">{renderActions()}</Box>
    </Flex>
  );
}

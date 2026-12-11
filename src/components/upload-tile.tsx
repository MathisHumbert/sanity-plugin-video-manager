import { ErrorOutlineIcon } from "@sanity/icons/ErrorOutline";
import { Card, Flex, Stack, Text, useTheme_v2 } from "@sanity/ui";
import type { CSSProperties } from "react";

import { labels } from "../labels";
import { describeUpload, type UploadItem } from "../lib/upload";
import { ProgressBar } from "./progress-bar";
import { useUploads } from "./upload-context";
import { UploadThumbnail } from "./upload-thumbnail";

type UploadTileProps = {
  item: UploadItem;
};

const OVERLAY_STYLE: CSSProperties = { position: "absolute", inset: 0 };

export function UploadTile({ item }: UploadTileProps) {
  const { limits } = useUploads();
  const { color } = useTheme_v2();
  const failed =
    item.status === "error" ||
    item.status === "tooLarge" ||
    item.status === "unsupported";
  const duplicate = item.status === "duplicate";
  const queued = item.status === "queued";
  const tone = failed ? "critical" : duplicate ? "caution" : "default";

  function renderOverlay() {
    if (failed) {
      return (
        <Card tone="critical" style={OVERLAY_STYLE}>
          <Flex
            direction="column"
            align="center"
            justify="center"
            gap={3}
            height="fill"
          >
            <Text size={3}>
              <ErrorOutlineIcon />
            </Text>

            <Text size={1} weight="medium">
              {labels.upload.failed}
            </Text>
          </Flex>
        </Card>
      );
    }

    return (
      <Flex
        direction="column"
        align="center"
        justify="center"
        gap={3}
        style={{ ...OVERLAY_STYLE, background: color.backdrop }}
      >
        <Text size={1} weight="medium" muted={queued}>
          {queued ? labels.upload.queued : `${item.progress}%`}
        </Text>

        <ProgressBar value={item.progress} width={120} />
      </Flex>
    );
  }

  return (
    <Card padding={1} radius={3}>
      <Stack gap={2}>
        <UploadThumbnail
          item={item}
          iconSize={4}
          style={{ aspectRatio: "4 / 3" }}
        >
          {renderOverlay()}
        </UploadThumbnail>

        <Stack gap={2} paddingX={1} paddingTop={1} paddingBottom={2}>
          <Text size={1} weight="medium" textOverflow="ellipsis">
            {item.file.name}
          </Text>

          <Card tone={tone} style={{ background: "none" }}>
            <Text size={0} muted textOverflow="ellipsis">
              {limits ? describeUpload(item, limits) : ""}
            </Text>
          </Card>
        </Stack>
      </Stack>
    </Card>
  );
}

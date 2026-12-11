import { ChevronDownIcon } from "@sanity/icons/ChevronDown";
import { ChevronUpIcon } from "@sanity/icons/ChevronUp";
import { CloseIcon } from "@sanity/icons/Close";
import { Box, Button, Card, Flex, Stack, Text } from "@sanity/ui";
import { useState } from "react";

import { useLayoutMode } from "../hooks/use-layout-mode";
import { labels } from "../labels";
import { fill, plural } from "../lib/text";
import { summarizeUploads } from "../lib/upload";
import { useUploads } from "./upload-context";
import { UploadQueueItem } from "./upload-queue-item";

export function UploadQueue() {
  const { items, clear } = useUploads();
  const { compact } = useLayoutMode();
  const [collapsed, setCollapsed] = useState(false);

  if (items.length === 0) return null;

  const summary = summarizeUploads(items);
  const files = plural(summary.total, labels.upload.file, labels.upload.files);
  const title =
    summary.active > 0
      ? fill(labels.upload.queueActive, {
          current: summary.current,
          total: summary.total,
          files,
        })
      : fill(labels.upload.queueDone, {
          count: summary.finished,
          total: summary.total,
          files,
        });

  return (
    <Card
      shadow={3}
      radius={3}
      style={{
        position: "absolute",
        right: 12,
        bottom: 12,
        ...(compact ? { left: 12 } : { width: 360 }),
        zIndex: 1,
      }}
    >
      <Flex
        align="center"
        gap={2}
        paddingY={2}
        paddingLeft={3}
        paddingRight={2}
        style={{ minHeight: 49 }}
      >
        <Box flex={1}>
          <Text size={1} weight="semibold">
            {title}
          </Text>
        </Box>

        <Button
          mode="bleed"
          icon={collapsed ? ChevronUpIcon : ChevronDownIcon}
          padding={1}
          fontSize={1}
          aria-label={collapsed ? labels.upload.expand : labels.upload.collapse}
          onClick={() => setCollapsed((value) => !value)}
        />

        {summary.active === 0 && (
          <Button
            mode="bleed"
            icon={CloseIcon}
            padding={1}
            fontSize={1}
            aria-label={labels.upload.close}
            onClick={clear}
          />
        )}
      </Flex>

      {!collapsed && (
        <Card borderTop style={{ maxHeight: 280, overflowY: "auto" }}>
          <Stack padding={1} gap={1}>
            {items.map((item) => (
              <UploadQueueItem key={item.id} item={item} />
            ))}
          </Stack>
        </Card>
      )}
    </Card>
  );
}

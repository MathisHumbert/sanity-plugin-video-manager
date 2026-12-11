import { UploadIcon } from "@sanity/icons/Upload";
import { Box, Card, Flex, Text, useTheme_v2 } from "@sanity/ui";
import { useRef, useState, type DragEvent, type ReactNode } from "react";

import { labels } from "../labels";
import { fill, plural } from "../lib/text";
import { useUploads } from "./upload-context";
import { useVideos } from "./video-context";

type DropZoneProps = {
  children: ReactNode;
};

export function DropZone({ children }: DropZoneProps) {
  const { limits, addFiles } = useUploads();
  const { state, permissions } = useVideos();
  const { color } = useTheme_v2();
  const [count, setCount] = useState(0);
  const depth = useRef(0);
  const tagName = state.scope.type === "tag" ? state.scope.name : undefined;
  const message = fill(tagName ? labels.upload.dropTo : labels.upload.drop, {
    count,
    files: plural(count, labels.upload.file, labels.upload.files),
  });

  function hasFiles(event: DragEvent) {
    return (
      permissions.canUpload &&
      Boolean(limits) &&
      event.dataTransfer.types.includes("Files")
    );
  }

  function reset() {
    depth.current = 0;
    setCount(0);
  }

  return (
    <Box
      flex={1}
      style={{ position: "relative", minHeight: 0 }}
      onDragEnter={(event) => {
        if (!hasFiles(event)) return;

        event.preventDefault();
        depth.current += 1;
        setCount(Math.max(event.dataTransfer.items.length, 1));
      }}
      onDragOver={(event) => {
        if (!hasFiles(event)) return;

        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
      }}
      onDragLeave={(event) => {
        if (!hasFiles(event)) return;

        depth.current -= 1;

        if (depth.current <= 0) {
          reset();
        }
      }}
      onDrop={(event) => {
        if (!hasFiles(event)) return;

        event.preventDefault();
        reset();
        addFiles(Array.from(event.dataTransfer.files));
      }}
    >
      <Box height="fill" overflow="auto">
        {children}
      </Box>

      {count > 0 && (
        <Flex
          align="flex-end"
          justify="center"
          padding={4}
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 2,
            pointerEvents: "none",
            background: `color-mix(in srgb, ${color.bg} 82%, transparent)`,
          }}
        >
          <Card shadow={2} radius={3} paddingX={3} paddingY={2}>
            <Flex align="center" gap={2}>
              <Text size={1}>
                <UploadIcon />
              </Text>

              <Text size={1} weight="medium">
                {message}
                {tagName && <strong> {tagName}</strong>}
              </Text>
            </Flex>
          </Card>
        </Flex>
      )}
    </Box>
  );
}

import { PlayIcon } from "@sanity/icons/Play";
import { Card, Flex, Text } from "@sanity/ui";
import type { CSSProperties, ReactNode } from "react";

import type { UploadItem } from "../lib/upload";

type UploadThumbnailProps = {
  item: UploadItem;
  style: CSSProperties;
  iconSize: number;
  children?: ReactNode;
};

export function UploadThumbnail({
  item,
  style,
  iconSize,
  children,
}: UploadThumbnailProps) {
  return (
    <Card
      tone="transparent"
      radius={2}
      overflow="hidden"
      style={{ position: "relative", flexShrink: 0, ...style }}
    >
      {item.previewUrl ? (
        <img
          src={item.previewUrl}
          alt=""
          style={{
            display: "block",
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      ) : (
        <Flex align="center" justify="center" height="fill">
          <Text size={iconSize} muted>
            <PlayIcon />
          </Text>
        </Flex>
      )}

      {children}
    </Card>
  );
}

import { Box, Flex, Text } from "@sanity/ui";
import type { ReactNode } from "react";

export const LIST_COLUMNS = {
  checkbox: 33,
  duration: 80,
  dimensions: 108,
  size: 84,
  usage: 100,
  uploaded: 120,
  renditions: 120,
};

export type ListColumnKey =
  "duration" | "dimensions" | "size" | "usage" | "uploaded" | "renditions";

export function getListColumnKeys(
  compact: boolean,
  renditions: boolean,
): ListColumnKey[] {
  if (compact) {
    return ["size"];
  }

  const keys: ListColumnKey[] = [
    "duration",
    "dimensions",
    "size",
    "usage",
    "uploaded",
  ];

  return renditions ? [...keys, "renditions"] : keys;
}

type ListCellProps = {
  width: number;
  children: ReactNode;
};

export function ListCell({ width, children }: ListCellProps) {
  return (
    <Box style={{ width, flexShrink: 0 }}>
      {typeof children === "string" ? (
        <Text size={1} muted textOverflow="ellipsis">
          {children}
        </Text>
      ) : (
        <Flex>{children}</Flex>
      )}
    </Box>
  );
}

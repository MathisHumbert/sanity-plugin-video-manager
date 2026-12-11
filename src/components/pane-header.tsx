import { Box, Card, Flex, Text } from "@sanity/ui";
import type { ReactNode } from "react";

const PANE_HEADER_HEIGHT = 49;

type PaneHeaderProps = {
  title?: string;
  leading?: ReactNode;
  count?: ReactNode;
  children?: ReactNode;
};

export function PaneHeader({
  title,
  leading,
  count,
  children,
}: PaneHeaderProps) {
  return (
    <Card
      borderBottom
      paddingX={3}
      style={{ flexShrink: 0, height: PANE_HEADER_HEIGHT }}
    >
      <Flex align="center" gap={2} height="fill">
        {leading}

        {title && (
          <Flex align="center" gap={2} flex={1} style={{ minWidth: 0 }}>
            <Box style={{ minWidth: 0 }}>
              <Text size={1} weight="semibold" textOverflow="ellipsis">
                {title}
              </Text>
            </Box>

            {count !== undefined && (
              <Text size={1} muted>
                {count}
              </Text>
            )}
          </Flex>
        )}

        {children}
      </Flex>
    </Card>
  );
}

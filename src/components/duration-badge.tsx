import { PlayIcon } from "@sanity/icons/Play";
import { Box, Flex, Text } from "@sanity/ui";

import { formatDuration } from "../lib/format";

const BADGE_BACKGROUND = "rgba(0, 0, 0, 0.6)";
const BADGE_COLOR = "#fff";

type DurationBadgeProps = {
  seconds: number;
};

export function DurationBadge({ seconds }: DurationBadgeProps) {
  return (
    <Box
      padding={1}
      style={{
        position: "absolute",
        right: 8,
        bottom: 8,
        borderRadius: 3,
        background: BADGE_BACKGROUND,
      }}
    >
      <Flex align="center" gap={1}>
        <Text size={0} style={{ color: BADGE_COLOR }}>
          <PlayIcon />
        </Text>

        <Text size={0} weight="medium" style={{ color: BADGE_COLOR }}>
          {formatDuration(seconds)}
        </Text>
      </Flex>
    </Box>
  );
}

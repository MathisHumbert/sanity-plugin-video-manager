import { Box, Button, Card, Flex, Stack, Text } from "@sanity/ui";

import { labels } from "../labels";

type ServerUnavailableCardProps = {
  message: string;
  onRetry: () => void;
};

export function ServerUnavailableCard({
  message,
  onRetry,
}: ServerUnavailableCardProps) {
  return (
    <Box paddingX={3} paddingTop={3}>
      <Card tone="critical" border radius={3} padding={4}>
        <Stack gap={4}>
          <Stack gap={3}>
            <Text size={1} weight="semibold">
              {labels.server.unavailable}
            </Text>

            <Text size={1} muted>
              {labels.server.unavailableBody}
            </Text>
          </Stack>

          <Flex gap={2}>
            <Button
              mode="ghost"
              tone="critical"
              text={labels.server.checkAgain}
              fontSize={1}
              padding={2}
              onClick={onRetry}
            />

            <Button
              as="a"
              mode="bleed"
              tone="critical"
              text={labels.server.setupGuide}
              href={labels.server.setupGuideUrl}
              target="_blank"
              rel="noopener noreferrer"
              fontSize={1}
              padding={2}
            />
          </Flex>

          <Text size={0} muted>
            <code>{message}</code>
          </Text>
        </Stack>
      </Card>
    </Box>
  );
}

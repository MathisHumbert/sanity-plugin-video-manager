import { ErrorOutlineIcon } from "@sanity/icons/ErrorOutline";
import { SyncIcon } from "@sanity/icons/Sync";
import { Button, Card, Flex, Stack, Text } from "@sanity/ui";

import { labels } from "../labels";

type ErrorStateProps = {
  error: Error | null;
  onRetry: () => void;
};

export function ErrorState({ error, onRetry }: ErrorStateProps) {
  return (
    <Flex align="center" justify="center" padding={5} height="fill">
      <Card tone="critical" border radius={3} padding={5}>
        <Stack gap={4} style={{ maxWidth: 320 }}>
          <Text size={3} align="center">
            <ErrorOutlineIcon />
          </Text>

          <Stack gap={3}>
            <Text size={1} weight="semibold" align="center">
              {labels.states.errorTitle}
            </Text>

            <Text size={1} muted align="center">
              {labels.states.errorHint}
            </Text>
          </Stack>

          <Flex justify="center">
            <Button
              tone="critical"
              icon={SyncIcon}
              text={labels.states.retry}
              fontSize={1}
              padding={2}
              onClick={onRetry}
            />
          </Flex>

          {error?.message && (
            <Text size={0} muted align="center">
              {error.message}
            </Text>
          )}
        </Stack>
      </Card>
    </Flex>
  );
}

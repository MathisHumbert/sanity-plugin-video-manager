import { Box, Button, Dialog, Flex, Text } from "@sanity/ui";

import { labels } from "../labels";
import { useVideos } from "./video-context";

export function DiscardChangesDialog() {
  const { pendingChange, confirmChange, cancelChange } = useVideos();

  if (!pendingChange) return null;

  return (
    <Dialog
      id="video-discard-changes"
      header={labels.dialogs.discardTitle}
      width={1}
      onClose={cancelChange}
      footer={
        <Flex justify="flex-end" gap={2} padding={3}>
          <Button
            mode="bleed"
            text={labels.dialogs.keepEditing}
            onClick={cancelChange}
          />
          <Button
            tone="critical"
            text={labels.dialogs.discard}
            onClick={confirmChange}
          />
        </Flex>
      }
    >
      <Box padding={4}>
        <Text size={1}>{labels.dialogs.discardBody}</Text>
      </Box>
    </Dialog>
  );
}

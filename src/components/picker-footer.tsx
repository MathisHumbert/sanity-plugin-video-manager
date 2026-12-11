import { Box, Button, Card, Flex, Text } from "@sanity/ui";

import { useLayoutMode } from "../hooks/use-layout-mode";
import { labels } from "../labels";

type PickerFooterProps = {
  hasSelection: boolean;
  canSelect: boolean;
  onCancel: () => void;
  onSelect: () => void;
};

export function PickerFooter({
  hasSelection,
  canSelect,
  onCancel,
  onSelect,
}: PickerFooterProps) {
  const { compact } = useLayoutMode();

  return (
    <Card borderTop paddingLeft={4} paddingRight={3} style={{ height: 49 }}>
      <Flex align="center" gap={2} height="fill">
        {hasSelection && (
          <Text size={1} weight="medium">
            {labels.picker.selected}
          </Text>
        )}

        <Box flex={1} style={{ minWidth: 0 }}>
          {!compact && (
            <Text size={1} muted textOverflow="ellipsis">
              {hasSelection ? `· ${labels.picker.hint}` : labels.picker.hint}
            </Text>
          )}
        </Box>

        <Button
          mode="bleed"
          text={labels.picker.cancel}
          fontSize={1}
          padding={2}
          onClick={onCancel}
        />

        <Button
          tone="primary"
          text={labels.picker.select}
          fontSize={1}
          padding={2}
          disabled={!canSelect}
          onClick={onSelect}
        />
      </Flex>
    </Card>
  );
}

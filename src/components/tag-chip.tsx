import { CloseIcon } from "@sanity/icons/Close";
import { Box, Button, Card, Flex, Text } from "@sanity/ui";

import { labels } from "../labels";
import { fill } from "../lib/text";

type TagChipProps = {
  name: string;
  count?: string;
  onRemove?: () => void;
};

export function TagChip({ name, count, onRemove }: TagChipProps) {
  return (
    <Card tone="transparent" border radius={2} paddingLeft={2}>
      <Flex align="center" gap={1}>
        <Text size={1}>{name}</Text>

        {count && (
          <Text size={0} muted>
            {count}
          </Text>
        )}

        {onRemove ? (
          <Button
            mode="bleed"
            icon={CloseIcon}
            fontSize={1}
            padding={2}
            aria-label={fill(labels.categories.remove, { name })}
            onClick={onRemove}
          />
        ) : (
          <Box paddingRight={2} />
        )}
      </Flex>
    </Card>
  );
}

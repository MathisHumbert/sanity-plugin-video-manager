import { CloseIcon } from "@sanity/icons/Close";
import { Button, Card, Flex, Text } from "@sanity/ui";

import { labels } from "../labels";

type FilterChipProps = {
  label: string;
  value: string;
  onRemove: () => void;
};

export function FilterChip({ label, value, onRemove }: FilterChipProps) {
  return (
    <Card tone="primary" border radius={2} paddingLeft={2}>
      <Flex align="center" gap={1}>
        <Text size={1} muted>
          {label}
        </Text>

        <Text size={1} weight="medium">
          {value}
        </Text>

        <Button
          mode="bleed"
          tone="primary"
          icon={CloseIcon}
          fontSize={1}
          padding={2}
          aria-label={`${labels.filters.remove}: ${label}`}
          onClick={onRemove}
        />
      </Flex>
    </Card>
  );
}

import { Flex, Text } from "@sanity/ui";

type MetadataRowProps = {
  label: string;
  value: string;
};

export function MetadataRow({ label, value }: MetadataRowProps) {
  return (
    <Flex justify="space-between" gap={3}>
      <Text size={1} muted>
        {label}
      </Text>

      <Text size={1} align="right">
        {value}
      </Text>
    </Flex>
  );
}

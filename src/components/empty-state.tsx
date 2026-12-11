import { Flex, Stack, Text } from "@sanity/ui";
import type { ComponentType, ReactNode } from "react";

type EmptyStateProps = {
  title: string;
  icon?: ComponentType;
  description?: string;
  children?: ReactNode;
};

export function EmptyState({
  title,
  icon: Icon,
  description,
  children,
}: EmptyStateProps) {
  return (
    <Flex align="center" justify="center" flex={1} padding={5} height="fill">
      <Stack gap={4} style={{ maxWidth: 360 }}>
        {Icon && (
          <Text size={4} muted align="center">
            <Icon />
          </Text>
        )}

        <Stack gap={3}>
          <Text size={1} weight="semibold" align="center">
            {title}
          </Text>

          {description && (
            <Text size={1} muted align="center">
              {description}
            </Text>
          )}
        </Stack>

        {children && (
          <Flex justify="center" gap={2}>
            {children}
          </Flex>
        )}
      </Stack>
    </Flex>
  );
}

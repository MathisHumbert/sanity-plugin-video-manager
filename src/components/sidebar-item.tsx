import { Box, Card, Flex, Text } from "@sanity/ui";
import type { ComponentType } from "react";

import { getScopeLabel, isSameScope, type Scope } from "../lib/filters";
import { CautionBadge } from "./caution-badge";
import { useVideos } from "./video-context";

type SidebarItemProps = {
  icon: ComponentType;
  scope: Scope;
  count?: number;
  attention?: boolean;
};

export function SidebarItem({
  icon: Icon,
  scope,
  count,
  attention,
}: SidebarItemProps) {
  const { state, update } = useVideos();
  const selected = isSameScope(state.scope, scope);

  return (
    <Card
      as="button"
      type="button"
      radius={2}
      paddingX={2}
      paddingY={3}
      selected={selected}
      onClick={() => update({ scope })}
    >
      <Flex align="center" gap={2}>
        <Text size={1}>
          <Icon />
        </Text>

        <Box flex={1} style={{ minWidth: 0 }}>
          <Text size={1} textOverflow="ellipsis">
            {getScopeLabel(scope)}
          </Text>
        </Box>

        {count !== undefined &&
          (attention && count > 0 ? (
            <Flex align="center" style={{ margin: "-4px 0" }}>
              <CautionBadge>{count}</CautionBadge>
            </Flex>
          ) : (
            <Text size={0} muted>
              {count}
            </Text>
          ))}
      </Flex>
    </Card>
  );
}

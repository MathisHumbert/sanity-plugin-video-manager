import { Box, Button, Card, Flex, Text } from "@sanity/ui";
import { Tooltip } from "@sanity/ui/tooltip";

import { labels } from "../labels";
import { useVideos } from "./video-context";

type InspectorFooterProps = {
  dirty: boolean;
  canSave?: boolean;
  saving: boolean;
  saveText: string;
  onDiscard: () => void;
  onSave: () => void;
  onDelete?: () => void;
  deleteBlocked?: string | null;
};

export function InspectorFooter({
  dirty,
  canSave = dirty,
  saving,
  saveText,
  onDiscard,
  onSave,
  onDelete,
  deleteBlocked,
}: InspectorFooterProps) {
  const { permissions } = useVideos();
  const canEdit = permissions.canEdit;

  return (
    <Card borderTop paddingX={3} style={{ flexShrink: 0, height: 49 }}>
      <Flex align="center" gap={2} height="fill">
        {onDelete && (
          <Tooltip
            disabled={!deleteBlocked}
            portal
            content={
              <Box padding={2}>
                <Text size={1}>{deleteBlocked}</Text>
              </Box>
            }
          >
            <span>
              <Button
                mode="bleed"
                tone="critical"
                text={labels.deletion.delete}
                fontSize={1}
                padding={2}
                disabled={Boolean(deleteBlocked)}
                onClick={onDelete}
              />
            </span>
          </Tooltip>
        )}

        <Box flex={1} />

        {!canEdit && (
          <Text size={1} muted>
            {labels.permissions.readOnly}
          </Text>
        )}

        {canEdit && dirty && (
          <>
            <Text size={1} muted>
              {labels.inspector.unsaved}
            </Text>

            <Button
              mode="bleed"
              text={labels.inspector.discard}
              fontSize={1}
              padding={2}
              disabled={saving}
              onClick={onDiscard}
            />
          </>
        )}

        {canEdit && (
          <Button
            tone="primary"
            text={saveText}
            fontSize={1}
            padding={2}
            disabled={!canSave || saving}
            loading={saving}
            onClick={onSave}
          />
        )}
      </Flex>
    </Card>
  );
}

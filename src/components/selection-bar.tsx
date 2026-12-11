import { CloseIcon } from "@sanity/icons/Close";
import { StackIcon } from "@sanity/icons/Stack";
import { TagIcon } from "@sanity/icons/Tag";
import { TrashIcon } from "@sanity/icons/Trash";
import { Box, Button, Card, Flex, Text } from "@sanity/ui";
import { Menu, MenuButton, MenuItem } from "@sanity/ui/menu";
import { Tooltip } from "@sanity/ui/tooltip";

import { useAddToCategory } from "../hooks/use-add-to-category";
import { useLayoutMode } from "../hooks/use-layout-mode";
import { useLibraryCounts } from "../hooks/use-library-counts";
import { labels } from "../labels";
import { fill } from "../lib/text";
import { useRenditions } from "./rendition-context";
import { useVideos } from "./video-context";

type SelectionBarProps = {
  total: number;
  onSelectAll: () => void;
  onDelete: () => void;
};

export function SelectionBar({
  total,
  onSelectAll,
  onDelete,
}: SelectionBarProps) {
  const { selection, selectedVideos, server, clearSelection, permissions } =
    useVideos();
  const { compact } = useLayoutMode();
  const tags = useLibraryCounts()?.tags ?? [];
  const addToCategory = useAddToCategory();
  const renditions = useRenditions();
  const count = selection.ids.length;
  const usedCount = selectedVideos.filter((video) => video.usage > 0).length;
  const readOnly = !permissions.canEdit;
  const deleteReason = !permissions.canDelete
    ? labels.permissions.cannotDelete
    : server.status !== "ready"
      ? labels.server.unavailable
      : usedCount > 0
        ? fill(labels.deletion.selectionBlocked, { count: usedCount })
        : null;

  return (
    <Box paddingX={3} paddingTop={2}>
      <Card tone="primary" border radius={2} paddingY={1} paddingX={2}>
        <Flex align="center" gap={2}>
          <Box paddingLeft={1}>
            <Text size={1} weight="semibold">
              {fill(
                compact
                  ? labels.selection.selectedShort
                  : labels.selection.selected,
                { count },
              )}
            </Text>
          </Box>

          {count < total && (
            <Button
              mode="bleed"
              tone="primary"
              text={
                compact
                  ? labels.selection.selectAllShort
                  : fill(labels.selection.selectAllCount, { count: total })
              }
              fontSize={1}
              padding={2}
              onClick={onSelectAll}
            />
          )}

          <Box flex={1} />

          <Tooltip
            disabled={!readOnly}
            portal
            content={
              <Box padding={2}>
                <Text size={1}>{labels.permissions.readOnly}</Text>
              </Box>
            }
          >
            <span>
              <MenuButton
                id="video-selection-category-menu"
                button={
                  <Button
                    mode="bleed"
                    icon={TagIcon}
                    text={compact ? undefined : labels.selection.addToCategory}
                    aria-label={labels.selection.addToCategory}
                    fontSize={1}
                    padding={2}
                    disabled={readOnly}
                  />
                }
                popover={{ placement: "bottom-end", portal: true }}
                menu={
                  <Menu>
                    {tags.length === 0 && (
                      <MenuItem
                        disabled
                        text={labels.selection.noCategories}
                        fontSize={1}
                      />
                    )}
                    {tags.map((tag) => (
                      <MenuItem
                        key={tag.name}
                        icon={TagIcon}
                        text={tag.name}
                        fontSize={1}
                        onClick={() => addToCategory(tag.name)}
                      />
                    ))}
                  </Menu>
                }
              />
            </span>
          </Tooltip>

          {renditions.enabled && !readOnly && (
            <Button
              mode="bleed"
              icon={StackIcon}
              text={compact ? undefined : labels.renditions.generate}
              aria-label={labels.renditions.generate}
              fontSize={1}
              padding={2}
              disabled={server.status !== "ready"}
              onClick={() =>
                renditions.generate(selection.ids.map((id) => ({ id })))
              }
            />
          )}

          <Tooltip
            disabled={!deleteReason}
            portal
            content={
              <Box padding={2}>
                <Text size={1}>{deleteReason}</Text>
              </Box>
            }
          >
            <span>
              <Button
                mode="bleed"
                tone="critical"
                icon={TrashIcon}
                text={compact ? undefined : labels.deletion.delete}
                aria-label={labels.deletion.delete}
                fontSize={1}
                padding={2}
                disabled={Boolean(deleteReason)}
                onClick={onDelete}
              />
            </span>
          </Tooltip>

          <Button
            mode="bleed"
            icon={CloseIcon}
            fontSize={1}
            padding={2}
            aria-label={labels.selection.clear}
            onClick={clearSelection}
          />
        </Flex>
      </Card>
    </Box>
  );
}

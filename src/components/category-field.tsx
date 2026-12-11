import { AddIcon } from "@sanity/icons/Add";
import { Button, Flex, Stack } from "@sanity/ui";
import { useState } from "react";

import { useLibraryCounts } from "../hooks/use-library-counts";
import { labels } from "../labels";
import { CategoryPicker } from "./category-picker";
import { FormField } from "./form-field";
import { TagChip } from "./tag-chip";
import { useVideos } from "./video-context";

type CategoryFieldProps = {
  tags: string[];
  description?: string;
  getCount?: (tag: string) => string | undefined;
  onAdd: (tag: string) => void;
  onRemove: (tag: string) => void;
};

export function CategoryField({
  tags,
  description,
  getCount,
  onAdd,
  onRemove,
}: CategoryFieldProps) {
  const { permissions } = useVideos();
  const counts = useLibraryCounts();
  const [adding, setAdding] = useState(false);
  const names = (counts?.tags ?? []).map((tag) => tag.name);

  return (
    <FormField title={labels.inspector.categories} description={description}>
      <Stack gap={3}>
        <Flex align="center" gap={2} wrap="wrap">
          {tags.map((tag) => (
            <TagChip
              key={tag}
              name={tag}
              count={getCount?.(tag)}
              onRemove={permissions.canEdit ? () => onRemove(tag) : undefined}
            />
          ))}

          {permissions.canEdit && !adding && (
            <Button
              mode="bleed"
              icon={AddIcon}
              text={labels.categories.add}
              fontSize={1}
              padding={2}
              onClick={() => setAdding(true)}
            />
          )}
        </Flex>

        {permissions.canEdit && adding && (
          <CategoryPicker
            names={names}
            excluded={tags}
            autoFocus
            onPick={onAdd}
          />
        )}
      </Stack>
    </FormField>
  );
}

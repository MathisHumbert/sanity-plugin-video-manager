import { AddIcon } from "@sanity/icons/Add";
import { Button, Flex } from "@sanity/ui";

import { labels } from "../labels";
import { getFilterOption, type FilterKey } from "../lib/filters";
import { FilterChip } from "./filter-chip";
import { FilterMenu } from "./filter-menu";
import { useVideos } from "./video-context";

export function FilterChips() {
  const { state, setFilter, update } = useVideos();
  const entries = Object.entries(state.filters) as [FilterKey, string][];

  if (entries.length === 0) return null;

  return (
    <Flex align="center" gap={2} paddingX={3} paddingY={2} wrap="wrap">
      {entries.map(([key, value]) => {
        const match = getFilterOption(key, value);

        if (!match) return null;

        return (
          <FilterChip
            key={key}
            label={match.definition.label}
            value={match.option.label}
            onRemove={() => setFilter(key, undefined)}
          />
        );
      })}

      <FilterMenu
        id="video-add-filter-menu"
        button={
          <Button
            mode="bleed"
            icon={AddIcon}
            text={labels.filters.addFilter}
            fontSize={1}
            padding={2}
          />
        }
      />

      <Button
        mode="bleed"
        text={labels.filters.clear}
        fontSize={1}
        padding={2}
        onClick={() => update({ filters: {} })}
      />
    </Flex>
  );
}

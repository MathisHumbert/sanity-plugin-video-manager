import { SortIcon } from "@sanity/icons/Sort";
import { Button } from "@sanity/ui";
import { Menu, MenuButton, MenuItem } from "@sanity/ui/menu";

import { labels } from "../labels";
import type { SortKey } from "../lib/filters";
import { useVideos } from "./video-context";

const SORT_KEYS = Object.keys(labels.sorts) as SortKey[];

type SortMenuProps = {
  compact?: boolean;
};

export function SortMenu({ compact }: SortMenuProps) {
  const { state, update } = useVideos();

  return (
    <MenuButton
      id="video-sort-menu"
      button={
        <Button
          mode="bleed"
          icon={SortIcon}
          text={compact ? undefined : labels.sorts[state.sort]}
          fontSize={1}
          padding={2}
          aria-label={labels.header.sort}
        />
      }
      popover={{ placement: "bottom-end", portal: true }}
      menu={
        <Menu>
          {SORT_KEYS.map((sort) => (
            <MenuItem
              key={sort}
              text={labels.sorts[sort]}
              fontSize={1}
              selected={state.sort === sort}
              onClick={() => update({ sort })}
            />
          ))}
        </Menu>
      }
    />
  );
}

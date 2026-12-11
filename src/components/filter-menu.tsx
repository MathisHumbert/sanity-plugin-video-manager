import { Menu, MenuButton, MenuGroup, MenuItem } from "@sanity/ui/menu";
import type { JSX } from "react";

import { FILTERS } from "../lib/filters";
import { useVideos } from "./video-context";

type FilterMenuProps = {
  id: string;
  button: JSX.Element;
};

export function FilterMenu({ id, button }: FilterMenuProps) {
  const { state, setFilter } = useVideos();

  return (
    <MenuButton
      id={id}
      button={button}
      popover={{ placement: "bottom-start", portal: true }}
      menu={
        <Menu>
          {FILTERS.map((filter) => (
            <MenuGroup
              key={filter.key}
              text={filter.label}
              fontSize={1}
              popover={{ placement: "right-start", portal: true }}
            >
              {filter.options.map((option) => {
                const selected = state.filters[filter.key] === option.value;

                return (
                  <MenuItem
                    key={option.value}
                    text={option.label}
                    fontSize={1}
                    selected={selected}
                    onClick={() =>
                      setFilter(filter.key, selected ? undefined : option.value)
                    }
                  />
                );
              })}
            </MenuGroup>
          ))}
        </Menu>
      }
    />
  );
}

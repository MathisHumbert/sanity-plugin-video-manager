import { FilterIcon } from "@sanity/icons/Filter";
import { Button, Card, Flex } from "@sanity/ui";

import { useLayoutMode } from "../hooks/use-layout-mode";
import { labels } from "../labels";
import { FilterMenu } from "./filter-menu";
import { SearchInput } from "./search-input";
import { SortMenu } from "./sort-menu";
import { UploadButton } from "./upload-button";

export function PickerToolbar() {
  const { narrow } = useLayoutMode();

  return (
    <Card borderBottom paddingX={3} paddingY={2} style={{ flexShrink: 0 }}>
      <Flex align="center" gap={2}>
        <SearchInput fill />

        <FilterMenu
          id="video-picker-filter-menu"
          button={
            <Button
              mode="bleed"
              icon={FilterIcon}
              text={narrow ? undefined : labels.header.filter}
              aria-label={labels.header.filter}
              fontSize={1}
              padding={2}
            />
          }
        />

        <SortMenu compact={narrow} />

        <UploadButton mode="ghost" compact={narrow} />
      </Flex>
    </Card>
  );
}

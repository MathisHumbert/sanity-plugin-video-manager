import { SearchIcon } from "@sanity/icons/Search";
import { Box, TextInput } from "@sanity/ui";
import { useEffect, useState } from "react";

import { labels } from "../labels";
import { useVideos } from "./video-context";

const SEARCH_DEBOUNCE_MS = 300;

type SearchInputProps = {
  fill?: boolean;
};

export function SearchInput({ fill }: SearchInputProps) {
  const { state, update } = useVideos();
  const [value, setValue] = useState(state.search);

  useEffect(() => {
    setValue(state.search);
  }, [state.search]);

  useEffect(() => {
    if (value === state.search) return;

    const timeout = setTimeout(
      () => update({ search: value }),
      SEARCH_DEBOUNCE_MS,
    );

    return () => clearTimeout(timeout);
  }, [value, state.search, update]);

  return (
    <Box flex={fill ? 1 : undefined} style={fill ? undefined : { width: 240 }}>
      <TextInput
        icon={SearchIcon}
        fontSize={1}
        padding={2}
        placeholder={labels.header.search}
        aria-label={labels.header.search}
        value={value}
        clearButton={value.length > 0}
        onClear={() => setValue("")}
        onChange={(event) => setValue(event.currentTarget.value)}
      />
    </Box>
  );
}

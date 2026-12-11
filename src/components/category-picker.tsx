import { AddIcon } from "@sanity/icons/Add";
import { TagIcon } from "@sanity/icons/Tag";
import { Box, Card, Flex, Text } from "@sanity/ui";
import { Autocomplete } from "@sanity/ui/autocomplete";
import { useId, useState } from "react";

import { labels } from "../labels";
import { fill } from "../lib/text";

const CREATE_PREFIX = "create:";

type CategoryOption = {
  value: string;
  label: string;
};

type CategoryPickerProps = {
  names: string[];
  excluded: string[];
  autoFocus?: boolean;
  onPick: (name: string) => void;
};

export function CategoryPicker({
  names,
  excluded,
  autoFocus,
  onPick,
}: CategoryPickerProps) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const name = query.trim();
  const exists = names.some(
    (existing) => existing.toLowerCase() === name.toLowerCase(),
  );

  const options: CategoryOption[] = [
    ...names
      .filter((existing) => !excluded.includes(existing))
      .map((existing) => ({ value: existing, label: existing })),
    ...(name && !exists
      ? [
          {
            value: `${CREATE_PREFIX}${name}`,
            label: fill(labels.categories.create, { name }),
          },
        ]
      : []),
  ];

  function handleSelect(value: string) {
    setQuery("");
    setResetKey((key) => key + 1);
    onPick(
      value.startsWith(CREATE_PREFIX)
        ? value.slice(CREATE_PREFIX.length)
        : value,
    );
  }

  return (
    <Autocomplete<CategoryOption>
      key={resetKey}
      id={id}
      autoFocus={autoFocus}
      openOnFocus
      fontSize={1}
      padding={3}
      icon={AddIcon}
      placeholder={labels.categories.search}
      options={options}
      filterOption={(search, option) =>
        option.value.startsWith(CREATE_PREFIX) ||
        option.label.toLowerCase().includes(search.toLowerCase())
      }
      renderValue={() => ""}
      renderOption={(option) => (
        <Card as="button" padding={3} radius={2}>
          <Flex align="center" gap={2}>
            <Text size={1}>
              {option.value.startsWith(CREATE_PREFIX) ? (
                <AddIcon />
              ) : (
                <TagIcon />
              )}
            </Text>

            <Box flex={1}>
              <Text size={1} textOverflow="ellipsis">
                {option.label}
              </Text>
            </Box>
          </Flex>
        </Card>
      )}
      onQueryChange={(value) => setQuery(value ?? "")}
      onSelect={handleSelect}
    />
  );
}

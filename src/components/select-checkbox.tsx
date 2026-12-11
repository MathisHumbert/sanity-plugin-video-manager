import { Checkbox } from "@sanity/ui";

import { labels } from "../labels";
import { fill } from "../lib/text";

type SelectCheckboxProps = {
  name: string;
  checked: boolean;
  onToggle: () => void;
};

export function SelectCheckbox({
  name,
  checked,
  onToggle,
}: SelectCheckboxProps) {
  return (
    <Checkbox
      checked={checked}
      aria-label={fill(labels.selection.select, { name })}
      onClick={(event) => event.stopPropagation()}
      onChange={onToggle}
    />
  );
}

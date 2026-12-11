export type Selection = {
  ids: string[];
  anchor: string | null;
};

export type SelectMode = "replace" | "toggle" | "range";

type ModifierKeys = {
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
};

export const EMPTY_SELECTION: Selection = { ids: [], anchor: null };

export function getSelectMode(keys: ModifierKeys): SelectMode {
  if (keys.shiftKey) return "range";

  if (keys.metaKey || keys.ctrlKey) return "toggle";

  return "replace";
}

export function selectAsset(
  selection: Selection,
  id: string,
  mode: SelectMode,
  orderedIds: string[],
): Selection {
  if (mode === "toggle") {
    const ids = selection.ids.includes(id)
      ? selection.ids.filter((item) => item !== id)
      : [...selection.ids, id];

    return { ids, anchor: id };
  }

  if (mode === "range" && selection.anchor) {
    const from = orderedIds.indexOf(selection.anchor);
    const to = orderedIds.indexOf(id);

    if (from !== -1 && to !== -1) {
      const start = Math.min(from, to);
      const end = Math.max(from, to);

      return {
        ids: orderedIds.slice(start, end + 1),
        anchor: selection.anchor,
      };
    }
  }

  return { ids: [id], anchor: id };
}

export function stepSelection(
  selection: Selection,
  orderedIds: string[],
  step: 1 | -1,
): Selection {
  const current = selection.anchor ? orderedIds.indexOf(selection.anchor) : -1;
  const fallback = step === 1 ? 0 : orderedIds.length - 1;
  const index =
    current === -1
      ? fallback
      : Math.min(Math.max(current + step, 0), orderedIds.length - 1);
  const id = orderedIds[index];

  if (!id) return selection;

  return { ids: [id], anchor: id };
}

export function getNeighbors(orderedIds: string[], id: string) {
  const index = orderedIds.indexOf(id);

  if (index === -1) {
    return { index, previous: undefined, next: undefined };
  }

  return {
    index,
    previous: orderedIds[index - 1],
    next: orderedIds[index + 1],
  };
}

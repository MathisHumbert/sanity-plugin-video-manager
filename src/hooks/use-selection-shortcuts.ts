import { useEffect } from "react";

import { useVideos } from "../components/video-context";
import { stepSelection } from "../lib/selection";

const IGNORED_ANCESTORS =
  '[data-ui="Dialog"], [data-ui="Menu"], [data-ui="Popover"], [role="listbox"]';

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;

  if (target.isContentEditable) return true;

  if (target.closest(IGNORED_ANCESTORS)) return true;

  return ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

export function useSelectionShortcuts(
  orderedIds: string[],
  onDelete: () => void,
) {
  const {
    selection,
    selectedVideos,
    server,
    permissions,
    changeSelection,
    clearSelection,
  } = useVideos();
  const deletable =
    permissions.canDelete &&
    server.status === "ready" &&
    selectedVideos.length > 0 &&
    selectedVideos.every((video) => video.usage === 0);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || isTypingTarget(event.target)) return;

      const hasSelection = selection.ids.length > 0;

      if (event.key === "Escape" && hasSelection) {
        clearSelection();

        return;
      }

      if (event.key === "a" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        changeSelection({
          ids: orderedIds,
          anchor: orderedIds.at(-1) ?? null,
        });

        return;
      }

      if (
        hasSelection &&
        ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(event.key)
      ) {
        event.preventDefault();

        const step =
          event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;

        changeSelection((previous) =>
          stepSelection(previous, orderedIds, step),
        );

        return;
      }

      if (
        (event.key === "Delete" || event.key === "Backspace") &&
        hasSelection &&
        deletable
      ) {
        event.preventDefault();
        onDelete();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    orderedIds,
    selection.ids.length,
    deletable,
    onDelete,
    changeSelection,
    clearSelection,
  ]);
}

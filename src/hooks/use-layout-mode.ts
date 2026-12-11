import { useMediaIndex } from "@sanity/ui";

export function useLayoutMode() {
  const index = useMediaIndex();

  return {
    compact: index < 2,
    narrow: index < 3,
  };
}

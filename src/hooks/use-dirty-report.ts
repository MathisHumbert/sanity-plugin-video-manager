import { useEffect } from "react";

import { useVideos } from "../components/video-context";

export function useDirtyReport(dirty: boolean) {
  const { setDirty } = useVideos();

  useEffect(() => {
    setDirty(dirty);
  }, [dirty, setDirty]);

  useEffect(() => () => setDirty(false), [setDirty]);
}

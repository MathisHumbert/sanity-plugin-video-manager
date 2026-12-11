import { createContext, useContext } from "react";

import type { VideoPermissions } from "../hooks/use-video-permissions";
import type { FilterKey, QueryState } from "../lib/filters";
import type { Preferences } from "../lib/preferences";
import type { ServerState } from "../lib/server";
import type { Selection } from "../lib/selection";
import type { VideoDetails } from "../types";

export type VideoState = QueryState & Preferences;

type SelectionUpdate = Selection | ((previous: Selection) => Selection);

export type VisibleVideos = {
  ids: string[];
  total: number;
};

type VideoContextValue = {
  state: VideoState;
  revision: number;
  update: (patch: Partial<VideoState>) => void;
  setFilter: (key: FilterKey, value: string | undefined) => void;
  clearRefinements: () => void;
  apiUrl: string;
  permissions: VideoPermissions;
  server: ServerState;
  retryServer: () => void;
  selection: Selection;
  selectedVideos: VideoDetails[];
  selectedLoading: boolean;
  changeSelection: (update: SelectionUpdate) => void;
  clearSelection: () => void;
  setDirty: (dirty: boolean) => void;
  pendingChange: boolean;
  confirmChange: () => void;
  cancelChange: () => void;
  visible: VisibleVideos;
  setVisible: (visible: VisibleVideos) => void;
};

export const VideoContext = createContext<VideoContextValue | null>(null);

export function useVideos() {
  const context = useContext(VideoContext);

  if (!context) {
    throw new Error("useVideos must be used inside VideoProvider");
  }

  return context;
}

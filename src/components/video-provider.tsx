import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useClient } from "sanity";

import { useServerConfig } from "../hooks/use-server-config";
import { useVideoDetails } from "../hooks/use-video-details";
import { useVideoPermissions } from "../hooks/use-video-permissions";
import { API_VERSION } from "../lib/constants";
import type { FilterKey } from "../lib/filters";
import {
  DEFAULT_PREFERENCES,
  readPreferences,
  writePreferences,
} from "../lib/preferences";
import { liveQuery } from "../lib/queries";
import { EMPTY_SELECTION, type Selection } from "../lib/selection";
import {
  VideoContext,
  type VideoState,
  type VisibleVideos,
} from "./video-context";

const LIVE_DEBOUNCE_MS = 1000;

type VideoProviderProps = {
  apiUrl: string;
  initial?: Partial<VideoState>;
  initialSelection?: Selection;
  persistPreferences?: boolean;
  children: ReactNode;
};

export function VideoProvider({
  apiUrl,
  initial,
  initialSelection = EMPTY_SELECTION,
  persistPreferences = true,
  children,
}: VideoProviderProps) {
  const client = useClient({ apiVersion: API_VERSION });
  const [state, setState] = useState<VideoState>(() => ({
    scope: { type: "all" },
    search: "",
    sort: "newest",
    filters: {},
    ...(persistPreferences ? readPreferences() : DEFAULT_PREFERENCES),
    ...initial,
  }));
  const [revision, setRevision] = useState(0);
  const [selection, setSelection] = useState<Selection>(initialSelection);
  const [pendingChange, setPendingChange] = useState<(() => void) | null>(null);
  const [visible, setVisible] = useState<VisibleVideos>({ ids: [], total: 0 });
  const dirtyRef = useRef(false);
  const { server, retry: retryServer } = useServerConfig(apiUrl);
  const permissions = useVideoPermissions();
  const { videos: selectedVideos, loading: selectedLoading } = useVideoDetails(
    selection.ids,
    revision,
  );

  const { view, tileSize, sidebarOpen } = state;

  useEffect(() => {
    if (!persistPreferences) return;

    writePreferences({ view, tileSize, sidebarOpen });
  }, [persistPreferences, view, tileSize, sidebarOpen]);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | undefined;

    const subscription = client
      .listen(
        liveQuery,
        {},
        { includeResult: false, visibility: "query", events: ["mutation"] },
      )
      .subscribe(() => {
        clearTimeout(timeout);
        timeout = setTimeout(
          () => setRevision((value) => value + 1),
          LIVE_DEBOUNCE_MS,
        );
      });

    return () => {
      clearTimeout(timeout);
      subscription.unsubscribe();
    };
  }, [client]);

  const update = useCallback((patch: Partial<VideoState>) => {
    setState((previous) => ({ ...previous, ...patch }));
  }, []);

  const setFilter = useCallback((key: FilterKey, value: string | undefined) => {
    setState((previous) => {
      const filters = { ...previous.filters, [key]: value };

      if (!value) {
        delete filters[key];
      }

      return { ...previous, filters };
    });
  }, []);

  const clearRefinements = useCallback(() => {
    setState((previous) => ({ ...previous, search: "", filters: {} }));
  }, []);

  const setDirty = useCallback((dirty: boolean) => {
    dirtyRef.current = dirty;
  }, []);

  const changeSelection = useCallback(
    (next: Selection | ((previous: Selection) => Selection)) => {
      const apply = () => setSelection(next);

      if (dirtyRef.current) {
        setPendingChange(() => apply);

        return;
      }

      apply();
    },
    [],
  );

  const clearSelection = useCallback(
    () => changeSelection(EMPTY_SELECTION),
    [changeSelection],
  );

  const confirmChange = useCallback(() => {
    dirtyRef.current = false;
    pendingChange?.();
    setPendingChange(null);
  }, [pendingChange]);

  const cancelChange = useCallback(() => setPendingChange(null), []);

  const value = useMemo(
    () => ({
      state,
      revision,
      update,
      setFilter,
      clearRefinements,
      apiUrl,
      permissions,
      server,
      retryServer,
      selection,
      selectedVideos,
      selectedLoading,
      changeSelection,
      clearSelection,
      setDirty,
      pendingChange: pendingChange !== null,
      confirmChange,
      cancelChange,
      visible,
      setVisible,
    }),
    [
      state,
      revision,
      update,
      setFilter,
      clearRefinements,
      apiUrl,
      permissions,
      server,
      retryServer,
      selection,
      selectedVideos,
      selectedLoading,
      changeSelection,
      clearSelection,
      setDirty,
      pendingChange,
      confirmChange,
      cancelChange,
      visible,
    ],
  );

  return (
    <VideoContext.Provider value={value}>{children}</VideoContext.Provider>
  );
}

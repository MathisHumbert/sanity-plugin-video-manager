import { MAX_TILE_SIZE, MIN_TILE_SIZE } from "./constants";

const STORAGE_KEY = "sanity-plugin-video-manager:preferences";

export type ViewMode = "grid" | "list";

export type Preferences = {
  view: ViewMode;
  tileSize: number;
  sidebarOpen: boolean;
};

export const DEFAULT_PREFERENCES: Preferences = {
  view: "grid",
  tileSize: 190,
  sidebarOpen: true,
};

export function parsePreferences(raw: string | null): Preferences {
  if (!raw) return DEFAULT_PREFERENCES;

  try {
    const value: unknown = JSON.parse(raw);

    if (typeof value !== "object" || value === null) {
      return DEFAULT_PREFERENCES;
    }

    const { view, tileSize, sidebarOpen } = value as Record<string, unknown>;
    const validTileSize =
      typeof tileSize === "number" &&
      tileSize >= MIN_TILE_SIZE &&
      tileSize <= MAX_TILE_SIZE;

    return {
      view:
        view === "grid" || view === "list" ? view : DEFAULT_PREFERENCES.view,
      tileSize: validTileSize ? tileSize : DEFAULT_PREFERENCES.tileSize,
      sidebarOpen:
        typeof sidebarOpen === "boolean"
          ? sidebarOpen
          : DEFAULT_PREFERENCES.sidebarOpen,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function readPreferences(): Preferences {
  try {
    return parsePreferences(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function writePreferences(preferences: Preferences) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    return;
  }
}

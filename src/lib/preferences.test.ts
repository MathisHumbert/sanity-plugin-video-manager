import { describe, expect, it } from "vitest";

import { DEFAULT_PREFERENCES, parsePreferences } from "./preferences";

describe("parsePreferences", () => {
  it("returns defaults when nothing is stored", () => {
    expect(parsePreferences(null)).toEqual(DEFAULT_PREFERENCES);
  });

  it("returns defaults for invalid JSON", () => {
    expect(parsePreferences("{oops")).toEqual(DEFAULT_PREFERENCES);
  });

  it("keeps valid stored values", () => {
    const stored = JSON.stringify({
      view: "list",
      tileSize: 250,
      sidebarOpen: false,
    });

    expect(parsePreferences(stored)).toEqual({
      view: "list",
      tileSize: 250,
      sidebarOpen: false,
    });
  });

  it("replaces invalid values with defaults", () => {
    const stored = JSON.stringify({
      view: "table",
      tileSize: 9999,
      sidebarOpen: "yes",
    });

    expect(parsePreferences(stored)).toEqual(DEFAULT_PREFERENCES);
  });
});

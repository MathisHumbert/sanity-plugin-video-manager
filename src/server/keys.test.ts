import { describe, expect, it } from "vitest";

import { createRenditionKey, createStorageKey, isManagedKey } from "./keys";

describe("createStorageKey", () => {
  it("prefixes the key and appends an 8 hex id", () => {
    const key = createStorageKey("videos", "intro.mp4");

    expect(key).toMatch(/^videos\/[0-9a-f]{8}-intro\.mp4$/);
  });

  it("omits the slash without a prefix", () => {
    expect(createStorageKey("", "intro.mp4")).toMatch(
      /^[0-9a-f]{8}-intro\.mp4$/,
    );
  });

  it("slugifies accents and symbols", () => {
    const key = createStorageKey("p", "Été à Paris & Co!.mp4");

    expect(key).toMatch(/^p\/[0-9a-f]{8}-ete-a-paris-co\.mp4$/);
  });

  it("lowercases the extension", () => {
    expect(createStorageKey("p", "clip.MOV")).toMatch(/-clip\.mov$/);
  });

  it("defaults the extension to mp4", () => {
    expect(createStorageKey("p", "clip")).toMatch(/-clip\.mp4$/);
    expect(createStorageKey("p", "clip.")).toMatch(/-clip\.mp4$/);
  });

  it("falls back to video when the slug is empty", () => {
    expect(createStorageKey("p", "!!!.mp4")).toMatch(/-video\.mp4$/);
  });

  it("generates distinct ids", () => {
    expect(createStorageKey("p", "a.mp4")).not.toBe(
      createStorageKey("p", "a.mp4"),
    );
  });
});

describe("isManagedKey", () => {
  it("accepts keys under the prefix", () => {
    expect(isManagedKey("videos", "videos/a.mp4")).toBe(true);
  });

  it("rejects keys outside the prefix", () => {
    expect(isManagedKey("videos", "other/a.mp4")).toBe(false);
    expect(isManagedKey("videos", "videos")).toBe(false);
    expect(isManagedKey("videos", "videosx/a.mp4")).toBe(false);
  });

  it("accepts only top-level keys without a prefix", () => {
    expect(isManagedKey("", "a.mp4")).toBe(true);
    expect(isManagedKey("", "dir/a.mp4")).toBe(false);
  });

  it("rejects traversal, leading and double slashes", () => {
    expect(isManagedKey("videos", "videos/../a.mp4")).toBe(false);
    expect(isManagedKey("", "..")).toBe(false);
    expect(isManagedKey("", "/a.mp4")).toBe(false);
    expect(isManagedKey("videos", "videos//a.mp4")).toBe(false);
  });

  it("rejects non-strings and empty strings", () => {
    expect(isManagedKey("", undefined)).toBe(false);
    expect(isManagedKey("", null)).toBe(false);
    expect(isManagedKey("", 12)).toBe(false);
    expect(isManagedKey("", {})).toBe(false);
    expect(isManagedKey("", "")).toBe(false);
  });
});

describe("createRenditionKey", () => {
  it("replaces the extension with width, 4 hex and mp4", () => {
    expect(createRenditionKey("p/7bd6015b-hero.mov", 1280)).toMatch(
      /^p\/7bd6015b-hero\.1280-[0-9a-f]{4}\.mp4$/,
    );
  });

  it("only strips an extension after the last slash", () => {
    expect(createRenditionKey("a.b/clip", 640)).toMatch(
      /^a\.b\/clip\.640-[0-9a-f]{4}\.mp4$/,
    );
  });
});

import { describe, expect, it } from "vitest";

import { getRenditionTargets, isJobActive, shouldKeep } from "./renditions";

describe("getRenditionTargets", () => {
  const source = { width: 1920, height: 1080 };

  it("keeps widths smaller than the source, sorted descending", () => {
    expect(getRenditionTargets([640, 1280], source)).toEqual([
      { width: 1280, height: 720 },
      { width: 640, height: 360 },
    ]);
  });

  it("drops widths equal to or larger than the source", () => {
    expect(getRenditionTargets([1920, 2560, 960], source)).toEqual([
      { width: 960, height: 540 },
    ]);
  });

  it("rounds widths down to even and removes duplicates", () => {
    expect(getRenditionTargets([641, 640], source)).toEqual([
      { width: 640, height: 360 },
    ]);
  });

  it("rounds heights to even with a minimum of 2", () => {
    expect(getRenditionTargets([853], source)).toEqual([
      { width: 852, height: 478 },
    ]);
    expect(getRenditionTargets([2], { width: 4000, height: 100 })).toEqual([
      { width: 2, height: 2 },
    ]);
  });

  it("returns nothing when no width fits", () => {
    expect(getRenditionTargets([], source)).toEqual([]);
    expect(getRenditionTargets([3000], source)).toEqual([]);
  });
});

describe("shouldKeep", () => {
  it("keeps files at most 90% of the ceiling", () => {
    expect(shouldKeep(90, 100)).toBe(true);
    expect(shouldKeep(91, 100)).toBe(false);
  });
});

describe("isJobActive", () => {
  it("is true while a job is queued or running", () => {
    expect(isJobActive({ phase: "queued", progress: 0 })).toBe(true);
    expect(isJobActive({ phase: "encoding", progress: 0.4 })).toBe(true);
  });

  it("is false once a job is over or absent", () => {
    expect(isJobActive(undefined)).toBe(false);
    expect(isJobActive({ phase: "done", progress: 1 })).toBe(false);
    expect(isJobActive({ phase: "error", progress: 0 })).toBe(false);
  });
});

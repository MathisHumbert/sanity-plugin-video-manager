import { describe, expect, it } from "vitest";

import { getUploadTiles, type UploadItem } from "./upload";

function item(patch: Partial<UploadItem>): UploadItem {
  return {
    id: crypto.randomUUID(),
    file: new File([], "zz-test.mp4"),
    status: "uploading",
    progress: 0,
    ...patch,
  };
}

describe("getUploadTiles", () => {
  it("keeps running and failed uploads", () => {
    const running = item({ status: "uploading" });
    const failed = item({ status: "error" });

    expect(getUploadTiles([running, failed], new Set(), 0)).toEqual([
      running,
      failed,
    ]);
  });

  it("keeps a finished upload until the list shows its video", () => {
    const done = item({ status: "done", videoId: "a", finishedAt: 100 });

    expect(getUploadTiles([done], new Set(), 50)).toEqual([done]);
    expect(getUploadTiles([done], new Set(["a"]), 50)).toEqual([]);
  });

  it("drops a finished upload once a list fetched after it lacks the video", () => {
    const done = item({ status: "done", videoId: "a", finishedAt: 100 });

    expect(getUploadTiles([done], new Set(), 150)).toEqual([]);
  });

  it("drops duplicates", () => {
    expect(
      getUploadTiles([item({ status: "duplicate" })], new Set(), 0),
    ).toEqual([]);
  });
});

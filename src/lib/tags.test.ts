import { describe, expect, it } from "vitest";

import { applyTagChanges, countVideoTags } from "./tags";

describe("applyTagChanges", () => {
  it("removes then appends without duplicates", () => {
    expect(applyTagChanges(["a", "b"], ["b", "c"], ["a"])).toEqual(["b", "c"]);
  });
});

describe("countVideoTags", () => {
  it("counts each tag once per video", () => {
    const counts = countVideoTags([
      { tags: ["portraits", "portraits"] },
      { tags: ["portraits", "reels"] },
      {},
    ]);

    expect(counts.get("portraits")).toBe(2);
    expect(counts.get("reels")).toBe(1);
  });
});

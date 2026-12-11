import { describe, expect, it } from "vitest";

import { getFrameIndex, getSpritePosition, getSpriteSize } from "./storyboard";

describe("getFrameIndex", () => {
  it("maps the pointer ratio to a frame", () => {
    expect(getFrameIndex(0, 5, 2)).toBe(0);
    expect(getFrameIndex(0.55, 5, 2)).toBe(5);
    expect(getFrameIndex(1, 5, 2)).toBe(9);
  });

  it("clamps out of range ratios", () => {
    expect(getFrameIndex(-0.2, 5, 2)).toBe(0);
    expect(getFrameIndex(1.4, 5, 2)).toBe(9);
  });
});

describe("getSpritePosition", () => {
  it("uses proportional percentages", () => {
    expect(getSpritePosition(0, 5, 2)).toBe("0% 0%");
    expect(getSpritePosition(4, 5, 2)).toBe("100% 0%");
    expect(getSpritePosition(7, 5, 2)).toBe("50% 100%");
  });

  it("handles single column or row", () => {
    expect(getSpritePosition(2, 1, 4)).toBe("0% 66.66666666666666%");
    expect(getSpritePosition(3, 4, 1)).toBe("100% 0%");
  });
});

describe("getSpriteSize", () => {
  it("scales the sprite to the grid", () => {
    expect(getSpriteSize(5, 2)).toBe("500% 200%");
  });
});

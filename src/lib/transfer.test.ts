import { describe, expect, it } from "vitest";

import {
  chunk,
  getPartRanges,
  getRetryDelay,
  getTransferred,
} from "./transfer";

describe("getPartRanges", () => {
  it("splits a file into numbered ranges with a short last part", () => {
    expect(getPartRanges(25, 10, 3)).toEqual([
      { partNumber: 1, start: 0, end: 10 },
      { partNumber: 2, start: 10, end: 20 },
      { partNumber: 3, start: 20, end: 25 },
    ]);
  });
});

describe("chunk", () => {
  it("groups items by size", () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([], 2)).toEqual([]);
  });
});

describe("getTransferred", () => {
  it("adds confirmed and in-flight bytes", () => {
    expect(
      getTransferred(
        100,
        new Map([
          [1, 10],
          [2, 5],
        ]),
      ),
    ).toBe(115);
    expect(getTransferred(0, new Map())).toBe(0);
  });
});

describe("getRetryDelay", () => {
  it("backs off exponentially", () => {
    expect(getRetryDelay(2)).toBe(getRetryDelay(1) * 2);
    expect(getRetryDelay(3)).toBe(getRetryDelay(1) * 4);
  });
});

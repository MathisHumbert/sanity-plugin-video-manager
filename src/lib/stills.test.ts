import { describe, expect, it } from "vitest";

import { getPosterTime, getStoryboardTimes } from "./stills";

describe("getPosterTime", () => {
  it("uses one second for long videos", () => {
    expect(getPosterTime(60)).toBe(1);
  });

  it("uses 10% for short videos", () => {
    expect(getPosterTime(5)).toBe(0.5);
  });
});

describe("getStoryboardTimes", () => {
  it("spreads frames from 2% to 98%", () => {
    const times = getStoryboardTimes(100, 10);

    expect(times).toHaveLength(10);
    expect(times[0]).toBeCloseTo(2);
    expect(times[9]).toBeCloseTo(98);
  });
});

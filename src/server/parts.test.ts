import { describe, expect, it } from "vitest";

import { getPartCount, getPartLength, getPartSize } from "./parts";

const MIB = 1024 * 1024;
const GB = 1_000_000_000;

describe("getPartSize", () => {
  it("uses 16 MiB as the minimum", () => {
    expect(getPartSize(1)).toBe(16 * MIB);
    expect(getPartSize(2 * GB)).toBe(16 * MIB);
  });

  it("grows above 10,000 parts", () => {
    const size = 200 * GB;
    const partSize = getPartSize(size);

    expect(partSize).toBeGreaterThan(16 * MIB);
    expect(partSize % MIB).toBe(0);
    expect(getPartCount(size)).toBeLessThanOrEqual(10_000);
  });
});

describe("getPartCount", () => {
  it("rounds up", () => {
    expect(getPartCount(16 * MIB)).toBe(1);
    expect(getPartCount(16 * MIB + 1)).toBe(2);
    expect(getPartCount(100 * MIB)).toBe(7);
  });
});

describe("getPartLength", () => {
  it("returns the part size for non-last parts", () => {
    expect(getPartLength(40 * MIB, 1)).toBe(16 * MIB);
    expect(getPartLength(40 * MIB, 2)).toBe(16 * MIB);
  });

  it("returns the remainder for the last part", () => {
    expect(getPartLength(40 * MIB, 3)).toBe(8 * MIB);
  });

  it("returns a full part when the size is an exact multiple", () => {
    expect(getPartLength(32 * MIB, 2)).toBe(16 * MIB);
  });

  it("sums to the file size", () => {
    const size = 200 * GB + 12345;
    const count = getPartCount(size);
    let total = 0;

    for (let part = 1; part <= count; part++) {
      total += getPartLength(size, part);
    }

    expect(total).toBe(size);
  });
});

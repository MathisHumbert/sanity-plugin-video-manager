import { describe, expect, it } from "vitest";

import {
  formatBytes,
  formatDate,
  formatDimensions,
  formatDuration,
  formatUsage,
  getImageUrl,
} from "./format";

describe("formatBytes", () => {
  it("formats like Finder", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(412_000)).toBe("412 KB");
    expect(formatBytes(4_100_000)).toBe("4.1 MB");
    expect(formatBytes(48_000_000)).toBe("48 MB");
    expect(formatBytes(2_300_000_000)).toBe("2.3 GB");
  });
});

describe("formatDuration", () => {
  it("formats minutes and hours", () => {
    expect(formatDuration(10.2)).toBe("0:10");
    expect(formatDuration(230)).toBe("3:50");
    expect(formatDuration(3725)).toBe("1:02:05");
  });
});

describe("formatDate", () => {
  it("uses a short US date", () => {
    expect(formatDate("2026-12-04T10:00:00Z")).toBe("Dec 4, 2026");
  });
});

describe("formatDimensions", () => {
  it("joins width and height", () => {
    expect(formatDimensions(1920, 1080)).toBe("1920×1080");
  });
});

describe("formatUsage", () => {
  it("handles unused, singular and plural", () => {
    expect(formatUsage(0)).toBe("Unused");
    expect(formatUsage(1)).toBe("1 doc");
    expect(formatUsage(4)).toBe("4 docs");
  });
});

describe("getImageUrl", () => {
  it("adds size, fit and format params", () => {
    expect(getImageUrl("https://cdn.test/a.jpg", 640, 480)).toBe(
      "https://cdn.test/a.jpg?w=640&h=480&fit=crop&auto=format",
    );
  });
});

import { describe, expect, it } from "vitest";

import { fill, plural } from "./text";

describe("fill", () => {
  it("replaces known placeholders only", () => {
    expect(fill("{count} selected of {total}", { count: 3 })).toBe(
      "3 selected of {total}",
    );
  });
});

describe("plural", () => {
  it("picks the right form", () => {
    expect(plural(1, "asset", "assets")).toBe("asset");
    expect(plural(2, "asset", "assets")).toBe("assets");
  });
});

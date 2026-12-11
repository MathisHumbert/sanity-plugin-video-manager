import { describe, expect, it } from "vitest";

import {
  EMPTY_SELECTION,
  getNeighbors,
  getSelectMode,
  selectAsset,
  stepSelection,
} from "./selection";

const ids = ["a", "b", "c", "d", "e"];

describe("getSelectMode", () => {
  it("maps modifier keys", () => {
    expect(
      getSelectMode({ metaKey: false, ctrlKey: false, shiftKey: false }),
    ).toBe("replace");
    expect(
      getSelectMode({ metaKey: true, ctrlKey: false, shiftKey: false }),
    ).toBe("toggle");
    expect(
      getSelectMode({ metaKey: false, ctrlKey: true, shiftKey: false }),
    ).toBe("toggle");
    expect(
      getSelectMode({ metaKey: true, ctrlKey: false, shiftKey: true }),
    ).toBe("range");
  });
});

describe("selectAsset", () => {
  it("replaces the selection", () => {
    expect(
      selectAsset({ ids: ["a", "b"], anchor: "a" }, "c", "replace", ids),
    ).toEqual({ ids: ["c"], anchor: "c" });
  });

  it("toggles an asset in and out", () => {
    const added = selectAsset({ ids: ["a"], anchor: "a" }, "c", "toggle", ids);

    expect(added).toEqual({ ids: ["a", "c"], anchor: "c" });
    expect(selectAsset(added, "a", "toggle", ids)).toEqual({
      ids: ["c"],
      anchor: "a",
    });
  });

  it("selects a range from the anchor in both directions", () => {
    expect(selectAsset({ ids: ["b"], anchor: "b" }, "d", "range", ids)).toEqual(
      { ids: ["b", "c", "d"], anchor: "b" },
    );
    expect(selectAsset({ ids: ["d"], anchor: "d" }, "a", "range", ids)).toEqual(
      { ids: ["a", "b", "c", "d"], anchor: "d" },
    );
  });

  it("falls back to replace without an anchor", () => {
    expect(selectAsset(EMPTY_SELECTION, "c", "range", ids)).toEqual({
      ids: ["c"],
      anchor: "c",
    });
  });
});

describe("stepSelection", () => {
  it("moves to the next and previous asset", () => {
    expect(stepSelection({ ids: ["b"], anchor: "b" }, ids, 1)).toEqual({
      ids: ["c"],
      anchor: "c",
    });
    expect(stepSelection({ ids: ["b"], anchor: "b" }, ids, -1)).toEqual({
      ids: ["a"],
      anchor: "a",
    });
  });

  it("stays inside the list", () => {
    expect(stepSelection({ ids: ["e"], anchor: "e" }, ids, 1)).toEqual({
      ids: ["e"],
      anchor: "e",
    });
  });

  it("starts at an edge without a selection", () => {
    expect(stepSelection(EMPTY_SELECTION, ids, 1)).toEqual({
      ids: ["a"],
      anchor: "a",
    });
    expect(stepSelection(EMPTY_SELECTION, ids, -1)).toEqual({
      ids: ["e"],
      anchor: "e",
    });
  });

  it("does nothing on an empty list", () => {
    expect(stepSelection(EMPTY_SELECTION, [], 1)).toBe(EMPTY_SELECTION);
  });
});

describe("getNeighbors", () => {
  const ids = ["a", "b", "c"];

  it("returns the previous and next ids", () => {
    expect(getNeighbors(ids, "b")).toEqual({
      index: 1,
      previous: "a",
      next: "c",
    });
  });

  it("has no previous for the first id and no next for the last", () => {
    expect(getNeighbors(ids, "a").previous).toBeUndefined();
    expect(getNeighbors(ids, "c").next).toBeUndefined();
  });

  it("returns nothing for an unknown id", () => {
    expect(getNeighbors(ids, "z")).toEqual({
      index: -1,
      previous: undefined,
      next: undefined,
    });
  });
});

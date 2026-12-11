import { describe, expect, it } from "vitest";

import {
  buildVideoQuery,
  countTags,
  getScopeLabel,
  isSameScope,
  toSearchTerm,
  type QueryState,
} from "./filters";

const base: QueryState = {
  scope: { type: "all" },
  search: "",
  sort: "newest",
  filters: {},
};

const now = new Date(2026, 11, 8, 15, 30);

describe("buildVideoQuery", () => {
  it("only keeps video assets by default", () => {
    const query = buildVideoQuery(base, now);

    expect(query.filter).toBe(`(_type == "video-asset")`);
    expect(query.order).toBe("_createdAt desc, _id asc");
    expect(query.params).toEqual({});
  });

  it("adds the scope condition", () => {
    const query = buildVideoQuery(
      { ...base, scope: { type: "missingPoster" } },
      now,
    );

    expect(query.filter).toContain(`(!defined(thumbnail.asset))`);
  });

  it("filters a category with a param", () => {
    const query = buildVideoQuery(
      { ...base, scope: { type: "tag", name: "Reels" } },
      now,
    );

    expect(query.filter).toContain(`($tag in tags)`);
    expect(query.params).toEqual({ tag: "Reels" });
  });

  it("combines active filters", () => {
    const query = buildVideoQuery(
      { ...base, filters: { duration: "long", orientation: "portrait" } },
      now,
    );

    expect(query.filter).toContain(`(duration > 300)`);
    expect(query.filter).toContain(`(width < height)`);
  });

  it("ignores unknown filter values", () => {
    const query = buildVideoQuery(
      { ...base, filters: { duration: "forever" } },
      now,
    );

    expect(query.filter).toBe(`(_type == "video-asset")`);
  });

  it("filters by upload date from local midnight", () => {
    const query = buildVideoQuery(
      { ...base, filters: { uploaded: "today" } },
      now,
    );

    expect(query.filter).toContain(
      `_createdAt >= "${new Date(2026, 11, 8).toISOString()}"`,
    );
  });

  it("searches title, filename, label, description and categories", () => {
    const query = buildVideoQuery({ ...base, search: "reel 2026" }, now);

    expect(query.filter).toContain(`match $search`);
    expect(query.filter).toContain(`array::join(coalesce(tags, []), " ")`);
    expect(query.params).toEqual({ search: ["reel*", "2026*"] });
  });

  it("sorts by duration and keeps a stable order", () => {
    const query = buildVideoQuery({ ...base, sort: "longest" }, now);

    expect(query.order).toBe("duration desc, _id asc");
  });
});

describe("toSearchTerm", () => {
  it("splits words and adds a prefix wildcard", () => {
    expect(toSearchTerm("  a  song ")).toEqual(["a*", "song*"]);
    expect(toSearchTerm("   ")).toEqual([]);
  });
});

describe("countTags", () => {
  it("counts and sorts categories by name", () => {
    expect(countTags(["Reels", "Previews", "Reels"])).toEqual([
      { name: "Previews", count: 1 },
      { name: "Reels", count: 2 },
    ]);
  });
});

describe("getScopeLabel", () => {
  it("uses the tag name for categories", () => {
    expect(getScopeLabel({ type: "tag", name: "Reels" })).toBe("Reels");
  });

  it("uses the label for built-in scopes", () => {
    expect(getScopeLabel({ type: "all" })).toBe("All videos");
  });
});

describe("isSameScope", () => {
  it("compares tags by name and other scopes by type", () => {
    expect(
      isSameScope(
        { type: "tag", name: "Reels" },
        { type: "tag", name: "Reels" },
      ),
    ).toBe(true);
    expect(
      isSameScope({ type: "tag", name: "Reels" }, { type: "tag", name: "BTS" }),
    ).toBe(false);
    expect(isSameScope({ type: "all" }, { type: "unused" })).toBe(false);
  });
});

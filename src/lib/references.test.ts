import { describe, expect, it } from "vitest";

import { getPublishedId, groupReferences } from "./references";

describe("getPublishedId", () => {
  it("strips draft and version prefixes", () => {
    expect(getPublishedId("drafts.home")).toBe("home");
    expect(getPublishedId("versions.r1.home")).toBe("home");
    expect(getPublishedId("home")).toBe("home");
  });
});

describe("groupReferences", () => {
  it("merges drafts with their published document", () => {
    expect(
      groupReferences([
        { _id: "home", _type: "page", title: "Home" },
        { _id: "drafts.home", _type: "page", title: "Home" },
        { _id: "work-1", _type: "work", title: "Mise en scene" },
        { _id: "drafts.work-2", _type: "work" },
      ]),
    ).toEqual([
      { id: "home", type: "page", title: "Home", draft: true },
      { id: "work-1", type: "work", title: "Mise en scene", draft: false },
      { id: "work-2", type: "work", title: undefined, draft: true },
    ]);
  });
});

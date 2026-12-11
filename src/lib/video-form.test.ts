import { describe, expect, it } from "vitest";

import type { VideoDetails } from "../types";
import { isSameForm, toFormValues, toTextPatch } from "./video-form";

const video = {
  _id: "video-1",
  _rev: "r1",
  _createdAt: "2026-12-01T00:00:00Z",
  title: "Reel",
  storageKey: "videos/reel.mp4",
  tags: ["portraits"],
  poster: null,
  storyboard: null,
  renditionWidths: null,
  usage: 0,
  storyboardRef: null,
  references: [],
} satisfies VideoDetails;

describe("toFormValues", () => {
  it("fills missing fields with empty strings", () => {
    expect(toFormValues(video)).toEqual({
      title: "Reel",
      altText: "",
      description: "",
      tags: ["portraits"],
    });
  });
});

describe("isSameForm", () => {
  it("ignores surrounding whitespace", () => {
    const values = toFormValues(video);

    expect(isSameForm(values, { ...values, title: " Reel " })).toBe(true);
    expect(isSameForm(values, { ...values, altText: "A reel" })).toBe(false);
    expect(isSameForm(values, { ...values, tags: [] })).toBe(false);
  });
});

describe("toTextPatch", () => {
  it("sets filled fields and unsets empty ones", () => {
    expect(
      toTextPatch({ title: " Reel ", altText: "", description: "  " }),
    ).toEqual({
      set: { title: "Reel" },
      unset: ["altText", "description"],
    });
  });
});

import { describe, expect, it } from "vitest";

import { getEndpoint, getPlaybackUrl } from "./server";

describe("getEndpoint", () => {
  it("joins the api url and the route", () => {
    expect(getEndpoint("/api/video-manager/", "config")).toBe(
      "/api/video-manager/config",
    );
    expect(getEndpoint("https://site.com/api", "sign-upload")).toBe(
      "https://site.com/api/sign-upload",
    );
  });
});

describe("getPlaybackUrl", () => {
  it("encodes each key segment", () => {
    expect(getPlaybackUrl("https://cdn.site.com", "videos/a b.mp4")).toBe(
      "https://cdn.site.com/videos/a%20b.mp4",
    );
  });
});

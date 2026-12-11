import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createVideoManagerHandler, type VideoManagerServerConfig } from ".";
import { resolveConfig } from "./config";

const MIB = 1024 * 1024;

const config: VideoManagerServerConfig = {
  projectId: "proj1",
  dataset: "production",
  cdnUrl: "https://cdn.example.com/",
  prefix: "zz-test",
  allowedOrigins: ["http://localhost:3333"],
  storage: {
    provider: "s3",
    bucket: "test-bucket",
    region: "eu-west-3",
    accessKeyId: "AKIATEST",
    secretAccessKey: "secret",
  },
};

type Call = { kind: string; method: string; url: string };

type World = {
  calls: Call[];
  usersMe: () => Response;
  dryRun: () => Response;
  deleteMutation: () => Response;
  query: (url: URL) => Response;
  bucket: (method: string, url: URL) => Response;
};

let world: World;

function ok(body: unknown = {}) {
  return Response.json(body);
}

function createWorld(): World {
  return {
    calls: [],
    usersMe: () => ok({ id: "u1", name: "User" }),
    dryRun: () => ok({ results: [] }),
    deleteMutation: () => ok({ results: [] }),
    query: () => ok({ result: 0 }),
    bucket: (method) =>
      method === "HEAD"
        ? new Response(null, { headers: { "content-length": "1000" } })
        : new Response(null, { status: 204 }),
  };
}

function route(input: unknown, init?: RequestInit) {
  const request =
    input instanceof Request ? input : new Request(input as string, init);
  const url = new URL(request.url);
  const method = request.method;

  if (url.hostname === "proj1.api.sanity.io") {
    if (url.pathname.endsWith("/users/me")) {
      world.calls.push({ kind: "users", method, url: request.url });

      return world.usersMe();
    }

    if (url.pathname.includes("/data/mutate/")) {
      const dry = url.searchParams.get("dryRun") === "true";

      world.calls.push({
        kind: dry ? "dry-run" : "mutate",
        method,
        url: request.url,
      });

      return dry ? world.dryRun() : world.deleteMutation();
    }

    if (url.pathname.includes("/data/query/")) {
      world.calls.push({ kind: "query", method, url: request.url });

      return world.query(url);
    }
  }

  if (url.hostname === "test-bucket.s3.eu-west-3.amazonaws.com") {
    world.calls.push({ kind: "bucket", method, url: request.url });

    return world.bucket(method, url);
  }

  throw new Error(`Unexpected fetch ${method} ${request.url}`);
}

beforeEach(() => {
  world = createWorld();
  handler = createVideoManagerHandler(config);
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: unknown, init?: RequestInit) => route(input, init)),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

let handler = createVideoManagerHandler(config);

function call(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string | null;
    origin?: string;
  } = {},
  target = handler,
) {
  const { method = "POST", body, token = "tok", origin } = options;
  const headers: Record<string, string> = {};

  if (token) {
    headers.authorization = `Bearer ${token}`;
  }

  if (origin) {
    headers.origin = origin;
  }

  return target(
    new Request(`http://localhost:3333/api/video-manager/${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );
}

const uploadBody = {
  filename: "My Clip.MP4",
  contentType: "video/mp4",
  size: 5_000,
};

describe("resolveConfig", () => {
  it("throws on a missing projectId", () => {
    expect(() => resolveConfig({ ...config, projectId: "" })).toThrow(
      "projectId",
    );
    expect(() =>
      createVideoManagerHandler({ ...config, projectId: "" }),
    ).toThrow("projectId");
  });

  it("throws on missing storage", () => {
    expect(() =>
      resolveConfig({ ...config, storage: undefined as never }),
    ).toThrow("storage");
    expect(() =>
      resolveConfig({
        ...config,
        storage: { ...config.storage, secretAccessKey: "" },
      }),
    ).toThrow("storage");
  });

  it("requires an account id or endpoint for r2", () => {
    expect(() =>
      resolveConfig({
        ...config,
        storage: { ...config.storage, provider: "r2" },
      }),
    ).toThrow("storage.accountId");
  });

  it("normalizes cdnUrl and prefix", () => {
    const resolved = resolveConfig({
      ...config,
      cdnUrl: "https://cdn.example.com///",
      prefix: "/a/b/",
    });

    expect(resolved.cdnUrl).toBe("https://cdn.example.com");
    expect(resolved.prefix).toBe("a/b");
  });
});

describe("renditionWidths config", () => {
  it("dedupes and sorts widths descending", () => {
    const resolved = resolveConfig({
      ...config,
      renditionWidths: [640, 1280, 640, 960],
    });

    expect(resolved.renditionWidths).toEqual([1280, 960, 640]);
  });

  it("rejects odd, zero, negative and fractional widths", () => {
    for (const width of [641, 0, -2, 640.5]) {
      expect(() =>
        resolveConfig({ ...config, renditionWidths: [width] }),
      ).toThrow("renditionWidths");
    }
  });
});

describe("GET config", () => {
  it("returns public settings without auth", async () => {
    const response = await call("config", { method: "GET", token: null });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.cdnUrl).toBe("https://cdn.example.com");
    expect(body.maxFileSize).toBe(2_000_000_000);
    expect(body.multipartThreshold).toBe(100_000_000);
    expect(body.acceptedTypes).toContain("video/mp4");
    expect(world.calls).toEqual([]);
  });

  it("ignores a trailing slash", async () => {
    const response = await call("config/", { method: "GET", token: null });

    expect(response.status).toBe(200);
  });
});

describe("CORS", () => {
  it("answers preflight from an allowed origin", async () => {
    const response = await call("sign-upload", {
      method: "OPTIONS",
      token: null,
      origin: "http://localhost:3333",
    });

    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe(
      "http://localhost:3333",
    );
  });

  it("omits allow-origin for a disallowed origin", async () => {
    const response = await call("sign-upload", {
      method: "OPTIONS",
      token: null,
      origin: "http://evil.example",
    });

    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("adds cors headers to normal and error responses", async () => {
    const good = await call("config", {
      method: "GET",
      token: null,
      origin: "http://localhost:3333",
    });
    const bad = await call("sign-upload", {
      body: uploadBody,
      token: null,
      origin: "http://localhost:3333",
    });

    expect(good.headers.get("access-control-allow-origin")).toBe(
      "http://localhost:3333",
    );
    expect(bad.status).toBe(401);
    expect(bad.headers.get("access-control-allow-origin")).toBe(
      "http://localhost:3333",
    );
  });
});

describe("POST sign-upload", () => {
  it("returns 401 without a token", async () => {
    const response = await call("sign-upload", {
      body: uploadBody,
      token: null,
    });

    expect(response.status).toBe(401);
    expect(world.calls).toEqual([]);
  });

  it("returns 401 for an anonymous users/me response", async () => {
    world.usersMe = () => ok({});

    const response = await call("sign-upload", { body: uploadBody });

    expect(response.status).toBe(401);
  });

  it("returns 401 when users/me fails", async () => {
    world.usersMe = () => Response.json({ message: "bad" }, { status: 401 });

    const response = await call("sign-upload", { body: uploadBody });

    expect(response.status).toBe(401);
  });

  it("returns 403 when the dry run mutation is forbidden", async () => {
    world.dryRun = () =>
      Response.json({ error: { description: "nope" } }, { status: 403 });

    const response = await call("sign-upload", { body: uploadBody });

    expect(response.status).toBe(403);
  });

  it("propagates other dry run failures", async () => {
    world.dryRun = () => Response.json({ message: "boom" }, { status: 500 });

    const response = await call("sign-upload", { body: uploadBody });

    expect(response.status).toBe(500);
  });

  it("returns 415 for an unaccepted content type", async () => {
    const response = await call("sign-upload", {
      body: { ...uploadBody, contentType: "image/png" },
    });

    expect(response.status).toBe(415);
  });

  it("returns 413 above the max file size", async () => {
    const response = await call("sign-upload", {
      body: { ...uploadBody, size: 2_000_000_001 },
    });

    expect(response.status).toBe(413);
  });

  it("returns 400 for an invalid body", async () => {
    const response = await call("sign-upload", {
      body: { ...uploadBody, size: -1 },
    });

    expect(response.status).toBe(400);
  });

  it("returns a key, url and headers", async () => {
    const response = await call("sign-upload", { body: uploadBody });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.key).toMatch(/^zz-test\/[0-9a-f]{8}-my-clip\.mp4$/);
    expect(body.url).toContain("test-bucket.s3.eu-west-3.amazonaws.com");
    expect(body.url).toContain(body.key);
    expect(body.headers["content-type"]).toBe("video/mp4");
    expect(body.headers["cache-control"]).toBeTruthy();
  });

  it("caches access per token", async () => {
    await call("sign-upload", { body: uploadBody });
    await call("sign-upload", { body: uploadBody });

    expect(world.calls.filter((item) => item.kind === "users")).toHaveLength(1);
    expect(world.calls.filter((item) => item.kind === "dry-run")).toHaveLength(
      1,
    );

    await call("sign-upload", { body: uploadBody, token: "other" });

    expect(world.calls.filter((item) => item.kind === "users")).toHaveLength(2);
  });

  it("refreshes access after the cache expires", async () => {
    vi.useFakeTimers();

    try {
      const fresh = createVideoManagerHandler(config);

      await call("sign-upload", { body: uploadBody }, fresh);
      vi.advanceTimersByTime(61_000);
      await call("sign-upload", { body: uploadBody }, fresh);
    } finally {
      vi.useRealTimers();
    }

    expect(world.calls.filter((item) => item.kind === "users")).toHaveLength(2);
  });
});

describe("multipart", () => {
  const key = "zz-test/abcdef12-clip.mp4";

  it("creates an upload", async () => {
    world.bucket = () =>
      new Response("<R><UploadId>up-1</UploadId></R>", { status: 200 });

    const response = await call("multipart/create", {
      body: { ...uploadBody, size: 200 * MIB },
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.uploadId).toBe("up-1");
    expect(body.partSize).toBe(16 * MIB);
    expect(body.partCount).toBe(13);
    expect(body.key).toMatch(/^zz-test\//);
  });

  it("maps storage failures to 502", async () => {
    world.bucket = () =>
      new Response("<Error><Code>AccessDenied</Code></Error>", { status: 403 });

    const response = await call("multipart/create", { body: uploadBody });

    expect(response.status).toBe(502);
  });

  it("signs requested parts", async () => {
    const response = await call("multipart/sign-parts", {
      body: { key, uploadId: "up-1", size: 40 * MIB, partNumbers: [1, 3] },
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.urls).toHaveLength(3 - 1);
    expect(body.urls[0].partNumber).toBe(1);
    expect(body.urls[1].url).toContain("partNumber=3");
    expect(body.urls[1].url).toContain("uploadId=up-1");
  });

  it("rejects a key outside the prefix", async () => {
    const response = await call("multipart/sign-parts", {
      body: {
        key: "other/a.mp4",
        uploadId: "up-1",
        size: 40 * MIB,
        partNumbers: [1],
      },
    });

    expect(response.status).toBe(400);
  });

  it("rejects a part number above the part count", async () => {
    const response = await call("multipart/sign-parts", {
      body: { key, uploadId: "up-1", size: 40 * MIB, partNumbers: [4] },
    });

    expect(response.status).toBe(400);
  });

  it("rejects too many or empty part numbers", async () => {
    const many = Array.from({ length: 101 }, () => 1);
    const tooMany = await call("multipart/sign-parts", {
      body: { key, uploadId: "u", size: 1_500 * MIB, partNumbers: many },
    });
    const empty = await call("multipart/sign-parts", {
      body: { key, uploadId: "u", size: 40 * MIB, partNumbers: [] },
    });

    expect(tooMany.status).toBe(400);
    expect(empty.status).toBe(400);
  });

  it("rejects an oversized file on sign-parts", async () => {
    const response = await call("multipart/sign-parts", {
      body: { key, uploadId: "u", size: 3_000_000_000, partNumbers: [1] },
    });

    expect(response.status).toBe(413);
  });

  it("completes an upload", async () => {
    world.bucket = (method) =>
      method === "HEAD"
        ? new Response(null, { headers: { "content-length": "5000" } })
        : new Response("<R></R>");

    const response = await call("multipart/complete", {
      body: { key, uploadId: "u", parts: [{ partNumber: 1, etag: "a" }] },
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ key, size: 5000 });
  });

  it("deletes the object and returns 413 when it is too large", async () => {
    world.bucket = (method) =>
      method === "HEAD"
        ? new Response(null, {
            headers: { "content-length": "2000000001" },
          })
        : method === "DELETE"
          ? new Response(null, { status: 204 })
          : new Response("<R></R>");

    const response = await call("multipart/complete", {
      body: { key, uploadId: "u", parts: [{ partNumber: 1, etag: "a" }] },
    });
    const bucketCalls = world.calls.filter((item) => item.kind === "bucket");

    expect(response.status).toBe(413);
    expect(bucketCalls.map((item) => item.method)).toEqual([
      "POST",
      "HEAD",
      "DELETE",
    ]);
  });

  it("rejects invalid parts", async () => {
    const response = await call("multipart/complete", {
      body: { key, uploadId: "u", parts: [] },
    });

    expect(response.status).toBe(400);
  });

  it("aborts an upload", async () => {
    const response = await call("multipart/abort", {
      body: { key, uploadId: "u" },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(world.calls.at(-1)?.method).toBe("DELETE");
  });
});

describe("POST discard-upload", () => {
  const keys = ["zz-test/a.mp4", "zz-test/b.mp4"];

  it("returns 409 when videos use the keys", async () => {
    world.query = () => ok({ result: 2 });

    const response = await call("discard-upload", { body: { keys } });

    expect(response.status).toBe(409);
    expect(world.calls.some((item) => item.kind === "bucket")).toBe(false);
  });

  it("deletes the objects otherwise", async () => {
    const response = await call("discard-upload", { body: { keys } });
    const deletes = world.calls.filter(
      (item) => item.kind === "bucket" && item.method === "DELETE",
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ failed: [] });
    expect(deletes).toHaveLength(2);
  });

  it("rejects unmanaged keys", async () => {
    const response = await call("discard-upload", {
      body: { keys: ["zz-test/a.mp4", "other/b.mp4"] },
    });

    expect(response.status).toBe(400);
  });
});

describe("POST sign-renditions", () => {
  const renditionConfig = { ...config, renditionWidths: [1280, 640] };
  const body = {
    id: "v1",
    renditions: [
      { width: 640, size: 1_000 },
      { width: 1280, size: 2_000 },
    ],
  };

  function enabled() {
    handler = createVideoManagerHandler(renditionConfig);
    world.query = () =>
      ok({ result: { storageKey: "zz-test/7bd6015b-hero.mov" } });
  }

  it("returns 401 without a token", async () => {
    enabled();

    const response = await call("sign-renditions", { body, token: null });

    expect(response.status).toBe(401);
  });

  it("returns 400 when renditions are disabled", async () => {
    const response = await call("sign-renditions", { body });

    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe("Renditions are not enabled");
  });

  it("returns 400 for invalid bodies", async () => {
    enabled();

    const bodies = [
      { id: "v1" },
      { id: "v1", renditions: [] },
      { id: "v1", renditions: "x" },
      { id: "v1", renditions: [{ width: 640 }] },
      { id: "v1", renditions: [{ width: 640, size: 0 }] },
      { id: "v1", renditions: [{ width: 640, size: 2_000_000_001 }] },
      {
        id: "v1",
        renditions: [
          { width: 640, size: 1 },
          { width: 640, size: 1 },
        ],
      },
      {
        id: "v1",
        renditions: [
          { width: 640, size: 1 },
          { width: 1280, size: 1 },
          { width: 640, size: 1 },
        ],
      },
      { renditions: body.renditions },
    ];

    for (const invalid of bodies) {
      const response = await call("sign-renditions", { body: invalid });

      expect(response.status).toBe(400);
    }
  });

  it("returns 400 for an unknown width", async () => {
    enabled();

    const response = await call("sign-renditions", {
      body: { id: "v1", renditions: [{ width: 720, size: 1_000 }] },
    });

    expect(response.status).toBe(400);
  });

  it("returns 404 when the video does not exist", async () => {
    enabled();
    world.query = () => ok({ result: null });

    const response = await call("sign-renditions", { body });

    expect(response.status).toBe(404);
  });

  it("returns 400 for an unmanaged storage key", async () => {
    enabled();
    world.query = () => ok({ result: { storageKey: "other/clip.mp4" } });

    const response = await call("sign-renditions", { body });

    expect(response.status).toBe(400);
  });

  it("returns 403 when the user cannot update the video", async () => {
    enabled();
    world.dryRun = () =>
      Response.json({ error: { description: "nope" } }, { status: 403 });

    const response = await call("sign-renditions", { body });

    expect(response.status).toBe(403);
  });

  it("signs one upload per rendition next to the original", async () => {
    enabled();

    const response = await call("sign-renditions", { body });
    const result = await response.json();

    expect(response.status).toBe(200);
    expect(result.renditions).toHaveLength(2);
    expect(
      result.renditions.map((item: { width: number }) => item.width),
    ).toEqual([640, 1280]);

    for (const item of result.renditions) {
      expect(item.key).toMatch(
        new RegExp(`^zz-test/7bd6015b-hero\\.${item.width}-[0-9a-f]{4}\\.mp4$`),
      );
      expect(item.url).toContain("test-bucket.s3.eu-west-3.amazonaws.com");
      expect(item.url).toContain(item.key);
      expect(item.headers["content-type"]).toBe("video/mp4");
      expect(item.headers["cache-control"]).toBeTruthy();
    }
  });
});

describe("POST delete", () => {
  it("returns 401 without a token", async () => {
    const response = await call("delete", {
      body: { id: "v1" },
      token: null,
    });

    expect(response.status).toBe(401);
  });

  it("returns 404 when the video does not exist", async () => {
    world.query = () => ok({ result: null });

    const response = await call("delete", { body: { id: "v1" } });

    expect(response.status).toBe(404);
    expect(world.calls.some((item) => item.kind === "mutate")).toBe(false);
  });

  it("deletes the document then the objects, skipping unmanaged keys", async () => {
    world.query = () =>
      ok({
        result: {
          storageKey: "zz-test/main.mp4",
          renditions: ["zz-test/r480.mp4", null, "elsewhere/r720.mp4"],
        },
      });

    const response = await call("delete", { body: { id: "v1" } });
    const steps = world.calls
      .filter((item) => item.kind !== "users" && item.kind !== "dry-run")
      .map((item) => item.kind);
    const deleted = world.calls
      .filter((item) => item.kind === "bucket")
      .map((item) => new URL(item.url).pathname)
      .sort();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ failed: [] });
    expect(steps).toEqual(["query", "mutate", "bucket", "bucket"]);
    expect(deleted).toEqual(["/zz-test/main.mp4", "/zz-test/r480.mp4"]);
  });

  it("returns 409 and keeps the objects when Sanity refuses the delete", async () => {
    world.query = () => ok({ result: { storageKey: "zz-test/main.mp4" } });
    world.deleteMutation = () =>
      Response.json({ error: { description: "referenced" } }, { status: 409 });

    const response = await call("delete", { body: { id: "v1" } });
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.error).toBe("referenced");
    expect(world.calls.some((item) => item.kind === "bucket")).toBe(false);
  });

  it("reports failed object deletions", async () => {
    world.query = () => ok({ result: { storageKey: "zz-test/main.mp4" } });
    world.bucket = () => new Response(null, { status: 500 });

    const response = await call("delete", { body: { id: "v1" } });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ failed: ["zz-test/main.mp4"] });
  });
});

describe("routing", () => {
  it("returns a 404 JSON error for unknown routes", async () => {
    const response = await call("nope");

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Not found" });
  });

  it("returns 404 for non-POST non-config requests", async () => {
    const response = await call("sign-upload", { method: "GET" });

    expect(response.status).toBe(404);
  });

  it("returns 400 for a malformed JSON body", async () => {
    const response = await handler(
      new Request("http://localhost:3333/api/video-manager/sign-upload", {
        method: "POST",
        headers: { authorization: "Bearer tok" },
        body: "{nope",
      }),
    );

    expect(response.status).toBe(400);
  });

  it("returns 500 for unexpected errors", async () => {
    world.query = () => {
      throw new Error("boom");
    };

    const response = await call("delete", { body: { id: "v1" } });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Unexpected server error" });
  });
});

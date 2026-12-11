import { afterEach, describe, expect, it, vi } from "vitest";

import type { StorageConfig } from "./config";
import { createStorage, getBucketUrl, StorageError } from "./storage";

const s3: StorageConfig = {
  provider: "s3",
  bucket: "test-bucket",
  accessKeyId: "AKIATEST",
  secretAccessKey: "secret",
  region: "eu-west-3",
};

type Call = { url: string; method: string; body: string };

function mockFetch(respond: (call: Call) => Response) {
  const calls: Call[] = [];
  const fn = vi.fn(async (input: unknown, init?: RequestInit) => {
    const request =
      input instanceof Request ? input : new Request(input as string, init);
    const call: Call = {
      url: request.url,
      method: request.method,
      body: await request.text(),
    };

    calls.push(call);

    return respond(call);
  });

  vi.stubGlobal("fetch", fn);

  return calls;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getBucketUrl", () => {
  it("builds a virtual-hosted s3 url", () => {
    expect(getBucketUrl(s3)).toBe(
      "https://test-bucket.s3.eu-west-3.amazonaws.com",
    );
  });

  it("defaults the s3 region to us-east-1", () => {
    expect(getBucketUrl({ ...s3, region: undefined })).toBe(
      "https://test-bucket.s3.us-east-1.amazonaws.com",
    );
  });

  it("builds an r2 url from the account id", () => {
    expect(getBucketUrl({ ...s3, provider: "r2", accountId: "abc" })).toBe(
      "https://abc.r2.cloudflarestorage.com/test-bucket",
    );
  });

  it("prefers a custom endpoint and trims trailing slashes", () => {
    expect(
      getBucketUrl({ ...s3, endpoint: "https://minio.local:9000//" }),
    ).toBe("https://minio.local:9000/test-bucket");
  });
});

describe("signUpload", () => {
  it("signs content-type, cache-control and content-length", async () => {
    const storage = createStorage(s3);
    const { url, headers } = await storage.signUpload(
      "zz/my video.mp4",
      "video/mp4",
      1234,
    );
    const parsed = new URL(url);
    const signed = parsed.searchParams.get("X-Amz-SignedHeaders") ?? "";

    expect(parsed.origin).toBe(
      "https://test-bucket.s3.eu-west-3.amazonaws.com",
    );
    expect(parsed.pathname).toBe("/zz/my%20video.mp4");
    expect(signed.split(";")).toEqual(
      expect.arrayContaining([
        "content-type",
        "cache-control",
        "content-length",
      ]),
    );
    expect(parsed.searchParams.get("X-Amz-Expires")).toBe("3600");
    expect(parsed.searchParams.get("X-Amz-Signature")).toBeTruthy();
    expect(headers).toEqual({
      "content-type": "video/mp4",
      "cache-control": "public, max-age=31536000, immutable",
    });
  });
});

describe("createMultipart", () => {
  it("parses the upload id", async () => {
    const calls = mockFetch(
      () =>
        new Response(
          "<InitiateMultipartUploadResult><UploadId>abc123</UploadId></InitiateMultipartUploadResult>",
        ),
    );
    const uploadId = await createStorage(s3).createMultipart(
      "zz/a.mp4",
      "video/mp4",
    );

    expect(uploadId).toBe("abc123");
    expect(calls[0]?.method).toBe("POST");
    expect(calls[0]?.url).toContain("/zz/a.mp4?uploads");
  });

  it("throws when no upload id is returned", async () => {
    mockFetch(() => new Response("<Result></Result>"));

    await expect(
      createStorage(s3).createMultipart("zz/a.mp4", "video/mp4"),
    ).rejects.toThrow("Storage did not return an upload id");
  });
});

describe("completeMultipart", () => {
  it("sends parts sorted by part number", async () => {
    const calls = mockFetch(() => new Response("<Result></Result>"));

    await createStorage(s3).completeMultipart("zz/a.mp4", "up id", [
      { partNumber: 2, etag: '"b"' },
      { partNumber: 1, etag: '"a"' },
    ]);

    expect(calls[0]?.url).toContain("uploadId=up%20id");
    expect(calls[0]?.body).toBe(
      "<CompleteMultipartUpload><Part><PartNumber>1</PartNumber><ETag>&quot;a&quot;</ETag></Part><Part><PartNumber>2</PartNumber><ETag>&quot;b&quot;</ETag></Part></CompleteMultipartUpload>",
    );
  });

  it("throws a StorageError when a 200 response carries an error body", async () => {
    mockFetch(
      () =>
        new Response("<Error><Code>InvalidPart</Code></Error>", {
          status: 200,
        }),
    );

    const promise = createStorage(s3).completeMultipart("zz/a.mp4", "u", [
      { partNumber: 1, etag: "a" },
    ]);

    await expect(promise).rejects.toBeInstanceOf(StorageError);
    await expect(promise).rejects.toThrow("InvalidPart");
  });
});

describe("abortMultipart and getSize", () => {
  it("treats 404 on abort as success", async () => {
    mockFetch(() => new Response("", { status: 404 }));

    await expect(
      createStorage(s3).abortMultipart("zz/a.mp4", "u"),
    ).resolves.toBeUndefined();
  });

  it("throws on other abort failures", async () => {
    mockFetch(() => new Response("", { status: 500 }));

    await expect(
      createStorage(s3).abortMultipart("zz/a.mp4", "u"),
    ).rejects.toBeInstanceOf(StorageError);
  });

  it("reads the size from content-length", async () => {
    const calls = mockFetch(
      () => new Response(null, { headers: { "content-length": "42" } }),
    );

    expect(await createStorage(s3).getSize("zz/a.mp4")).toBe(42);
    expect(calls[0]?.method).toBe("HEAD");
  });
});

describe("deleteObjects", () => {
  it("returns failed keys and treats 404 as success", async () => {
    const calls = mockFetch((call) => {
      if (call.url.includes("missing")) {
        return new Response("", { status: 404 });
      }

      if (call.url.includes("broken")) {
        return new Response("", { status: 500 });
      }

      return new Response(null, { status: 204 });
    });

    const failed = await createStorage(s3).deleteObjects([
      "zz/ok.mp4",
      "zz/missing.mp4",
      "zz/broken.mp4",
    ]);

    expect(failed).toEqual(["zz/broken.mp4"]);
    expect(calls.every((call) => call.method === "DELETE")).toBe(true);
  });

  it("reports network errors as failures and handles many keys", async () => {
    mockFetch((call) => {
      if (call.url.includes("k3.")) {
        throw new Error("network");
      }

      return new Response(null, { status: 204 });
    });

    const keys = Array.from({ length: 25 }, (_, index) => `zz/k${index}.mp4`);
    const failed = await createStorage(s3).deleteObjects(keys);

    expect(failed).toEqual(["zz/k3.mp4"]);
  });
});

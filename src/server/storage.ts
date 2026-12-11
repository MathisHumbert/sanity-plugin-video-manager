import { AwsClient } from "aws4fetch";

import type { StorageConfig } from "./config";

const CACHE_CONTROL = "public, max-age=31536000, immutable";
const UPLOAD_EXPIRY_SECONDS = 3600;
const DELETE_CONCURRENCY = 10;

export type CompletedPart = {
  partNumber: number;
  etag: string;
};

export class StorageError extends Error {}

function encodeKey(key: string) {
  return key.split("/").map(encodeURIComponent).join("/");
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function readXmlTag(xml: string, tag: string) {
  return xml.match(new RegExp(`<${tag}>([^<]*)</${tag}>`))?.[1];
}

export function getBucketUrl(storage: StorageConfig) {
  if (storage.endpoint) {
    return `${storage.endpoint.replace(/\/+$/, "")}/${storage.bucket}`;
  }

  if (storage.provider === "r2") {
    return `https://${storage.accountId}.r2.cloudflarestorage.com/${storage.bucket}`;
  }

  return `https://${storage.bucket}.s3.${storage.region ?? "us-east-1"}.amazonaws.com`;
}

export function createStorage(storage: StorageConfig) {
  const client = new AwsClient({
    accessKeyId: storage.accessKeyId,
    secretAccessKey: storage.secretAccessKey,
    service: "s3",
    region:
      storage.provider === "r2" ? "auto" : (storage.region ?? "us-east-1"),
    retries: 0,
  });
  const bucketUrl = getBucketUrl(storage);

  function objectUrl(key: string, query = "") {
    return `${bucketUrl}/${encodeKey(key)}${query}`;
  }

  async function presign(url: string, headers: Record<string, string>) {
    const separator = url.includes("?") ? "&" : "?";
    const signed = await client.sign(
      new Request(`${url}${separator}X-Amz-Expires=${UPLOAD_EXPIRY_SECONDS}`, {
        method: "PUT",
        headers,
      }),
      { aws: { signQuery: true, allHeaders: true } },
    );

    return signed.url;
  }

  async function send(url: string, init: RequestInit) {
    const response = await client.fetch(url, init);
    const body = await response.text();

    if (!response.ok || body.includes("<Error>")) {
      const code = readXmlTag(body, "Code") ?? String(response.status);

      throw new StorageError(`Storage request failed: ${code}`);
    }

    return { response, body };
  }

  return {
    async signUpload(key: string, contentType: string, size: number) {
      const headers = {
        "content-type": contentType,
        "cache-control": CACHE_CONTROL,
        "content-length": String(size),
      };
      const url = await presign(objectUrl(key), headers);

      return {
        url,
        headers: {
          "content-type": contentType,
          "cache-control": CACHE_CONTROL,
        },
      };
    },

    async createMultipart(key: string, contentType: string) {
      const { body } = await send(objectUrl(key, "?uploads"), {
        method: "POST",
        headers: {
          "content-type": contentType,
          "cache-control": CACHE_CONTROL,
        },
      });
      const uploadId = readXmlTag(body, "UploadId");

      if (!uploadId) {
        throw new StorageError("Storage did not return an upload id");
      }

      return uploadId;
    },

    signPart(
      key: string,
      uploadId: string,
      partNumber: number,
      length: number,
    ) {
      const query = `?partNumber=${partNumber}&uploadId=${encodeURIComponent(uploadId)}`;

      return presign(objectUrl(key, query), {
        "content-length": String(length),
      });
    },

    async completeMultipart(
      key: string,
      uploadId: string,
      parts: CompletedPart[],
    ) {
      const xml = [...parts]
        .sort((a, b) => a.partNumber - b.partNumber)
        .map(
          (part) =>
            `<Part><PartNumber>${part.partNumber}</PartNumber><ETag>${escapeXml(part.etag)}</ETag></Part>`,
        )
        .join("");

      await send(objectUrl(key, `?uploadId=${encodeURIComponent(uploadId)}`), {
        method: "POST",
        headers: { "content-type": "application/xml" },
        body: `<CompleteMultipartUpload>${xml}</CompleteMultipartUpload>`,
      });
    },

    async abortMultipart(key: string, uploadId: string) {
      const response = await client.fetch(
        objectUrl(key, `?uploadId=${encodeURIComponent(uploadId)}`),
        { method: "DELETE" },
      );

      if (!response.ok && response.status !== 404) {
        throw new StorageError(`Storage request failed: ${response.status}`);
      }
    },

    async getSize(key: string) {
      const response = await client.fetch(objectUrl(key), { method: "HEAD" });

      if (!response.ok) {
        throw new StorageError(`Storage request failed: ${response.status}`);
      }

      const size = Number(response.headers.get("content-length"));

      if (!Number.isFinite(size)) {
        throw new StorageError("Storage did not return the object size");
      }

      return size;
    },

    async deleteObjects(keys: string[]) {
      const failed: string[] = [];

      for (let index = 0; index < keys.length; index += DELETE_CONCURRENCY) {
        const batch = keys.slice(index, index + DELETE_CONCURRENCY);

        await Promise.all(
          batch.map(async (key) => {
            const response = await client
              .fetch(objectUrl(key), { method: "DELETE" })
              .catch(() => undefined);

            if (!response || (!response.ok && response.status !== 404)) {
              failed.push(key);
            }
          }),
        );
      }

      return failed;
    },
  };
}

export type Storage = ReturnType<typeof createStorage>;

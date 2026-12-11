import { callApi } from "./api";

export const PART_BATCH_SIZE = 20;
export const PART_CONCURRENCY = 4;
export const PART_ATTEMPTS = 3;
const RETRY_DELAY = 500;

export type PartRange = {
  partNumber: number;
  start: number;
  end: number;
};

export function getPartRanges(
  size: number,
  partSize: number,
  partCount: number,
) {
  return Array.from({ length: partCount }, (_, index) => ({
    partNumber: index + 1,
    start: index * partSize,
    end: Math.min((index + 1) * partSize, size),
  }));
}

export function chunk<T>(items: T[], size: number) {
  const chunks: T[][] = [];

  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }

  return chunks;
}

export function getTransferred(
  confirmed: number,
  inFlight: Map<number, number>,
) {
  let total = confirmed;

  for (const loaded of inFlight.values()) {
    total += loaded;
  }

  return total;
}

export function getRetryDelay(attempt: number) {
  return RETRY_DELAY * 2 ** (attempt - 1);
}

type UploadFileOptions = {
  apiUrl: string;
  token: string | undefined;
  file: File;
  multipartThreshold: number;
  signal?: AbortSignal;
  onProgress: (ratio: number) => void;
};

type PartResult = { partNumber: number; etag: string };

function abortError() {
  return new DOMException("Upload cancelled", "AbortError");
}

function isAbort(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError";
}

function wait(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());

      return;
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    function onAbort() {
      clearTimeout(timer);
      reject(abortError());
    }

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export function putWithProgress(
  url: string,
  body: Blob,
  headers: Record<string, string>,
  onProgress: (loaded: number) => void,
  signal?: AbortSignal,
) {
  return new Promise<string | null>((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());

      return;
    }

    const request = new XMLHttpRequest();

    function onAbort() {
      request.abort();
    }

    function done() {
      signal?.removeEventListener("abort", onAbort);
    }

    request.open("PUT", url);

    for (const [name, value] of Object.entries(headers)) {
      request.setRequestHeader(name, value);
    }

    request.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        onProgress(event.loaded);
      }
    });

    request.addEventListener("load", () => {
      done();

      if (request.status >= 200 && request.status < 300) {
        onProgress(body.size);
        resolve(request.getResponseHeader("ETag"));
      } else {
        reject(new Error(`Upload failed with ${request.status}`));
      }
    });

    request.addEventListener("error", () => {
      done();
      reject(new Error("Upload failed: network error"));
    });

    request.addEventListener("abort", () => {
      done();
      reject(abortError());
    });

    signal?.addEventListener("abort", onAbort, { once: true });
    request.send(body);
  });
}

async function uploadSingle({
  apiUrl,
  token,
  file,
  signal,
  onProgress,
}: UploadFileOptions) {
  const { key, url, headers } = await callApi<{
    key: string;
    url: string;
    headers: Record<string, string>;
  }>(
    apiUrl,
    "sign-upload",
    token,
    { filename: file.name, contentType: file.type, size: file.size },
    signal,
  );

  await putWithProgress(
    url,
    file,
    headers,
    (loaded) => onProgress(loaded / file.size),
    signal,
  );

  return { key };
}

async function uploadPart(
  url: string,
  body: Blob,
  onProgress: (loaded: number) => void,
  signal?: AbortSignal,
) {
  let attempt = 1;

  while (true) {
    try {
      const etag = await putWithProgress(url, body, {}, onProgress, signal);

      if (!etag) {
        throw new Error("The storage bucket did not expose the ETag header");
      }

      return etag;
    } catch (error) {
      onProgress(0);

      if (isAbort(error) || attempt >= PART_ATTEMPTS) {
        throw error;
      }

      await wait(getRetryDelay(attempt), signal);
      attempt += 1;
    }
  }
}

async function uploadMultipart(options: UploadFileOptions) {
  const { apiUrl, token, file, signal, onProgress } = options;
  const { key, uploadId, partSize, partCount } = await callApi<{
    key: string;
    uploadId: string;
    partSize: number;
    partCount: number;
  }>(apiUrl, "multipart/create", token, {
    filename: file.name,
    contentType: file.type,
    size: file.size,
  });

  try {
    if (signal?.aborted) {
      throw abortError();
    }

    const ranges = getPartRanges(file.size, partSize, partCount);
    const inFlight = new Map<number, number>();
    const results: PartResult[] = [];
    let confirmed = 0;

    const report = () =>
      onProgress(getTransferred(confirmed, inFlight) / file.size);

    for (const batch of chunk(ranges, PART_BATCH_SIZE)) {
      const { urls } = await callApi<{
        urls: { partNumber: number; url: string }[];
      }>(
        apiUrl,
        "multipart/sign-parts",
        token,
        {
          key,
          uploadId,
          size: file.size,
          partNumbers: batch.map((range) => range.partNumber),
        },
        signal,
      );
      const urlByPart = new Map(
        urls.map((item) => [item.partNumber, item.url]),
      );
      const queue = [...batch];

      const worker = async () => {
        for (let range = queue.shift(); range; range = queue.shift()) {
          const { partNumber, start, end } = range;
          const url = urlByPart.get(partNumber);

          if (!url) {
            throw new Error(`Missing upload URL for part ${partNumber}`);
          }

          const etag = await uploadPart(
            url,
            file.slice(start, end),
            (loaded) => {
              inFlight.set(partNumber, loaded);
              report();
            },
            signal,
          );

          inFlight.delete(partNumber);
          confirmed += end - start;
          results.push({ partNumber, etag });
          report();
        }
      };

      const workers = Array.from(
        { length: Math.min(PART_CONCURRENCY, batch.length) },
        worker,
      );
      const settled = await Promise.allSettled(workers);
      const failure = settled.find((item) => item.status === "rejected");

      if (failure) {
        queue.length = 0;

        throw failure.reason;
      }
    }

    results.sort((a, b) => a.partNumber - b.partNumber);

    await callApi(
      apiUrl,
      "multipart/complete",
      token,
      { key, uploadId, parts: results },
      signal,
    );

    return { key };
  } catch (error) {
    await callApi(apiUrl, "multipart/abort", token, { key, uploadId }).catch(
      () => undefined,
    );

    throw error;
  }
}

export function uploadFile(options: UploadFileOptions) {
  return options.file.size < options.multipartThreshold
    ? uploadSingle(options)
    : uploadMultipart(options);
}

export async function downloadWithProgress(
  url: string,
  signal: AbortSignal,
  onProgress: (ratio: number) => void,
) {
  const response = await fetch(url, { signal });

  if (!response.ok || !response.body) {
    throw new Error(`Download failed with ${response.status}`);
  }

  const total = Number(response.headers.get("content-length")) || 0;
  const reader = response.body.getReader();
  const chunks: BlobPart[] = [];
  let received = 0;

  for (;;) {
    const { done, value } = await reader.read();

    if (done) break;

    chunks.push(value);
    received += value.byteLength;

    if (total) {
      onProgress(received / total);
    }
  }

  return new Blob(chunks, {
    type: response.headers.get("content-type") ?? "video/mp4",
  });
}

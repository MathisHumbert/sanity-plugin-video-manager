import { useCallback, useEffect, useRef, useState } from "react";
import { useClient } from "sanity";

import { useVideos } from "../components/video-context";
import { labels } from "../labels";
import { callApi } from "../lib/api";
import { API_VERSION } from "../lib/constants";
import { isJobActive, type RenditionJob } from "../lib/renditions";
import { getPlaybackUrl } from "../lib/server";
import { downloadWithProgress, putWithProgress } from "../lib/transfer";
import type { Rendition } from "../types";

export type RenditionRequest = {
  id: string;
  file?: File;
};

type RenditionSource = {
  storageKey?: string;
  width?: number;
  height?: number;
  duration?: number;
  renditionKeys: string[] | null;
};

type SignedRendition = {
  width: number;
  key: string;
  url: string;
  headers: Record<string, string>;
};

const SOURCE_QUERY = `*[_id == $id][0]{storageKey, width, height, duration, "renditionKeys": renditions[].storageKey}`;

function isAbort(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError";
}

function getErrorMessage(error: unknown) {
  if (isAbort(error)) {
    return labels.renditions.cancelled;
  }

  return error instanceof Error ? error.message : String(error);
}

export function useRenditionQueue() {
  const client = useClient({ apiVersion: API_VERSION });
  const { apiUrl, server } = useVideos();
  const [jobs, setJobs] = useState<Record<string, RenditionJob>>({});
  const queue = useRef<RenditionRequest[]>([]);
  const current = useRef<{ id: string; controller: AbortController } | null>(
    null,
  );
  const config = server.status === "ready" ? server.config : null;
  const configRef = useRef(config);
  const widths = config?.renditionWidths ?? [];

  configRef.current = config;

  const patchJob = useCallback((id: string, patch: Partial<RenditionJob>) => {
    setJobs((previous) => ({
      ...previous,
      [id]: { phase: "queued", progress: 0, ...previous[id], ...patch },
    }));
  }, []);

  const discard = useCallback(
    (keys: string[]) => {
      if (keys.length === 0) return Promise.resolve();

      return callApi(apiUrl, "discard-upload", client.config().token, {
        keys,
      }).then(
        () => undefined,
        () => undefined,
      );
    },
    [apiUrl, client],
  );

  const run = useCallback(
    async ({ id, file }: RenditionRequest, signal: AbortSignal) => {
      const settings = configRef.current;

      if (!settings) {
        throw new Error(labels.server.unavailable);
      }

      const token = client.config().token;
      const source = await client.fetch<RenditionSource | null>(SOURCE_QUERY, {
        id,
      });

      if (
        !source?.storageKey ||
        !source.width ||
        !source.height ||
        !source.duration
      ) {
        throw new Error(labels.renditions.missingMetadata);
      }

      let original: Blob | undefined = file;

      if (!original) {
        patchJob(id, { phase: "downloading", progress: 0 });
        original = await downloadWithProgress(
          getPlaybackUrl(settings.cdnUrl, source.storageKey),
          signal,
          (ratio) => patchJob(id, { progress: ratio }),
        );
      }

      patchJob(id, { phase: "encoding", progress: 0 });

      const { encodeRenditions } = await import("../lib/encode-renditions");
      const encoded = await encodeRenditions(
        original,
        {
          width: source.width,
          height: source.height,
          duration: source.duration,
        },
        settings.renditionWidths,
        { signal, onProgress: (ratio) => patchJob(id, { progress: ratio }) },
      );
      const stored: string[] = [];
      let renditions: (Rendition & { _type: "rendition" })[] = [];

      try {
        if (encoded.length > 0) {
          patchJob(id, { phase: "uploading", progress: 0 });

          const { renditions: signed } = await callApi<{
            renditions: SignedRendition[];
          }>(
            apiUrl,
            "sign-renditions",
            token,
            {
              id,
              renditions: encoded.map(({ width, blob }) => ({
                width,
                size: blob.size,
              })),
            },
            signal,
          );
          const total = encoded.reduce((sum, { blob }) => sum + blob.size, 0);
          let done = 0;

          for (const [index, { blob }] of encoded.entries()) {
            const target = signed[index];

            if (!target) {
              throw new Error(labels.renditions.failed);
            }

            await putWithProgress(
              target.url,
              blob,
              target.headers,
              (loaded) => patchJob(id, { progress: (done + loaded) / total }),
              signal,
            );
            stored.push(target.key);
            done += blob.size;
          }

          renditions = encoded.map(({ width, height, blob }, index) => ({
            _key: crypto.randomUUID().slice(0, 12),
            _type: "rendition",
            width,
            height,
            size: blob.size,
            storageKey: stored[index] ?? "",
          }));
        }

        patchJob(id, { phase: "saving", progress: 1 });
        await client.patch(id).set({ renditions }).commit();
      } catch (error) {
        await discard(stored);

        throw error;
      }

      await discard(source.renditionKeys?.filter(Boolean) ?? []);
    },
    [apiUrl, client, discard, patchJob],
  );

  const pump = useCallback(async () => {
    if (current.current) return;

    for (
      let request = queue.current.shift();
      request;
      request = queue.current.shift()
    ) {
      const controller = new AbortController();

      current.current = { id: request.id, controller };

      try {
        await run(request, controller.signal);
        patchJob(request.id, { phase: "done", progress: 1 });
      } catch (error) {
        patchJob(request.id, { phase: "error", error: getErrorMessage(error) });
      }
    }

    current.current = null;
  }, [patchJob, run]);

  const generate = useCallback(
    (requests: RenditionRequest[]) => {
      const busy = new Set([
        ...queue.current.map((request) => request.id),
        ...(current.current ? [current.current.id] : []),
      ]);
      const fresh = requests.filter((request) => !busy.has(request.id));

      if (fresh.length === 0) return;

      queue.current.push(...fresh);
      setJobs((previous) => {
        const next = { ...previous };

        for (const request of fresh) {
          next[request.id] = { phase: "queued", progress: 0 };
        }

        return next;
      });
      void pump();
    },
    [pump],
  );

  const cancel = useCallback((id: string) => {
    if (current.current?.id === id) {
      current.current.controller.abort();

      return;
    }

    queue.current = queue.current.filter((request) => request.id !== id);
    setJobs((previous) => {
      const next = { ...previous };

      delete next[id];

      return next;
    });
  }, []);

  const removeRendition = useCallback(
    async (videoId: string, rendition: Rendition, last: boolean) => {
      await client
        .patch(videoId)
        .unset([last ? "renditions" : `renditions[_key=="${rendition._key}"]`])
        .commit();
      await discard([rendition.storageKey]);
    },
    [client, discard],
  );

  useEffect(
    () => () => {
      queue.current = [];
      current.current?.controller.abort();
    },
    [],
  );

  const hasActive = Object.values(jobs).some(isJobActive);

  useEffect(() => {
    if (!hasActive) return;

    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", warn);

    return () => window.removeEventListener("beforeunload", warn);
  }, [hasActive]);

  return {
    enabled: widths.length > 0,
    jobs,
    generate,
    cancel,
    removeRendition,
  };
}

import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useClient, useCurrentUser } from "sanity";

import { RenditionContext } from "../components/rendition-context";
import { useVideos } from "../components/video-context";
import { callApi } from "../lib/api";
import { API_VERSION, VIDEO_ASSET_TYPE } from "../lib/constants";
import { getFingerprint } from "../lib/fingerprint";
import { captureStills, type VideoStills } from "../lib/stills";
import { uploadFile } from "../lib/transfer";
import {
  createUploadItem,
  getNextUploads,
  isActive,
  type UploadItem,
  type UploadLimits,
} from "../lib/upload";

const DUPLICATE_QUERY = `*[_type == "${VIDEO_ASSET_TYPE}" && fingerprint == $fingerprint][0]{_id, title}`;

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function getTitle(filename: string) {
  return filename.replace(/\.[^./]+$/, "");
}

function toImage(assetId: string) {
  return { _type: "image", asset: { _type: "reference", _ref: assetId } };
}

export function useUploadQueue() {
  const client = useClient({ apiVersion: API_VERSION });
  const user = useCurrentUser();
  const { apiUrl, server, state } = useVideos();
  const renditions = useContext(RenditionContext);
  const [items, setItems] = useState<UploadItem[]>([]);
  const itemsRef = useRef(items);
  const started = useRef(new Set<string>());
  const controllers = useRef(new Map<string, AbortController>());
  const previews = useRef(new Map<string, string>());
  const userName = user?.name;
  const tag = state.scope.type === "tag" ? state.scope.name : undefined;
  const config = server.status === "ready" ? server.config : null;

  itemsRef.current = items;

  const limits = useMemo<UploadLimits | null>(
    () =>
      config
        ? {
            maxFileSize: config.maxFileSize,
            acceptedTypes: config.acceptedTypes,
          }
        : null,
    [config],
  );

  const patchItem = useCallback((id: string, patch: Partial<UploadItem>) => {
    setItems((previous) =>
      previous.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }, []);

  const releasePreview = useCallback((id: string) => {
    const url = previews.current.get(id);

    if (url) {
      URL.revokeObjectURL(url);
      previews.current.delete(id);
    }
  }, []);

  const start = useCallback(
    async (item: UploadItem) => {
      if (!config) return;

      const controller = new AbortController();
      const { signal } = controller;
      const token = client.config().token;
      const assetIds: string[] = [];
      let key: string | undefined;
      let stillsError: unknown;

      controllers.current.set(item.id, controller);
      patchItem(item.id, { status: "preparing", progress: 0 });

      try {
        const fingerprint = await getFingerprint(item.file);
        const existing = await client.fetch<{
          _id: string;
          title?: string;
        } | null>(DUPLICATE_QUERY, { fingerprint });

        if (signal.aborted) return;

        if (existing) {
          patchItem(item.id, {
            status: "duplicate",
            progress: 100,
            videoId: existing._id,
            duplicateTitle: existing.title,
          });

          return;
        }

        const stillsPromise = captureStills(item.file).then(
          (result) => {
            if (started.current.has(item.id)) {
              const url = URL.createObjectURL(result.poster);

              previews.current.set(item.id, url);
              patchItem(item.id, { previewUrl: url });
            }

            return result;
          },
          (error: unknown) => {
            stillsError = error;
            controller.abort();

            return null;
          },
        );

        patchItem(item.id, { status: "uploading", progress: 0 });

        let lastProgress = 0;
        const uploaded = await uploadFile({
          apiUrl,
          token,
          file: item.file,
          multipartThreshold: config.multipartThreshold,
          signal,
          onProgress: (ratio) => {
            const progress = Math.round(ratio * 100);

            if (progress !== lastProgress) {
              lastProgress = progress;
              patchItem(item.id, { progress });
            }
          },
        });

        key = uploaded.key;

        const stills = (await stillsPromise) as VideoStills | null;

        if (!stills || signal.aborted) {
          throw stillsError ?? new DOMException("Cancelled", "AbortError");
        }

        patchItem(item.id, { status: "finishing", progress: 100 });

        const source = { name: "video-manager", id: key };
        const baseName = getTitle(item.file.name);
        const [poster, storyboard] = await Promise.all([
          client.assets.upload("image", stills.poster, {
            filename: `${baseName}-poster.jpg`,
            source,
          }),
          client.assets.upload("image", stills.storyboard, {
            filename: `${baseName}-storyboard.jpg`,
            source,
          }),
        ]);

        assetIds.push(poster._id, storyboard._id);

        const created = await client.create({
          _type: VIDEO_ASSET_TYPE,
          title: baseName,
          storageKey: key,
          filename: item.file.name,
          contentType: item.file.type,
          size: item.file.size,
          duration: stills.probe.duration,
          width: stills.probe.width,
          height: stills.probe.height,
          aspectRatio: stills.probe.aspectRatio,
          thumbnail: toImage(poster._id),
          storyboard: toImage(storyboard._id),
          storyboardColumns: stills.columns,
          storyboardRows: stills.rows,
          fingerprint,
          tags: item.tag ? [item.tag] : undefined,
          uploadedAt: new Date().toISOString(),
          uploadedBy: userName,
        });

        patchItem(item.id, {
          status: "done",
          progress: 100,
          videoId: created._id,
          finishedAt: Date.now(),
        });

        if (renditions?.enabled) {
          renditions.generate([{ id: created._id, file: item.file }]);
        }
      } catch (error) {
        if (key) {
          await callApi(apiUrl, "discard-upload", token, { keys: [key] }).catch(
            () => undefined,
          );
        }

        await Promise.allSettled(assetIds.map((id) => client.delete(id)));

        patchItem(item.id, {
          status: "error",
          error: getErrorMessage(stillsError ?? error),
        });
      } finally {
        controllers.current.delete(item.id);
      }
    },
    [apiUrl, client, config, patchItem, renditions, userName],
  );

  useEffect(() => {
    for (const item of getNextUploads(items)) {
      if (started.current.has(item.id)) continue;

      started.current.add(item.id);
      void start(item);
    }
  }, [items, start]);

  useEffect(() => {
    const running = controllers.current;
    const urls = previews.current;

    return () => {
      for (const controller of running.values()) {
        controller.abort();
      }

      for (const url of urls.values()) {
        URL.revokeObjectURL(url);
      }

      urls.clear();
    };
  }, []);

  const hasActive = items.some(isActive);

  useEffect(() => {
    if (!hasActive) return;

    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", warn);

    return () => window.removeEventListener("beforeunload", warn);
  }, [hasActive]);

  const discard = useCallback(
    (ids: string[]) => {
      for (const id of ids) {
        controllers.current.get(id)?.abort();
        controllers.current.delete(id);
        started.current.delete(id);
        releasePreview(id);
      }

      setItems((previous) => previous.filter((item) => !ids.includes(item.id)));
    },
    [releasePreview],
  );

  const addFiles = useCallback(
    (files: File[]) => {
      if (!limits || files.length === 0) return;

      const added = files.map((file) => createUploadItem(file, limits, tag));

      setItems((previous) => [...previous, ...added]);
    },
    [limits, tag],
  );

  const retry = useCallback(
    (id: string) => {
      started.current.delete(id);
      releasePreview(id);
      patchItem(id, {
        status: "queued",
        progress: 0,
        error: undefined,
        previewUrl: undefined,
      });
    },
    [patchItem, releasePreview],
  );

  const remove = useCallback((id: string) => discard([id]), [discard]);

  const clear = useCallback(
    () =>
      discard(
        itemsRef.current
          .filter((item) => !isActive(item))
          .map((item) => item.id),
      ),
    [discard],
  );

  return { items, limits, addFiles, retry, remove, clear };
}

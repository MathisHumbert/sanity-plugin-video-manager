import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useClient } from "sanity";

import { useVideos } from "../components/video-context";
import { API_VERSION, PAGE_SIZE } from "../lib/constants";
import { buildVideoQuery } from "../lib/filters";
import { videoIdsQuery, videosPageQuery } from "../lib/queries";
import type { VideoItem } from "../types";

type VideosPage = {
  items: VideoItem[];
  total: number;
};

export type VideosStatus = "loading" | "ready" | "error";

function mergeById(previous: VideoItem[], next: VideoItem[]) {
  const ids = new Set(previous.map((video) => video._id));

  return [...previous, ...next.filter((video) => !ids.has(video._id))];
}

export function useVideoList() {
  const client = useClient({ apiVersion: API_VERSION });
  const { state, revision } = useVideos();
  const { scope, search, sort, filters } = state;

  const [items, setItems] = useState<VideoItem[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<VideosStatus>("loading");
  const [error, setError] = useState<Error | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [listedFrom, setListedFrom] = useState(0);

  const requestRef = useRef(0);
  const loadedRef = useRef(0);

  const query = useMemo(
    () => buildVideoQuery({ scope, search, sort, filters }),
    [scope, search, sort, filters],
  );

  const fetchRange = useCallback(
    (start: number, end: number) =>
      client.fetch<VideosPage>(videosPageQuery(query.filter, query.order), {
        ...query.params,
        start,
        end,
      }),
    [client, query],
  );

  const fetchAllIds = useCallback(
    () =>
      client.fetch<string[]>(
        videoIdsQuery(query.filter, query.order),
        query.params,
      ),
    [client, query],
  );

  const fetchRef = useRef(fetchRange);

  useEffect(() => {
    fetchRef.current = fetchRange;
    loadedRef.current = 0;

    const id = ++requestRef.current;
    const startedAt = Date.now();

    setStatus("loading");
    setItems([]);
    setError(null);

    fetchRange(0, PAGE_SIZE).then(
      (page) => {
        if (id !== requestRef.current) return;

        loadedRef.current = page.items.length;
        setItems(page.items);
        setTotal(page.total);
        setListedFrom(startedAt);
        setStatus("ready");
      },
      (reason: Error) => {
        if (id !== requestRef.current) return;

        setError(reason);
        setStatus("error");
      },
    );
  }, [fetchRange, attempt]);

  useEffect(() => {
    if (revision === 0) return;

    const id = ++requestRef.current;
    const end = Math.max(loadedRef.current, PAGE_SIZE);
    const startedAt = Date.now();

    fetchRef.current(0, end).then(
      (page) => {
        if (id !== requestRef.current) return;

        loadedRef.current = page.items.length;
        setItems(page.items);
        setTotal(page.total);
        setListedFrom(startedAt);
      },
      () => undefined,
    );
  }, [revision]);

  const hasMore = status === "ready" && items.length < total;

  const loadMore = useCallback(() => {
    if (!hasMore || loadingMore) return;

    const id = requestRef.current;
    const start = loadedRef.current;

    setLoadingMore(true);

    fetchRange(start, start + PAGE_SIZE)
      .then(
        (page) => {
          if (id !== requestRef.current) return;

          setItems((previous) => {
            const merged = mergeById(previous, page.items);

            loadedRef.current = merged.length;

            return merged;
          });
          setTotal(page.total);
        },
        (reason: Error) => {
          if (id !== requestRef.current) return;

          setError(reason);
          setStatus("error");
        },
      )
      .finally(() => setLoadingMore(false));
  }, [fetchRange, hasMore, loadingMore]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  return {
    items,
    total,
    listedFrom,
    status,
    error,
    hasMore,
    loadingMore,
    loadMore,
    retry,
    fetchAllIds,
  };
}

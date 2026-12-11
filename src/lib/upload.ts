import { labels } from "../labels";
import { formatBytes } from "./format";
import { fill } from "./text";

export const MAX_PARALLEL_UPLOADS = 3;

export type UploadStatus =
  | "queued"
  | "preparing"
  | "uploading"
  | "finishing"
  | "done"
  | "duplicate"
  | "error"
  | "tooLarge"
  | "unsupported";

export type UploadItem = {
  id: string;
  file: File;
  status: UploadStatus;
  progress: number;
  tag?: string;
  previewUrl?: string;
  videoId?: string;
  finishedAt?: number;
  duplicateTitle?: string;
  error?: string;
};

export type UploadLimits = {
  maxFileSize: number;
  acceptedTypes: string[];
};

const ACTIVE_STATUSES: UploadStatus[] = [
  "queued",
  "preparing",
  "uploading",
  "finishing",
];

const RUNNING_STATUSES: UploadStatus[] = [
  "preparing",
  "uploading",
  "finishing",
];

const FINISHED_STATUSES: UploadStatus[] = ["done", "duplicate"];

export function createUploadItem(
  file: File,
  limits: UploadLimits,
  tag?: string,
): UploadItem {
  const status = !limits.acceptedTypes.includes(file.type)
    ? "unsupported"
    : file.size > limits.maxFileSize
      ? "tooLarge"
      : "queued";

  return { id: crypto.randomUUID(), file, status, progress: 0, tag };
}

export function isActive(item: UploadItem) {
  return ACTIVE_STATUSES.includes(item.status);
}

export function isRunning(item: UploadItem) {
  return RUNNING_STATUSES.includes(item.status);
}

export function isFinished(item: UploadItem) {
  return FINISHED_STATUSES.includes(item.status);
}

export function getUploadTiles(
  items: UploadItem[],
  listedIds: Set<string>,
  listedFrom: number,
) {
  return items.filter((item) => {
    if (!isFinished(item)) {
      return true;
    }

    return (
      item.status === "done" &&
      Boolean(item.videoId) &&
      !listedIds.has(item.videoId ?? "") &&
      (item.finishedAt ?? 0) >= listedFrom
    );
  });
}

export function describeUpload(item: UploadItem, limits: UploadLimits) {
  const size = formatBytes(item.file.size);

  switch (item.status) {
    case "queued":
      return fill(labels.upload.waiting, { size });
    case "preparing":
      return labels.upload.preparing;
    case "uploading":
      return fill(labels.upload.uploading, {
        loaded: formatBytes(Math.round((item.file.size * item.progress) / 100)),
        total: size,
      });
    case "finishing":
      return labels.upload.finishing;
    case "done":
      return fill(labels.upload.uploaded, { size });
    case "duplicate":
      return fill(labels.upload.duplicate, {
        title: item.duplicateTitle ?? labels.video.untitled,
      });
    case "tooLarge":
      return fill(labels.upload.tooLarge, {
        limit: formatBytes(limits.maxFileSize),
      });
    case "unsupported":
      return labels.upload.unsupported;
    case "error":
      return item.error ?? labels.upload.failed;
  }
}

export function getNextUploads(items: UploadItem[]) {
  const running = items.filter(isRunning).length;
  const slots = Math.max(MAX_PARALLEL_UPLOADS - running, 0);

  return items.filter((item) => item.status === "queued").slice(0, slots);
}

export function summarizeUploads(items: UploadItem[]) {
  const active = items.filter(isActive).length;
  const finished = items.filter(isFinished).length;
  const failed = items.length - active - finished;

  return {
    total: items.length,
    active,
    finished,
    failed,
    current: Math.min(finished + failed + 1, items.length),
  };
}

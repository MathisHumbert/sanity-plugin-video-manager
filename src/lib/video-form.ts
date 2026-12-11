import type { VideoDetails } from "../types";

export const TEXT_FIELDS = ["title", "altText", "description"] as const;

export type TextField = (typeof TEXT_FIELDS)[number];

export type VideoFormValues = Record<TextField, string> & {
  tags: string[];
};

export function toFormValues(video: VideoDetails): VideoFormValues {
  return {
    title: video.title ?? "",
    altText: video.altText ?? "",
    description: video.description ?? "",
    tags: video.tags ?? [],
  };
}

export function isSameForm(a: VideoFormValues, b: VideoFormValues) {
  return (
    TEXT_FIELDS.every((field) => a[field].trim() === b[field].trim()) &&
    a.tags.length === b.tags.length &&
    a.tags.every((tag, index) => b.tags[index] === tag)
  );
}

export function toTextPatch(values: Record<TextField, string>) {
  const set: Partial<Record<TextField, string>> = {};
  const unset: TextField[] = [];

  for (const field of TEXT_FIELDS) {
    const value = values[field].trim();

    if (value) {
      set[field] = value;
    } else {
      unset.push(field);
    }
  }

  return { set, unset };
}

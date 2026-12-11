import type { VideoReference } from "../types";

export type DocumentUsage = {
  id: string;
  type: string;
  title?: string;
  draft: boolean;
};

export function getPublishedId(id: string) {
  if (id.startsWith("drafts.")) return id.slice("drafts.".length);

  if (id.startsWith("versions.")) return id.split(".").slice(2).join(".");

  return id;
}

export function groupReferences(references: VideoReference[]) {
  const usages = new Map<string, DocumentUsage>();

  for (const reference of references) {
    const id = getPublishedId(reference._id);
    const draft = id !== reference._id;
    const existing = usages.get(id);

    usages.set(id, {
      id,
      type: reference._type,
      title: existing?.title ?? reference.title,
      draft: (existing?.draft ?? false) || draft,
    });
  }

  return [...usages.values()];
}

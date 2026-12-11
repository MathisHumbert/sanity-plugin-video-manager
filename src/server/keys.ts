const MAX_SLUG_LENGTH = 60;

function slugify(value: string) {
  return (
    value
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, MAX_SLUG_LENGTH) || "video"
  );
}

export function createStorageKey(prefix: string, filename: string) {
  const dot = filename.lastIndexOf(".");
  const base = dot > 0 ? filename.slice(0, dot) : filename;
  const rawExtension = dot > 0 ? filename.slice(dot + 1) : "";
  const extension =
    rawExtension.toLowerCase().replace(/[^a-z0-9]/g, "") || "mp4";
  const id = crypto.randomUUID().slice(0, 8);
  const name = `${id}-${slugify(base)}.${extension}`;

  return prefix ? `${prefix}/${name}` : name;
}

export function createRenditionKey(storageKey: string, width: number) {
  const dot = storageKey.lastIndexOf(".");
  const base =
    dot > storageKey.lastIndexOf("/") + 1
      ? storageKey.slice(0, dot)
      : storageKey;
  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 4);

  return `${base}.${width}-${id}.mp4`;
}

export function isManagedKey(prefix: string, key: unknown): key is string {
  if (typeof key !== "string" || !key || key.includes("..")) {
    return false;
  }

  if (key.startsWith("/") || key.includes("//")) {
    return false;
  }

  return prefix ? key.startsWith(`${prefix}/`) : !key.includes("/");
}

import { labels } from "../labels";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function formatBytes(bytes: number) {
  if (bytes < 1000) return `${bytes} B`;

  const units = ["KB", "MB", "GB"];
  let value = bytes / 1000;
  let unit = 0;

  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit += 1;
  }

  const rounded =
    value >= 10 || unit === 0 ? Math.round(value) : value.toFixed(1);

  return `${rounded} ${units[unit]}`;
}

export function formatDuration(seconds: number) {
  const total = Math.round(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = String(total % 60).padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${rest}`;
  }

  return `${minutes}:${rest}`;
}

export function formatDate(date: string) {
  return dateFormat.format(new Date(date));
}

export function formatDimensions(width: number, height: number) {
  return `${width}×${height}`;
}

export function formatUsage(count: number) {
  if (count === 0) return labels.video.unused;

  return `${count} ${count === 1 ? labels.video.doc : labels.video.docs}`;
}

export function getImageUrl(
  url: string,
  width: number,
  height: number,
  fit: "crop" | "max" = "crop",
) {
  const params = new URLSearchParams({
    w: String(width),
    h: String(height),
    fit,
    auto: "format",
  });

  return `${url}?${params}`;
}

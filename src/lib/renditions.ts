export type RenditionTarget = { width: number; height: number };

export const MAX_SIZE_RATIO = 0.9;

function even(value: number) {
  return value - (value % 2);
}

export function getRenditionTargets(
  widths: number[],
  source: { width: number; height: number },
): RenditionTarget[] {
  const unique = new Set(
    widths.map(even).filter((width) => width > 0 && width < source.width),
  );

  return [...unique]
    .sort((a, b) => b - a)
    .map((width) => ({
      width,
      height: Math.max(
        2,
        even(Math.round((width * source.height) / source.width)),
      ),
    }));
}

export function shouldKeep(size: number, ceiling: number) {
  return size <= ceiling * MAX_SIZE_RATIO;
}

export type RenditionPhase =
  | "queued"
  | "downloading"
  | "encoding"
  | "uploading"
  | "saving"
  | "done"
  | "error";

export type RenditionJob = {
  phase: RenditionPhase;
  progress: number;
  error?: string;
};

export function isJobActive(job: RenditionJob | undefined) {
  return Boolean(job && job.phase !== "done" && job.phase !== "error");
}

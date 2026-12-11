import {
  ALL_FORMATS,
  BlobSource,
  BufferTarget,
  Conversion,
  ConversionCanceledError,
  Input,
  Mp4OutputFormat,
  Output,
  Quality,
} from "mediabunny";

import { getRenditionTargets, shouldKeep } from "./renditions";

type RunOptions = {
  signal: AbortSignal;
  onProgress?: (ratio: number) => void;
};

type EncodedRendition = { width: number; height: number; blob: Blob };

const QUALITY = new Quality("high");
const PROBE_SECONDS = 0.3;

let encoderTurn: Promise<unknown> = Promise.resolve();

function exclusive<T>(task: () => Promise<T>) {
  const run = encoderTurn.then(task, task);

  encoderTurn = run.catch(() => undefined);

  return run;
}

function abortError() {
  return new DOMException("Encoding cancelled", "AbortError");
}

export function encodeRenditions(
  source: Blob,
  original: { width: number; height: number; duration: number },
  widths: number[],
  options: RunOptions,
): Promise<EncodedRendition[]> {
  return exclusive(() => encodeAll(source, original, widths, options));
}

async function encodeAll(
  source: Blob,
  original: { width: number; height: number; duration: number },
  widths: number[],
  { signal, onProgress }: RunOptions,
) {
  const targets = getRenditionTargets(widths, original);

  if (!targets.length) {
    return [];
  }

  await encode(source, targets[targets.length - 1]!, {
    signal,
    trim: { start: 0, end: Math.min(PROBE_SECONDS, original.duration) },
  });

  const pixels = targets.map(({ width, height }) => width * height);
  const total = pixels.reduce((sum, value) => sum + value, 0);
  const kept: EncodedRendition[] = [];
  let ceiling = source.size;
  let done = 0;

  for (const [index, target] of targets.entries()) {
    const blob = await encode(source, target, {
      signal,
      onProgress: (ratio) =>
        onProgress?.((done + ratio * pixels[index]!) / total),
    });

    done += pixels[index]!;
    onProgress?.(done / total);

    if (shouldKeep(blob.size, ceiling)) {
      kept.push({ ...target, blob });
      ceiling = blob.size;
    }
  }

  return kept;
}

async function encode(
  source: Blob,
  { width, height }: { width: number; height: number },
  {
    signal,
    onProgress,
    trim,
  }: RunOptions & { trim?: { start: number; end: number } },
) {
  if (signal.aborted) {
    throw abortError();
  }

  const input = new Input({
    source: new BlobSource(source),
    formats: ALL_FORMATS,
  });
  const target = new BufferTarget();
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: "in-memory" }),
    target,
  });
  let conversion: Conversion | undefined;
  const cancel = () => void conversion?.cancel();

  try {
    conversion = await Conversion.init({
      input,
      output,
      tracks: "primary",
      trim,
      showWarnings: false,
      video: {
        width,
        height,
        fit: "cover",
        codec: "avc",
        quality: QUALITY,
        forceTranscode: true,
      },
      audio: { codec: "aac" },
    });

    const unusable = conversion.discardedTracks.find(
      ({ reason }) => reason !== "discarded_by_user",
    );

    if (!conversion.isValid || unusable) {
      throw new Error(
        `This browser cannot encode this video (${unusable?.reason ?? "no usable track"})`,
      );
    }

    if (onProgress) {
      conversion.onProgress = (ratio) => onProgress(ratio);
    }

    signal.addEventListener("abort", cancel, { once: true });
    await conversion.execute();
  } catch (cause) {
    if (cause instanceof ConversionCanceledError) {
      throw abortError();
    }

    throw cause;
  } finally {
    signal.removeEventListener("abort", cancel);
    input.dispose();
  }

  if (!target.buffer) {
    throw new Error("The encoder produced no output");
  }

  return new Blob([target.buffer], { type: "video/mp4" });
}

import { readProbe, withVideoElement, type VideoProbe } from "./probe";

const POSTER_WIDTH = 1280;
const FRAME_WIDTH = 240;
const COLUMNS = 5;
const ROWS = 2;
const QUALITY = 0.82;
const SEEK_TIMEOUT = 15_000;

export type VideoStills = {
  probe: VideoProbe;
  poster: Blob;
  storyboard: Blob;
  columns: number;
  rows: number;
};

export function getPosterTime(duration: number) {
  return Math.min(1, duration * 0.1);
}

export function getStoryboardTimes(duration: number, count: number) {
  const from = duration * 0.02;
  const to = duration * 0.98;
  const step = (to - from) / Math.max(count - 1, 1);

  return Array.from({ length: count }, (_, index) => from + step * index);
}

export function captureStills(file: Blob): Promise<VideoStills> {
  return withVideoElement(file, async (video) => {
    const probe = await readProbe(video);
    const poster = await capturePoster(video, probe);
    const storyboard = await captureStoryboard(video, probe);

    return { probe, poster, storyboard, columns: COLUMNS, rows: ROWS };
  });
}

async function capturePoster(video: HTMLVideoElement, probe: VideoProbe) {
  const width = Math.min(POSTER_WIDTH, probe.width);
  const height = Math.round(width / probe.aspectRatio);
  const canvas = createCanvas(width, height);
  const context = getContext(canvas);

  await seek(video, getPosterTime(probe.duration));
  context.drawImage(video, 0, 0, width, height);

  return toBlob(canvas);
}

async function captureStoryboard(video: HTMLVideoElement, probe: VideoProbe) {
  const cellHeight = Math.round(FRAME_WIDTH / probe.aspectRatio);
  const canvas = createCanvas(FRAME_WIDTH * COLUMNS, cellHeight * ROWS);
  const context = getContext(canvas);
  const times = getStoryboardTimes(probe.duration, COLUMNS * ROWS);

  for (const [index, time] of times.entries()) {
    await seek(video, time);
    context.drawImage(
      video,
      (index % COLUMNS) * FRAME_WIDTH,
      Math.floor(index / COLUMNS) * cellHeight,
      FRAME_WIDTH,
      cellHeight,
    );
  }

  return toBlob(canvas);
}

function createCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");

  canvas.width = width;
  canvas.height = height;

  return canvas;
}

function getContext(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Could not get a 2d canvas context");
  }

  return context;
}

function seek(video: HTMLVideoElement, time: number) {
  return new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error(`Timed out seeking to ${time.toFixed(2)}s`));
    }, SEEK_TIMEOUT);

    function cleanup() {
      window.clearTimeout(timer);
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("error", onError);
    }

    function onSeeked() {
      cleanup();
      resolve();
    }

    function onError() {
      cleanup();
      reject(new Error("The browser failed while seeking"));
    }

    video.addEventListener("seeked", onSeeked);
    video.addEventListener("error", onError);
    video.currentTime = Math.max(0, Math.min(time, video.duration - 0.05));
  });
}

function toBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("The canvas produced no image"));
        }
      },
      "image/jpeg",
      QUALITY,
    );
  });
}

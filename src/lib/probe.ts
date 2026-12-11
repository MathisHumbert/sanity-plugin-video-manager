export type VideoProbe = {
  duration: number;
  width: number;
  height: number;
  aspectRatio: number;
};

const METADATA_TIMEOUT = 15_000;

export async function withVideoElement<T>(
  file: Blob,
  read: (video: HTMLVideoElement) => Promise<T>,
) {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");

  video.preload = "auto";
  video.muted = true;
  video.playsInline = true;
  video.src = url;

  try {
    await waitForMetadata(video);

    return await read(video);
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}

function waitForMetadata(video: HTMLVideoElement) {
  return new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error("Timed out while reading the video metadata"));
    }, METADATA_TIMEOUT);

    function cleanup() {
      window.clearTimeout(timer);
      video.removeEventListener("loadedmetadata", onLoaded);
      video.removeEventListener("error", onError);
    }

    function onLoaded() {
      cleanup();
      resolve();
    }

    function onError() {
      cleanup();
      reject(new Error("The browser could not decode this video"));
    }

    video.addEventListener("loadedmetadata", onLoaded);
    video.addEventListener("error", onError);
  });
}

function resolveDuration(video: HTMLVideoElement) {
  if (Number.isFinite(video.duration) && video.duration > 0) {
    return Promise.resolve(video.duration);
  }

  return new Promise<number>((resolve) => {
    const onTimeUpdate = () => {
      if (!Number.isFinite(video.duration)) return;

      video.removeEventListener("timeupdate", onTimeUpdate);
      video.currentTime = 0;
      resolve(video.duration);
    };

    video.addEventListener("timeupdate", onTimeUpdate);
    video.currentTime = 1e101;
  });
}

export function roundAspectRatio(width: number, height: number) {
  return Math.round((width / height) * 10_000) / 10_000;
}

export async function readProbe(video: HTMLVideoElement): Promise<VideoProbe> {
  const duration = await resolveDuration(video);
  const width = video.videoWidth;
  const height = video.videoHeight;

  if (!width || !height) {
    throw new Error("The video reports no dimensions");
  }

  return {
    duration,
    width,
    height,
    aspectRatio: roundAspectRatio(width, height),
  };
}

export function probeVideo(file: Blob) {
  return withVideoElement(file, readProbe);
}

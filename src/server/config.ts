export type StorageConfig = {
  provider: "s3" | "r2";
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  region?: string;
  accountId?: string;
  endpoint?: string;
};

/** @public */
export type VideoManagerServerConfig = {
  projectId: string;
  dataset: string;
  storage: StorageConfig;
  cdnUrl: string;
  prefix?: string;
  allowedOrigins?: string[];
  maxFileSize?: number;
  acceptedTypes?: string[];
  renditionWidths?: number[];
};

export type ResolvedConfig = Required<VideoManagerServerConfig>;

export const DEFAULT_MAX_FILE_SIZE = 2_000_000_000;

export const DEFAULT_ACCEPTED_TYPES = [
  "video/mp4",
  "video/quicktime",
  "video/webm",
];

export const MULTIPART_THRESHOLD = 100_000_000;

export function resolveConfig(
  config: VideoManagerServerConfig,
): ResolvedConfig {
  const missing: string[] = (
    ["projectId", "dataset", "cdnUrl"] as const
  ).filter((key) => !config[key]);
  const { storage } = config;

  if (!storage?.bucket || !storage.accessKeyId || !storage.secretAccessKey) {
    missing.push("storage");
  }

  if (storage?.provider === "r2" && !storage.accountId && !storage.endpoint) {
    missing.push("storage.accountId");
  }

  if (missing.length > 0) {
    throw new Error(`video-manager: missing config ${missing.join(", ")}`);
  }

  const renditionWidths = [...new Set(config.renditionWidths ?? [])].sort(
    (a, b) => b - a,
  );

  if (
    !renditionWidths.every(
      (width) => Number.isSafeInteger(width) && width > 0 && width % 2 === 0,
    )
  ) {
    throw new Error(
      "video-manager: renditionWidths must be positive even integers",
    );
  }

  return {
    ...config,
    cdnUrl: config.cdnUrl.replace(/\/+$/, ""),
    prefix: (config.prefix ?? "").replace(/^\/+|\/+$/g, ""),
    allowedOrigins: config.allowedOrigins ?? [],
    maxFileSize: config.maxFileSize ?? DEFAULT_MAX_FILE_SIZE,
    acceptedTypes: config.acceptedTypes ?? DEFAULT_ACCEPTED_TYPES,
    renditionWidths,
  };
}

import {
  MULTIPART_THRESHOLD,
  resolveConfig,
  type VideoManagerServerConfig,
} from "./config";
import {
  getBearerToken,
  getCorsHeaders,
  HttpError,
  json,
  readBody,
  readPositiveInteger,
  readString,
} from "./http";
import { createRenditionKey, createStorageKey, isManagedKey } from "./keys";
import { getPartCount, getPartLength, getPartSize } from "./parts";
import { createSanity, SanityError, type SanityUser } from "./sanity";
import { createStorage, StorageError, type CompletedPart } from "./storage";

export type { VideoManagerServerConfig } from "./config";

/** @public */
export type VideoManagerHandler = (request: Request) => Promise<Response>;

const ACCESS_CACHE_MS = 60_000;
const MAX_PARTS_PER_REQUEST = 100;

type Access = {
  user: SanityUser;
  canUpload: boolean;
  expiresAt: number;
};

/** @public */
export function createVideoManagerHandler(
  options: VideoManagerServerConfig,
): VideoManagerHandler {
  const config = resolveConfig(options);
  const sanity = createSanity(config.projectId, config.dataset);
  const storage = createStorage(config.storage);
  const accessCache = new Map<string, Access>();

  async function getAccess(token: string) {
    const cached = accessCache.get(token);

    if (cached && cached.expiresAt > Date.now()) {
      return cached;
    }

    const user = await sanity.getUser(token);

    if (!user) {
      throw new HttpError(401, "Sign in to the Studio to upload videos");
    }

    const access = {
      user,
      canUpload: await sanity.canCreate(token),
      expiresAt: Date.now() + ACCESS_CACHE_MS,
    };

    accessCache.set(token, access);

    return access;
  }

  async function requireUploader(request: Request) {
    const token = getBearerToken(request);

    if (!token) {
      throw new HttpError(401, "Missing Sanity token");
    }

    const access = await getAccess(token);

    if (!access.canUpload) {
      throw new HttpError(403, "You don't have permission to upload videos");
    }

    return token;
  }

  function readUpload(body: Record<string, unknown>) {
    const filename = readString(body, "filename");
    const contentType = readString(body, "contentType");
    const size = readPositiveInteger(body, "size");

    if (!config.acceptedTypes.includes(contentType)) {
      throw new HttpError(415, `${contentType} is not an accepted video type`);
    }

    if (size > config.maxFileSize) {
      throw new HttpError(413, "File is larger than the upload limit");
    }

    return { filename, contentType, size };
  }

  function readManagedKey(body: Record<string, unknown>) {
    const key = readString(body, "key");

    if (!isManagedKey(config.prefix, key)) {
      throw new HttpError(400, "Invalid key");
    }

    return key;
  }

  function readParts(body: Record<string, unknown>) {
    const parts = body.parts;

    if (!Array.isArray(parts) || parts.length === 0) {
      throw new HttpError(400, "Invalid parts");
    }

    return parts.map((part: unknown): CompletedPart => {
      const item = (part ?? {}) as Record<string, unknown>;

      return {
        partNumber: readPositiveInteger(item, "partNumber"),
        etag: readString(item, "etag"),
      };
    });
  }

  function readRenditions(body: Record<string, unknown>) {
    const renditions = body.renditions;

    if (
      !Array.isArray(renditions) ||
      renditions.length === 0 ||
      renditions.length > config.renditionWidths.length
    ) {
      throw new HttpError(400, "Invalid renditions");
    }

    const items = renditions.map((rendition: unknown) => {
      const item = (rendition ?? {}) as Record<string, unknown>;
      const width = readPositiveInteger(item, "width");
      const size = readPositiveInteger(item, "size");

      if (!config.renditionWidths.includes(width)) {
        throw new HttpError(400, `Unsupported rendition width ${width}`);
      }

      if (size > config.maxFileSize) {
        throw new HttpError(400, "Invalid size");
      }

      return { width, size };
    });

    if (new Set(items.map((item) => item.width)).size !== items.length) {
      throw new HttpError(400, "Invalid renditions");
    }

    return items;
  }

  async function route(request: Request, path: string) {
    if (request.method === "GET" && path.endsWith("/config")) {
      return json({
        cdnUrl: config.cdnUrl,
        maxFileSize: config.maxFileSize,
        acceptedTypes: config.acceptedTypes,
        renditionWidths: config.renditionWidths,
        multipartThreshold: MULTIPART_THRESHOLD,
      });
    }

    if (request.method !== "POST") {
      throw new HttpError(404, "Not found");
    }

    if (path.endsWith("/sign-upload")) {
      await requireUploader(request);

      const upload = readUpload(await readBody(request));
      const key = createStorageKey(config.prefix, upload.filename);
      const signed = await storage.signUpload(
        key,
        upload.contentType,
        upload.size,
      );

      return json({ key, ...signed });
    }

    if (path.endsWith("/multipart/create")) {
      await requireUploader(request);

      const upload = readUpload(await readBody(request));
      const key = createStorageKey(config.prefix, upload.filename);
      const uploadId = await storage.createMultipart(key, upload.contentType);

      return json({
        key,
        uploadId,
        partSize: getPartSize(upload.size),
        partCount: getPartCount(upload.size),
      });
    }

    if (path.endsWith("/multipart/sign-parts")) {
      await requireUploader(request);

      const body = await readBody(request);
      const key = readManagedKey(body);
      const uploadId = readString(body, "uploadId");
      const size = readPositiveInteger(body, "size");
      const partNumbers = body.partNumbers;
      const count = getPartCount(size);

      if (size > config.maxFileSize) {
        throw new HttpError(413, "File is larger than the upload limit");
      }

      if (
        !Array.isArray(partNumbers) ||
        partNumbers.length === 0 ||
        partNumbers.length > MAX_PARTS_PER_REQUEST ||
        !partNumbers.every(
          (value) => Number.isInteger(value) && value >= 1 && value <= count,
        )
      ) {
        throw new HttpError(400, "Invalid partNumbers");
      }

      const urls = await Promise.all(
        (partNumbers as number[]).map(async (partNumber) => ({
          partNumber,
          url: await storage.signPart(
            key,
            uploadId,
            partNumber,
            getPartLength(size, partNumber),
          ),
        })),
      );

      return json({ urls });
    }

    if (path.endsWith("/multipart/complete")) {
      await requireUploader(request);

      const body = await readBody(request);
      const key = readManagedKey(body);
      const uploadId = readString(body, "uploadId");
      const parts = readParts(body);

      await storage.completeMultipart(key, uploadId, parts);

      const size = await storage.getSize(key);

      if (size > config.maxFileSize) {
        await storage.deleteObjects([key]);

        throw new HttpError(413, "File is larger than the upload limit");
      }

      return json({ key, size });
    }

    if (path.endsWith("/multipart/abort")) {
      await requireUploader(request);

      const body = await readBody(request);
      const key = readManagedKey(body);
      const uploadId = readString(body, "uploadId");

      await storage.abortMultipart(key, uploadId);

      return json({ ok: true });
    }

    if (path.endsWith("/discard-upload")) {
      const token = await requireUploader(request);

      const body = await readBody(request);
      const keys = body.keys;

      if (
        !Array.isArray(keys) ||
        keys.length === 0 ||
        !keys.every((key) => isManagedKey(config.prefix, key))
      ) {
        throw new HttpError(400, "Invalid keys");
      }

      if (await sanity.hasVideosUsingKeys(token, keys as string[])) {
        throw new HttpError(
          409,
          "These files belong to a video in the library",
        );
      }

      const failed = await storage.deleteObjects(keys as string[]);

      return json({ failed });
    }

    if (path.endsWith("/sign-renditions")) {
      const token = getBearerToken(request);

      if (!token) {
        throw new HttpError(401, "Missing Sanity token");
      }

      await getAccess(token);

      if (config.renditionWidths.length === 0) {
        throw new HttpError(400, "Renditions are not enabled");
      }

      const body = await readBody(request);
      const id = readString(body, "id");
      const renditions = readRenditions(body);
      const video = await sanity.getVideoKeys(token, id);

      if (!video) {
        throw new HttpError(404, "Video not found");
      }

      const storageKey = video.storageKey;

      if (!isManagedKey(config.prefix, storageKey)) {
        throw new HttpError(400, "Invalid storage key");
      }

      if (!(await sanity.canUpdate(token, id))) {
        throw new HttpError(
          403,
          "You don't have permission to edit this video",
        );
      }

      const signed = await Promise.all(
        renditions.map(async ({ width, size }) => {
          const key = createRenditionKey(storageKey, width);

          return {
            width,
            key,
            ...(await storage.signUpload(key, "video/mp4", size)),
          };
        }),
      );

      return json({ renditions: signed });
    }

    if (path.endsWith("/delete")) {
      const token = getBearerToken(request);

      if (!token) {
        throw new HttpError(401, "Missing Sanity token");
      }

      await getAccess(token);

      const body = await readBody(request);
      const id = readString(body, "id");
      const video = await sanity.getVideoKeys(token, id);

      if (!video) {
        throw new HttpError(404, "Video not found");
      }

      const keys = [video.storageKey, ...(video.renditions ?? [])].filter(
        (key): key is string => isManagedKey(config.prefix, key),
      );

      await sanity.deleteDocument(token, id);

      const failed = await storage.deleteObjects(keys);

      return json({ failed });
    }

    throw new HttpError(404, "Not found");
  }

  return async (request) => {
    const cors = getCorsHeaders(request, config.allowedOrigins);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    const path = new URL(request.url).pathname.replace(/\/+$/, "");

    try {
      const response = await route(request, path);

      for (const [name, value] of cors) {
        response.headers.set(name, value);
      }

      return response;
    } catch (error) {
      if (error instanceof HttpError) {
        return json({ error: error.message }, error.status, cors);
      }

      if (error instanceof SanityError) {
        return json({ error: error.message }, error.status, cors);
      }

      if (error instanceof StorageError) {
        return json({ error: error.message }, 502, cors);
      }

      return json({ error: "Unexpected server error" }, 500, cors);
    }
  };
}

# sanity-plugin-video-manager

Video library for Sanity Studio: upload, manage and pick videos stored on S3 or Cloudflare R2.

It adds a **Videos** tool to the Studio, a video field for every reference to `video-asset`, and a server handler that signs uploads so your storage keys never reach the browser. Videos are plain files in your bucket, served by your CDN; Sanity only stores their metadata.

## Features

- Grid and list views with search, sort, filters, adjustable tile size and a storyboard you can scrub on hover
- Categories, with counts
- Inspector with a player, copy URL and download, title, accessible label, description, categories, poster and the documents using each video
- Multi-select with click, Cmd/Ctrl-click, Shift-click and checkboxes: add to a category, generate renditions or delete in bulk
- Upload with a button or drag and drop: multipart above 100 MB with parallel parts and retries, duplicate detection, poster and storyboard generated in the browser
- Optional renditions: smaller MP4 copies encoded in the browser with [Mediabunny](https://mediabunny.dev), no server-side transcoding
- "Needs attention" views: unused, missing poster, missing renditions
- A video field on every reference to `video-asset`, with a library dialog to pick or upload
- Safe delete: videos used by a document can't be deleted, and the bucket objects go with the document
- Live updates, infinite scroll, light and dark themes, responsive down to mobile
- Respects Studio permissions: upload, edit and delete actions are hidden or disabled for users who can't perform them

## Requirements

- Sanity Studio 6.9.2 or later (v6 or v7). Earlier versions ship `@sanity/ui` v3, which this plugin does not support.
- React 19
- An S3 or Cloudflare R2 bucket, publicly readable through a CDN or a public bucket URL
- A server route (Astro, Next.js, Remix, any `Request`/`Response` runtime) or a Cloudflare Worker to mount the handler

## How it works

```
Studio ──(Sanity token)──▶ your handler ──(signs URLs with your storage keys)
   │                            │
   │                            └─ checks the token and the user's Sanity permissions
   └──(signed PUT)──▶ bucket ──▶ CDN ──▶ your website
```

The Studio never sees your storage keys. For each upload it asks the handler for a signed URL, sends the file straight to the bucket, then creates a `video-asset` document. The handler only signs keys under your `prefix`, and only for users allowed to create `video-asset` documents.

## Install

```sh
npm install sanity-plugin-video-manager
```

```ts
// sanity.config.ts
import { defineConfig } from "sanity";
import { videoManager } from "sanity-plugin-video-manager";

export default defineConfig({
  // ...
  plugins: [videoManager({ apiUrl: "https://example.com/api/video-manager" })],
});
```

| Option   | Default              | Description                                                                                   |
| -------- | -------------------- | --------------------------------------------------------------------------------------------- |
| `apiUrl` | `/api/video-manager` | Base URL of the handler. A relative URL works when the Studio is served from the same origin. |

The plugin registers the `video-asset` document type. Reference it from your schemas:

```ts
defineField({
  name: "video",
  type: "reference",
  to: [{ type: "video-asset" }],
});
```

Every reference whose only target is `video-asset` gets the video field automatically.

## Server

`createVideoManagerHandler(config)` returns a `(request: Request) => Promise<Response>` function. Mount it on a catch-all route: it reads the last path segment (`/config`, `/sign-upload`, …), so any base path works.

```ts
import { createVideoManagerHandler } from "sanity-plugin-video-manager/server";

const handler = createVideoManagerHandler({
  projectId: process.env.SANITY_PROJECT_ID!,
  dataset: process.env.SANITY_DATASET!,
  cdnUrl: process.env.VIDEO_MANAGER_CDN_URL!,
  prefix: "videos",
  allowedOrigins: ["https://my-studio.sanity.studio", "http://localhost:3333"],
  storage: {
    provider: "r2",
    bucket: process.env.VIDEO_MANAGER_BUCKET!,
    accountId: process.env.VIDEO_MANAGER_R2_ACCOUNT_ID!,
    accessKeyId: process.env.VIDEO_MANAGER_ACCESS_KEY_ID!,
    secretAccessKey: process.env.VIDEO_MANAGER_SECRET_ACCESS_KEY!,
  },
});
```

| Option            | Default                                          | Description                                                                                                                                                                                     |
| ----------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `projectId`       | required                                         | Sanity project ID.                                                                                                                                                                              |
| `dataset`         | required                                         | Sanity dataset.                                                                                                                                                                                 |
| `cdnUrl`          | required                                         | Public base URL of the bucket. Playback URLs are `{cdnUrl}/{storageKey}`.                                                                                                                       |
| `storage`         | required                                         | `{ provider: "s3", bucket, region, accessKeyId, secretAccessKey }` or `{ provider: "r2", bucket, accountId, accessKeyId, secretAccessKey }`. Pass `endpoint` for another S3-compatible service. |
| `prefix`          | `""`                                             | Folder for the files, e.g. `videos`. The handler never signs or deletes a key outside it.                                                                                                       |
| `allowedOrigins`  | `[]`                                             | Studio origins allowed to call the handler (CORS). Not needed when the Studio is served from the same origin.                                                                                   |
| `maxFileSize`     | `2000000000` (2 GB)                              | Largest accepted upload, in bytes.                                                                                                                                                              |
| `acceptedTypes`   | `["video/mp4", "video/quicktime", "video/webm"]` | Accepted MIME types.                                                                                                                                                                            |
| `renditionWidths` | `[]`                                             | Widths of the smaller copies to encode, e.g. `[1920, 1280]`. Empty disables renditions.                                                                                                         |

The Studio reads everything it needs (`cdnUrl`, limits, rendition widths) from `GET {apiUrl}/config`, so these settings live in one place.

### `cdnUrl`

`cdnUrl` is whatever URL serves the bucket's root:

| Setup                                                         | `cdnUrl`                            |
| ------------------------------------------------------------- | ----------------------------------- |
| R2 public bucket (`r2.dev`)                                   | `https://pub-xxxx.r2.dev`           |
| R2 custom domain                                              | `https://videos.example.com`        |
| CloudFront with the bucket as origin                          | `https://dxxxx.cloudfront.net`      |
| S3 path-style URL, or a CDN that keeps the bucket in the path | `https://cdn.example.com/my-bucket` |

### Astro

```ts
// src/pages/api/video-manager/[...route].ts
import type { APIRoute } from "astro";

export const prerender = false;

export const ALL: APIRoute = ({ request }) => handler(request);
```

### Next.js (App Router)

```ts
// app/api/video-manager/[...route]/route.ts
export const GET = handler;
export const POST = handler;
export const OPTIONS = handler;
```

### Cloudflare Worker

```ts
import {
  createVideoManagerHandler,
  type VideoManagerHandler,
} from "sanity-plugin-video-manager/server";

let handler: VideoManagerHandler | undefined;

export default {
  fetch(request: Request, env: Env) {
    handler ??= createVideoManagerHandler({
      projectId: env.SANITY_PROJECT_ID,
      dataset: env.SANITY_DATASET,
      cdnUrl: env.VIDEO_MANAGER_CDN_URL,
      prefix: "videos",
      allowedOrigins: ["https://my-studio.sanity.studio"],
      storage: {
        provider: "r2",
        bucket: env.VIDEO_MANAGER_BUCKET,
        accountId: env.VIDEO_MANAGER_R2_ACCOUNT_ID,
        accessKeyId: env.VIDEO_MANAGER_ACCESS_KEY_ID,
        secretAccessKey: env.VIDEO_MANAGER_SECRET_ACCESS_KEY,
      },
    });

    return handler(request);
  },
};
```

Then set `apiUrl` to the Worker's URL, e.g. `https://video-manager.example.workers.dev`.

### Environment variables

Keep the storage keys on the server. Never expose them as `SANITY_STUDIO_*`, `PUBLIC_*` or `NEXT_PUBLIC_*` variables.

```sh
VIDEO_MANAGER_BUCKET=
VIDEO_MANAGER_ACCESS_KEY_ID=
VIDEO_MANAGER_SECRET_ACCESS_KEY=
VIDEO_MANAGER_REGION=          # S3
VIDEO_MANAGER_R2_ACCOUNT_ID=   # R2
VIDEO_MANAGER_CDN_URL=
```

### Permissions

Each request carries the Studio user's Sanity token. The handler checks it with Sanity, then asks Sanity, with a dry-run mutation, whether that user may create (upload) or update (renditions) `video-asset` documents. Deletes run as the user: Sanity refuses them for Viewers and for videos still referenced.

## Bucket setup

### Access keys

Create keys limited to this bucket, with read and write on objects:

- **R2**: R2 → Manage R2 API Tokens → Create API token, permission "Object Read & Write", restricted to the bucket.
- **S3**: an IAM user with `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject`, `s3:AbortMultipartUpload` and `s3:ListMultipartUploadParts` on `arn:aws:s3:::my-bucket/videos/*`.

### CORS

The browser uploads straight to the bucket and reads the files for the player, posters and renditions:

```json
[
  {
    "AllowedOrigins": [
      "https://my-studio.sanity.studio",
      "http://localhost:3333"
    ],
    "AllowedMethods": ["GET", "HEAD", "PUT"],
    "AllowedHeaders": ["content-type", "cache-control"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

`ExposeHeaders: ["ETag"]` is required for multipart uploads. If a CDN sits in front of the bucket, make it forward or add the CORS headers on `GET` too.

### Lifecycle rule

Add a rule that aborts incomplete multipart uploads after a day or a week, so an interrupted upload never leaves invisible parts behind. R2 applies one by default (7 days).

## Using the videos on your website

```ts
const query = `*[_type == "work"][0]{
  "video": video->{
    title,
    altText,
    storageKey,
    width,
    height,
    duration,
    "poster": thumbnail.asset->url,
    renditions[]{ width, storageKey }
  }
}`;

const url = (key: string) =>
  `${CDN_URL}/${key.split("/").map(encodeURIComponent).join("/")}`;
```

```tsx
<video
  src={url(video.storageKey)}
  poster={video.poster}
  aria-label={video.altText || video.title}
  playsInline
/>
```

With renditions, pick the smallest one at least as wide as the player, and fall back to the original.

## Migrating from the previous video library

The data model is the same (`video-asset` documents, keys and renditions), so no migration is needed.

1. Remove the old plugin and its `video-asset` schema type from the Studio (this plugin registers it).
2. Add `videoManager()` and mount the handler in place of the old API routes, with the same bucket, `prefix` and `cdnUrl`.
3. Existing videos keep their URLs. The new optional `fingerprint` field is only set on new uploads.

## Setup prompt

Paste this into your coding agent (Claude Code, Cursor, …) at the root of your project:

```
Install and configure sanity-plugin-video-manager in this project.

1. Install it: npm install sanity-plugin-video-manager
2. In the Sanity config, add videoManager({ apiUrl }) to plugins. apiUrl is the
   URL of the handler from step 3 (relative if the Studio runs on the same origin).
3. Mount the server handler from "sanity-plugin-video-manager/server" on a
   catch-all route of this project's framework (Astro: src/pages/api/video-manager/[...route].ts
   with `export const ALL`; Next.js App Router: app/api/video-manager/[...route]/route.ts
   exporting GET, POST and OPTIONS), or as a Cloudflare Worker if there is no server.
   Config: projectId and dataset from the existing Sanity config, cdnUrl, prefix
   ("videos" unless I say otherwise), allowedOrigins with the Studio's deployed URL
   and http://localhost:3333, storage from server-only env vars.
4. Add the env vars to .env.example (never commit real values, never expose them
   with SANITY_STUDIO_, PUBLIC_ or NEXT_PUBLIC_ prefixes): VIDEO_MANAGER_BUCKET,
   VIDEO_MANAGER_ACCESS_KEY_ID, VIDEO_MANAGER_SECRET_ACCESS_KEY, VIDEO_MANAGER_CDN_URL,
   and VIDEO_MANAGER_REGION (S3) or VIDEO_MANAGER_R2_ACCOUNT_ID (R2).
5. Ask me which provider I use (S3 or R2), then give me the exact steps to create
   the bucket, the scoped access keys, the public URL, the CORS policy and the
   lifecycle rule, following the README of sanity-plugin-video-manager.
6. Replace any existing video fields that should use the library with
   references to "video-asset".
Explain each change before making it.
```

## Local development

Build the plugin in watch mode (Node 22.18+ and npm 11+):

```sh
npm install
npm run dev
```

Link it from a test Studio with `"sanity-plugin-video-manager": "file:../sanity-plugin-video-manager"`, and dedupe `sanity`, `react`, `react-dom`, `styled-components` and `@sanity/ui` in `sanity.cli.ts` (`vite.resolve.dedupe`).

## Scripts

| Script              | What it does                   |
| ------------------- | ------------------------------ |
| `npm run build`     | Build `dist` with pkg-utils    |
| `npm run dev`       | Build in watch mode            |
| `npm run typecheck` | Type check with TypeScript     |
| `npm run format`    | Format with Prettier           |
| `npm test`          | Run the unit tests with Vitest |

## License

[MIT](LICENSE) © Mathis Humbert

import type { Image } from "sanity";

export type Rendition = {
  _key: string;
  width: number;
  height: number;
  size: number;
  storageKey: string;
};

export type VideoAsset = {
  _id: string;
  _rev: string;
  _type: "video-asset";
  _createdAt: string;
  _updatedAt: string;
  title: string;
  description?: string;
  altText?: string;
  thumbnail?: Image;
  storyboard?: Image;
  storyboardColumns?: number;
  storyboardRows?: number;
  tags?: string[];
  storageKey: string;
  filename?: string;
  contentType?: string;
  size?: number;
  duration?: number;
  width?: number;
  height?: number;
  aspectRatio?: number;
  renditions?: Rendition[];
  fingerprint?: string;
  uploadedAt?: string;
  uploadedBy?: string;
};

export type VideoItem = Pick<
  VideoAsset,
  | "_id"
  | "_createdAt"
  | "title"
  | "filename"
  | "altText"
  | "tags"
  | "size"
  | "duration"
  | "width"
  | "height"
  | "storageKey"
  | "storyboardColumns"
  | "storyboardRows"
> & {
  poster: string | null;
  storyboard: string | null;
  renditionWidths: number[] | null;
  usage: number;
};

export type TagCount = {
  name: string;
  count: number;
};

export type LibraryCounts = {
  all: number;
  unused: number;
  missingPoster: number;
  missingRenditions: number;
  uncategorized: number;
  tags: TagCount[];
};

export type VideoReference = {
  _id: string;
  _type: string;
  title?: string;
};

export type VideoDetails = VideoItem &
  Pick<
    VideoAsset,
    | "_rev"
    | "description"
    | "contentType"
    | "aspectRatio"
    | "uploadedAt"
    | "uploadedBy"
    | "thumbnail"
    | "renditions"
  > & {
    storyboardRef: string | null;
    references: VideoReference[];
  };

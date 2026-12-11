import { VIDEO_ASSET_TYPE } from "./constants";
import { SCOPE_FILTERS } from "./filters";

const VIDEO_FIELDS = `
  _id,
  _createdAt,
  title,
  filename,
  altText,
  tags,
  size,
  duration,
  width,
  height,
  storageKey,
  "poster": thumbnail.asset->url,
  "storyboard": storyboard.asset->url,
  storyboardColumns,
  storyboardRows,
  "renditionWidths": renditions[].width,
  "usage": count(*[references(^._id)])
`;

export function videosPageQuery(filter: string, order: string) {
  return `{
    "items": *[${filter}] | order(${order}) [$start...$end] {${VIDEO_FIELDS}},
    "total": count(*[${filter}])
  }`;
}

function countIn(condition: string) {
  return `count(*[(${SCOPE_FILTERS.all}) && (${condition})])`;
}

export const libraryCountsQuery = `{
  "all": count(*[${SCOPE_FILTERS.all}]),
  "unused": ${countIn(SCOPE_FILTERS.unused)},
  "missingPoster": ${countIn(SCOPE_FILTERS.missingPoster)},
  "missingRenditions": ${countIn(SCOPE_FILTERS.missingRenditions)},
  "uncategorized": ${countIn(SCOPE_FILTERS.uncategorized)},
  "tags": *[${SCOPE_FILTERS.all} && defined(tags)].tags[]
}`;

export const liveQuery = `*[_type == "${VIDEO_ASSET_TYPE}"]`;

export function videoIdsQuery(filter: string, order: string) {
  return `*[${filter}] | order(${order})._id`;
}

export const videoPreviewQuery = `*[_id == $id][0]{${VIDEO_FIELDS}}`;

export const videoDetailsQuery = `*[_id in $ids]{
  ${VIDEO_FIELDS},
  _rev,
  description,
  contentType,
  aspectRatio,
  uploadedAt,
  uploadedBy,
  thumbnail,
  "storyboardRef": storyboard.asset._ref,
  renditions[]{ _key, width, height, size, storageKey },
  "references": *[references(^._id)]{
    _id,
    _type,
    "title": coalesce(title, name, heading, label)
  }
}`;

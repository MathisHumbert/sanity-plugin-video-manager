import { CogIcon } from "@sanity/icons/Cog";
import { TiersIcon } from "@sanity/icons/Tiers";
import { VideoIcon } from "@sanity/icons/Video";
import { defineArrayMember, defineField, defineType } from "sanity";

import { formatBytes, formatDuration } from "../lib/format";
import { VIDEO_ASSET_TYPE } from "../lib/constants";

export const videoAssetType = defineType({
  name: VIDEO_ASSET_TYPE,
  title: "Video Asset",
  type: "document",
  icon: VideoIcon,
  liveEdit: true,
  groups: [
    { name: "content", title: "Content", icon: TiersIcon, default: true },
    { name: "technical", title: "Technical", icon: CogIcon },
  ],
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      group: "content",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "description",
      title: "Description",
      type: "text",
      rows: 3,
      group: "content",
    }),
    defineField({
      name: "altText",
      title: "Accessible label",
      description: "Read by screen readers. Falls back to the title.",
      type: "string",
      group: "content",
    }),
    defineField({
      name: "thumbnail",
      title: "Poster",
      type: "image",
      options: { hotspot: true },
      group: "content",
    }),
    defineField({
      name: "storyboard",
      title: "Storyboard",
      type: "image",
      group: "content",
      readOnly: true,
    }),
    defineField({
      name: "storyboardColumns",
      title: "Storyboard Columns",
      type: "number",
      group: "technical",
      readOnly: true,
      hidden: true,
    }),
    defineField({
      name: "storyboardRows",
      title: "Storyboard Rows",
      type: "number",
      group: "technical",
      readOnly: true,
      hidden: true,
    }),
    defineField({
      name: "tags",
      title: "Categories",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
      options: { layout: "tags" },
      group: "content",
    }),
    defineField({
      name: "storageKey",
      title: "Storage Key",
      type: "string",
      group: "technical",
      readOnly: true,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "filename",
      title: "Original Filename",
      type: "string",
      group: "technical",
      readOnly: true,
    }),
    defineField({
      name: "contentType",
      title: "Content Type",
      type: "string",
      group: "technical",
      readOnly: true,
    }),
    defineField({
      name: "size",
      title: "Size",
      description: "In bytes.",
      type: "number",
      group: "technical",
      readOnly: true,
    }),
    defineField({
      name: "duration",
      title: "Duration",
      description: "In seconds.",
      type: "number",
      group: "technical",
      readOnly: true,
    }),
    defineField({
      name: "width",
      title: "Width",
      type: "number",
      group: "technical",
      readOnly: true,
    }),
    defineField({
      name: "height",
      title: "Height",
      type: "number",
      group: "technical",
      readOnly: true,
    }),
    defineField({
      name: "aspectRatio",
      title: "Aspect Ratio",
      type: "number",
      group: "technical",
      readOnly: true,
    }),
    defineField({
      name: "renditions",
      title: "Renditions",
      type: "array",
      group: "technical",
      readOnly: true,
      of: [
        defineArrayMember({
          name: "rendition",
          type: "object",
          fields: [
            defineField({ name: "width", type: "number" }),
            defineField({ name: "height", type: "number" }),
            defineField({ name: "size", type: "number" }),
            defineField({ name: "storageKey", type: "string" }),
          ],
          preview: {
            select: { width: "width", height: "height", size: "size" },
            prepare({ width, height, size }) {
              return {
                title: `${width}×${height}`,
                subtitle:
                  typeof size === "number" ? formatBytes(size) : undefined,
              };
            },
          },
        }),
      ],
    }),
    defineField({
      name: "fingerprint",
      title: "Fingerprint",
      type: "string",
      group: "technical",
      readOnly: true,
      hidden: true,
    }),
    defineField({
      name: "uploadedAt",
      title: "Uploaded At",
      type: "datetime",
      group: "technical",
      readOnly: true,
    }),
    defineField({
      name: "uploadedBy",
      title: "Uploaded By",
      type: "string",
      group: "technical",
      readOnly: true,
    }),
  ],
  preview: {
    select: {
      title: "title",
      media: "thumbnail",
      duration: "duration",
      width: "width",
      height: "height",
    },
    prepare({ title, media, duration, width, height }) {
      const parts = [];

      if (typeof duration === "number") {
        parts.push(formatDuration(duration));
      }

      if (width && height) {
        parts.push(`${width}×${height}`);
      }

      return {
        title: title || "Untitled video",
        subtitle: parts.join(" · ") || undefined,
        media,
      };
    },
  },
});

import { PlayIcon } from "@sanity/icons/Play";
import { definePlugin, isReferenceSchemaType, type SchemaType } from "sanity";

import {
  createVideoInput,
  type VideoInputProps,
} from "./components/video-input";
import { VideoTool, type VideoToolOptions } from "./components/video-tool";
import { labels } from "./labels";
import { DEFAULT_API_URL, VIDEO_ASSET_TYPE } from "./lib/constants";
import { videoAssetType } from "./schema/video-asset";

/** @public */
export type VideoManagerConfig = {
  apiUrl?: string;
};

function isVideoReference(schemaType: SchemaType) {
  return (
    isReferenceSchemaType(schemaType) &&
    schemaType.to.length === 1 &&
    schemaType.to[0]?.name === VIDEO_ASSET_TYPE
  );
}

/** @public */
export const videoManager = definePlugin<VideoManagerConfig | void>(
  (config) => {
    const options: VideoToolOptions = {
      apiUrl: config?.apiUrl ?? DEFAULT_API_URL,
    };
    const VideoInput = createVideoInput(options.apiUrl);

    return {
      name: "sanity-plugin-video-manager",
      schema: { types: [videoAssetType] },
      document: {
        newDocumentOptions: (previous) =>
          previous.filter((item) => item.templateId !== VIDEO_ASSET_TYPE),
      },
      form: {
        components: {
          input: (props) =>
            isVideoReference(props.schemaType) ? (
              <VideoInput {...(props as VideoInputProps)} />
            ) : (
              props.renderDefault(props)
            ),
        },
      },
      tools: (previous) => [
        ...previous,
        {
          name: "video-manager",
          title: labels.toolTitle,
          icon: PlayIcon,
          component: VideoTool,
          options,
        },
      ],
    };
  },
);

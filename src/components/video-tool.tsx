import { ToastProvider } from "@sanity/ui/toast";
import type { Tool } from "sanity";

import { DEFAULT_API_URL } from "../lib/constants";
import { RenditionProvider } from "./rendition-provider";
import { UploadProvider } from "./upload-provider";
import { VideoLayout } from "./video-layout";
import { VideoProvider } from "./video-provider";

export type VideoToolOptions = {
  apiUrl: string;
};

type VideoToolProps = {
  tool: Tool<VideoToolOptions>;
};

export function VideoTool({ tool }: VideoToolProps) {
  return (
    <ToastProvider padding={3}>
      <VideoProvider apiUrl={tool.options?.apiUrl ?? DEFAULT_API_URL}>
        <RenditionProvider>
          <UploadProvider>
            <VideoLayout />
          </UploadProvider>
        </RenditionProvider>
      </VideoProvider>
    </ToastProvider>
  );
}

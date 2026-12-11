import { UploadIcon } from "@sanity/icons/Upload";
import { Button, type ButtonMode } from "@sanity/ui";
import { useRef } from "react";

import { labels } from "../labels";
import { useUploads } from "./upload-context";
import { useVideos } from "./video-context";

type UploadButtonProps = {
  mode?: ButtonMode;
  compact?: boolean;
};

export function UploadButton({ mode = "default", compact }: UploadButtonProps) {
  const { limits, addFiles } = useUploads();
  const { permissions } = useVideos();
  const inputRef = useRef<HTMLInputElement>(null);

  if (!permissions.canUpload) return null;

  return (
    <>
      <Button
        mode={mode}
        tone={mode === "default" ? "primary" : "default"}
        icon={UploadIcon}
        text={compact ? undefined : labels.upload.button}
        aria-label={labels.upload.button}
        fontSize={1}
        padding={2}
        disabled={!limits}
        onClick={() => inputRef.current?.click()}
      />

      <input
        ref={inputRef}
        type="file"
        multiple
        hidden
        accept={limits?.acceptedTypes.join(",") || undefined}
        onChange={(event) => {
          addFiles(Array.from(event.currentTarget.files ?? []));
          event.currentTarget.value = "";
        }}
      />
    </>
  );
}

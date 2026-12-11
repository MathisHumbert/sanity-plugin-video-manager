import { ImageIcon } from "@sanity/icons/Image";
import { UploadIcon } from "@sanity/icons/Upload";
import { Button, Card, Flex, Stack, Text } from "@sanity/ui";
import { useToast } from "@sanity/ui/toast";
import { useRef, useState, type RefObject } from "react";

import { useVideoMutations } from "../hooks/use-video-mutations";
import { labels } from "../labels";
import { getImageUrl } from "../lib/format";
import type { VideoDetails } from "../types";
import { FormField } from "./form-field";
import { useVideos } from "./video-context";

const MAX_FRAME_WIDTH = 1280;

const POSTER_WIDTH = 120;

const POSTER_HEIGHT = 75;

type PosterFieldProps = {
  video: VideoDetails;
  playerRef: RefObject<HTMLVideoElement | null>;
};

function captureFrame(player: HTMLVideoElement) {
  return new Promise<Blob>((resolve, reject) => {
    if (!player.videoWidth || !player.videoHeight) {
      reject(new Error("The video is not loaded yet"));

      return;
    }

    const scale = Math.min(1, MAX_FRAME_WIDTH / player.videoWidth);
    const canvas = document.createElement("canvas");

    canvas.width = Math.round(player.videoWidth * scale);
    canvas.height = Math.round(player.videoHeight * scale);

    const context = canvas.getContext("2d");

    if (!context) {
      reject(new Error("Canvas is not available"));

      return;
    }

    context.drawImage(player, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Couldn't capture the frame")),
      "image/jpeg",
      0.82,
    );
  });
}

export function PosterField({ video, playerRef }: PosterFieldProps) {
  const toast = useToast();
  const { permissions } = useVideos();
  const { setPoster } = useVideoMutations();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const filename = `${video.title || video._id}-poster.jpg`;

  async function update(getBlob: () => Promise<Blob>) {
    setBusy(true);

    try {
      await setPoster(video, await getBlob(), filename);
      toast.push({ status: "success", title: labels.inspector.posterUpdated });
    } catch (error) {
      toast.push({
        status: "error",
        title: labels.inspector.posterError,
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  }

  function handleFrame() {
    update(async () => {
      if (!playerRef.current) {
        throw new Error(labels.inspector.noPlayback);
      }

      return captureFrame(playerRef.current);
    });
  }

  function handleFile(file: File | undefined) {
    if (inputRef.current) {
      inputRef.current.value = "";
    }

    if (file) {
      update(async () => file);
    }
  }

  return (
    <FormField title={labels.inspector.poster}>
      <Card border radius={2} padding={3}>
        <Flex align="center" gap={3}>
          <Card
            tone="transparent"
            radius={2}
            overflow="hidden"
            style={{
              width: POSTER_WIDTH,
              height: POSTER_HEIGHT,
              flexShrink: 0,
            }}
          >
            {video.poster ? (
              <img
                src={getImageUrl(
                  video.poster,
                  POSTER_WIDTH * 2,
                  POSTER_HEIGHT * 2,
                )}
                alt=""
                style={{
                  display: "block",
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
            ) : (
              <Flex align="center" justify="center" height="fill">
                <Text size={1} muted>
                  <ImageIcon />
                </Text>
              </Flex>
            )}
          </Card>

          {permissions.canEdit && (
            <Stack gap={2} flex={1}>
              <Button
                mode="ghost"
                icon={ImageIcon}
                text={labels.inspector.useCurrentFrame}
                fontSize={1}
                padding={2}
                disabled={busy}
                onClick={handleFrame}
              />

              <Button
                mode="ghost"
                icon={UploadIcon}
                text={labels.inspector.uploadImage}
                fontSize={1}
                padding={2}
                disabled={busy}
                onClick={() => inputRef.current?.click()}
              />
            </Stack>
          )}
        </Flex>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => handleFile(event.currentTarget.files?.[0])}
        />
      </Card>
    </FormField>
  );
}

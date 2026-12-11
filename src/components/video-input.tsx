import { EllipsisHorizontalIcon } from "@sanity/icons/EllipsisHorizontal";
import { LaunchIcon } from "@sanity/icons/Launch";
import { PlayIcon } from "@sanity/icons/Play";
import { SearchIcon } from "@sanity/icons/Search";
import { SyncIcon } from "@sanity/icons/Sync";
import { TrashIcon } from "@sanity/icons/Trash";
import { WarningOutlineIcon } from "@sanity/icons/WarningOutline";
import { Box, Button, Card, Flex, Stack, Text } from "@sanity/ui";
import { Menu, MenuButton, MenuDivider, MenuItem } from "@sanity/ui/menu";
import { useState } from "react";
import {
  set,
  setIfMissing,
  unset,
  type ObjectInputProps,
  type Reference,
  type ReferenceSchemaType,
} from "sanity";
import { IntentLink } from "sanity/router";

import { useVideoPreview } from "../hooks/use-video-preview";
import { labels } from "../labels";
import { VIDEO_ASSET_TYPE } from "../lib/constants";
import { formatDimensions, formatDuration } from "../lib/format";
import type { VideoItem } from "../types";
import { VideoPickerDialog } from "./video-picker-dialog";
import { VideoThumbnail } from "./video-thumbnail";

export type VideoInputProps = ObjectInputProps<Reference, ReferenceSchemaType>;

const BLANK = "\u00a0";

function getRowText(video: VideoItem | null, loading: boolean) {
  if (video) {
    return {
      title: video.title || labels.video.untitled,
      details: getDetails(video),
    };
  }

  if (loading) {
    return { title: BLANK, details: BLANK };
  }

  return { title: labels.field.missing, details: labels.field.missingHint };
}

function getDetails(video: VideoItem) {
  return [
    typeof video.duration === "number" ? formatDuration(video.duration) : null,
    video.width && video.height
      ? formatDimensions(video.width, video.height)
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function createVideoInput(apiUrl: string) {
  return function VideoInput({
    id,
    value,
    schemaType,
    readOnly,
    onChange,
  }: VideoInputProps) {
    const [picking, setPicking] = useState(false);
    const ref = value?._ref;
    const { video, loading } = useVideoPreview(ref);
    const missing = !loading && !video;
    const row = getRowText(video, loading);

    function handleSelect(videoId: string) {
      setPicking(false);
      onChange([
        setIfMissing({ _type: schemaType.name }),
        set(videoId, ["_ref"]),
        schemaType.weak ? set(true, ["_weak"]) : unset(["_weak"]),
      ]);
    }

    const picker = picking && (
      <VideoPickerDialog
        apiUrl={apiUrl}
        subtitle={schemaType.title}
        currentId={ref}
        onClose={() => setPicking(false)}
        onSelect={handleSelect}
      />
    );

    if (!ref) {
      return (
        <>
          <Card border radius={2} padding={1}>
            <Flex align="center" gap={2}>
              <Flex align="center" gap={3} flex={1} paddingX={3} paddingY={2}>
                <Text size={1} muted>
                  <PlayIcon />
                </Text>

                <Text size={1} muted>
                  {labels.field.empty}
                </Text>
              </Flex>

              {!readOnly && (
                <Button
                  mode="bleed"
                  icon={SearchIcon}
                  text={labels.field.select}
                  fontSize={1}
                  padding={2}
                  onClick={() => setPicking(true)}
                />
              )}
            </Flex>
          </Card>

          {picker}
        </>
      );
    }

    return (
      <>
        <Card
          border
          radius={2}
          padding={1}
          tone={missing ? "caution" : undefined}
        >
          <Flex align="center" gap={2}>
            <Flex
              align="center"
              gap={3}
              flex={1}
              padding={1}
              style={{ minWidth: 0 }}
            >
              {video ? (
                <VideoThumbnail video={video} width={48} height={35} />
              ) : (
                <Flex
                  align="center"
                  justify="center"
                  style={{ width: 48, height: 35 }}
                >
                  <Text size={1} muted>
                    {missing ? <WarningOutlineIcon /> : <PlayIcon />}
                  </Text>
                </Flex>
              )}

              <Stack gap={2} flex={1} style={{ minWidth: 0 }}>
                <Text size={1} weight="medium" textOverflow="ellipsis">
                  {row.title}
                </Text>

                <Text size={0} muted textOverflow="ellipsis">
                  {row.details}
                </Text>
              </Stack>
            </Flex>

            {!readOnly && (
              <Box flex="none">
                <MenuButton
                  id={`${id}-menuButton`}
                  button={
                    <Button
                      mode="bleed"
                      icon={EllipsisHorizontalIcon}
                      padding={2}
                      aria-label={labels.field.menu}
                    />
                  }
                  popover={{ placement: "bottom-end", portal: true }}
                  menu={
                    <Menu>
                      <MenuItem
                        text={labels.field.clear}
                        tone="critical"
                        icon={TrashIcon}
                        onClick={() => onChange(unset())}
                      />
                      <MenuItem
                        text={labels.field.replace}
                        icon={SyncIcon}
                        onClick={() => setPicking(true)}
                      />
                      <MenuDivider />
                      <MenuItem
                        as={IntentLink}
                        intent="edit"
                        params={{ id: ref, type: VIDEO_ASSET_TYPE }}
                        target="_blank"
                        rel="noopener noreferrer"
                        text={labels.field.openInNewTab}
                        icon={LaunchIcon}
                      />
                    </Menu>
                  }
                />
              </Box>
            )}
          </Flex>
        </Card>

        {picker}
      </>
    );
  };
}

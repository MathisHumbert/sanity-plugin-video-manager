import { LinkIcon } from "@sanity/icons/Link";
import { TrashIcon } from "@sanity/icons/Trash";
import { Box, Button, Card, Flex, Stack, Text } from "@sanity/ui";
import { useToast } from "@sanity/ui/toast";
import { useState, type ReactNode } from "react";

import { labels } from "../labels";
import { formatBytes, formatDimensions } from "../lib/format";
import {
  isJobActive,
  type RenditionJob,
  type RenditionPhase,
} from "../lib/renditions";
import { getPlaybackUrl } from "../lib/server";
import type { Rendition, VideoDetails } from "../types";
import { CautionBadge } from "./caution-badge";
import { FormField } from "./form-field";
import { ProgressBar } from "./progress-bar";
import { useRenditions } from "./rendition-context";
import { useVideos } from "./video-context";

const PHASE_LABELS: Partial<Record<RenditionPhase, string>> = {
  queued: labels.renditions.queued,
  downloading: labels.renditions.downloading,
  encoding: labels.renditions.encoding,
  uploading: labels.renditions.uploading,
  saving: labels.renditions.saving,
};

function getActionLabel(job: RenditionJob | undefined, missing: boolean) {
  if (job?.phase === "error") {
    return labels.renditions.retry;
  }

  return missing ? labels.renditions.generate : labels.renditions.regenerate;
}

type RenditionSectionProps = {
  video: VideoDetails;
};

type RenditionRowProps = {
  label: string;
  detail: string;
  children?: ReactNode;
};

function RenditionRow({ label, detail, children }: RenditionRowProps) {
  return (
    <Card border radius={2} paddingLeft={3} paddingRight={1} paddingY={1}>
      <Flex align="center" gap={2} style={{ minHeight: 33 }}>
        <Box flex={1} style={{ minWidth: 0 }}>
          <Text size={1} weight="medium" textOverflow="ellipsis">
            {label}
          </Text>
        </Box>

        <Text size={1} muted>
          {detail}
        </Text>

        {children}
      </Flex>
    </Card>
  );
}

export function RenditionSection({ video }: RenditionSectionProps) {
  const { server, permissions } = useVideos();
  const { jobs, generate, cancel, removeRendition } = useRenditions();
  const toast = useToast();
  const [removing, setRemoving] = useState<string | null>(null);
  const job = jobs[video._id];
  const active = isJobActive(job);
  const ready = server.status === "ready";
  const renditions = video.renditions ?? [];
  const missing = !video.renditions;
  const notNeeded = !missing && renditions.length === 0;

  function copyUrl(rendition: Rendition) {
    if (!ready) return;

    navigator.clipboard
      .writeText(getPlaybackUrl(server.config.cdnUrl, rendition.storageKey))
      .then(() =>
        toast.push({ status: "success", title: labels.inspector.urlCopied }),
      );
  }

  function remove(rendition: Rendition) {
    setRemoving(rendition._key);
    removeRendition(video._id, rendition, renditions.length === 1)
      .catch((error: unknown) =>
        toast.push({
          status: "error",
          title: labels.renditions.removeError,
          description: error instanceof Error ? error.message : undefined,
        }),
      )
      .finally(() => setRemoving(null));
  }

  return (
    <FormField title={labels.renditions.title}>
      <Stack gap={2}>
        {video.width && video.height && (
          <RenditionRow
            label={labels.renditions.original}
            detail={[
              formatDimensions(video.width, video.height),
              video.size ? formatBytes(video.size) : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          />
        )}

        {renditions.map((rendition) => (
          <RenditionRow
            key={rendition._key}
            label={formatDimensions(rendition.width, rendition.height)}
            detail={formatBytes(rendition.size)}
          >
            <Button
              mode="bleed"
              icon={LinkIcon}
              fontSize={1}
              padding={2}
              disabled={!ready}
              aria-label={labels.inspector.copyUrl}
              onClick={() => copyUrl(rendition)}
            />

            {permissions.canEdit && (
              <Button
                mode="bleed"
                tone="critical"
                icon={TrashIcon}
                fontSize={1}
                padding={2}
                disabled={!ready || active || removing !== null}
                aria-label={labels.renditions.remove}
                onClick={() => remove(rendition)}
              />
            )}
          </RenditionRow>
        ))}

        {!active && missing && (
          <Flex>
            <CautionBadge>{labels.renditions.missing}</CautionBadge>
          </Flex>
        )}

        {!active && notNeeded && (
          <Text size={1} muted>
            {labels.renditions.noneHint}
          </Text>
        )}

        {job && active && (
          <Stack gap={2} paddingY={1}>
            <Flex align="center" gap={2}>
              <Box flex={1}>
                <Text size={1} muted>
                  {PHASE_LABELS[job.phase]}
                </Text>
              </Box>

              <Text size={1} muted>
                {Math.round(job.progress * 100)}%
              </Text>
            </Flex>

            <ProgressBar value={job.progress * 100} />
          </Stack>
        )}

        {job?.phase === "error" && (
          <Card tone="critical" radius={2} padding={3}>
            <Text size={1}>{job.error ?? labels.renditions.failed}</Text>
          </Card>
        )}

        {(active || !notNeeded || job?.phase === "error") && (
          <Flex>
            {active ? (
              <Button
                mode="ghost"
                text={labels.renditions.cancel}
                fontSize={1}
                padding={2}
                onClick={() => cancel(video._id)}
              />
            ) : (
              permissions.canEdit && (
                <Button
                  mode="ghost"
                  text={getActionLabel(job, missing)}
                  fontSize={1}
                  padding={2}
                  disabled={!ready}
                  onClick={() => generate([{ id: video._id }])}
                />
              )
            )}
          </Flex>
        )}
      </Stack>
    </FormField>
  );
}

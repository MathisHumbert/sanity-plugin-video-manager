import { Badge, Box, Button, Card, Flex, Stack, Text } from "@sanity/ui";
import { useState } from "react";
import { useSchema } from "sanity";
import { IntentLink } from "sanity/router";

import { labels } from "../labels";
import { groupReferences } from "../lib/references";
import { fill, plural } from "../lib/text";
import type { VideoReference } from "../types";
import { FormField } from "./form-field";

const VISIBLE_COUNT = 5;

type UsageListProps = {
  references: VideoReference[];
};

export function UsageList({ references }: UsageListProps) {
  const schema = useSchema();
  const [expanded, setExpanded] = useState(false);
  const usages = groupReferences(references);
  const visible = expanded ? usages : usages.slice(0, VISIBLE_COUNT);
  const hidden = usages.length > VISIBLE_COUNT;
  const title = fill(labels.inspector.usedIn, {
    count: usages.length,
    documents: plural(
      usages.length,
      labels.inspector.document,
      labels.inspector.documents,
    ),
  });

  return (
    <FormField title={title}>
      {usages.length === 0 ? (
        <Text size={1} muted>
          {labels.inspector.notUsed}
        </Text>
      ) : (
        <Stack gap={2}>
          {visible.map((usage) => (
            <Card
              key={usage.id}
              as={IntentLink}
              intent="edit"
              params={{ id: usage.id, type: usage.type }}
              border
              radius={2}
              padding={3}
            >
              <Flex align="center" gap={3}>
                <Stack gap={2} flex={1} style={{ minWidth: 0 }}>
                  <Text size={1} weight="medium" textOverflow="ellipsis">
                    {usage.title || labels.inspector.untitled}
                  </Text>

                  <Text size={1} muted textOverflow="ellipsis">
                    {schema.get(usage.type)?.title ?? usage.type}
                  </Text>
                </Stack>

                <Box>
                  <Badge
                    tone={usage.draft ? "caution" : "positive"}
                    fontSize={0}
                    radius={2}
                    padding={1}
                  >
                    {usage.draft
                      ? labels.inspector.draft
                      : labels.inspector.published}
                  </Badge>
                </Box>
              </Flex>
            </Card>
          ))}

          {hidden && (
            <Flex>
              <Button
                mode="bleed"
                text={
                  expanded
                    ? labels.inspector.showLess
                    : fill(labels.inspector.showAll, { count: usages.length })
                }
                fontSize={1}
                padding={2}
                onClick={() => setExpanded((value) => !value)}
              />
            </Flex>
          )}
        </Stack>
      )}
    </FormField>
  );
}

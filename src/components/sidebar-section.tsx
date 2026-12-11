import { Box, Label, Stack } from "@sanity/ui";
import type { ReactNode } from "react";

type SidebarSectionProps = {
  title: string;
  children: ReactNode;
};

export function SidebarSection({ title, children }: SidebarSectionProps) {
  return (
    <Stack>
      <Box paddingX={2} paddingTop={3} paddingBottom={2}>
        <Label size={1} muted>
          {title}
        </Label>
      </Box>

      {children}
    </Stack>
  );
}

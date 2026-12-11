import { Stack, Text } from "@sanity/ui";
import type { ReactNode } from "react";

type FormFieldProps = {
  title: string;
  description?: string;
  children: ReactNode;
};

export function FormField({ title, description, children }: FormFieldProps) {
  return (
    <Stack gap={3}>
      <Stack gap={2}>
        <Text size={1} weight="medium">
          {title}
        </Text>

        {description && (
          <Text size={1} muted>
            {description}
          </Text>
        )}
      </Stack>

      {children}
    </Stack>
  );
}

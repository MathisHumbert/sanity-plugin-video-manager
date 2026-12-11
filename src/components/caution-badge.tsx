import { Badge } from "@sanity/ui";
import type { ReactNode } from "react";

type CautionBadgeProps = {
  children: ReactNode;
};

export function CautionBadge({ children }: CautionBadgeProps) {
  return (
    <Badge
      tone="caution"
      fontSize={0}
      radius={2}
      padding={1}
      style={{
        paddingLeft: 6,
        paddingRight: 6,
        flexShrink: 0,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </Badge>
  );
}

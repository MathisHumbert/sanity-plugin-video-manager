import { Box, useTheme_v2 } from "@sanity/ui";

type ProgressBarProps = {
  value: number;
  width?: number;
  tone?: "default" | "caution";
};

export function ProgressBar({
  value,
  width,
  tone = "default",
}: ProgressBarProps) {
  const { color } = useTheme_v2();
  const states = color.selectable[tone];

  return (
    <Box
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      flex={width ? undefined : 1}
      style={{
        width,
        height: 4,
        borderRadius: 3,
        overflow: "hidden",
        background: states.pressed.bg,
      }}
    >
      <Box
        style={{
          width: `${value}%`,
          height: "100%",
          background: states.selected.bg,
          transition: "width 150ms ease-out",
        }}
      />
    </Box>
  );
}

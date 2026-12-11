import { Box } from "@sanity/ui";
import { useRef, useState, type PointerEvent, type ReactNode } from "react";

import {
  getFrameIndex,
  getSpritePosition,
  getSpriteSize,
} from "../lib/storyboard";

const TILE_ASPECT_RATIO = 4 / 3;

type StoryboardScrubProps = {
  storyboard: string | null;
  columns: number | null;
  rows: number | null;
  aspectRatio: number | null;
  children: ReactNode;
};

export function StoryboardScrub({
  storyboard,
  columns,
  rows,
  aspectRatio,
  children,
}: StoryboardScrubProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<number | null>(null);
  const scrubbable = Boolean(storyboard && columns && rows);
  const wide = (aspectRatio ?? TILE_ASPECT_RATIO) > TILE_ASPECT_RATIO;

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const rect = ref.current?.getBoundingClientRect();

    if (!scrubbable || !columns || !rows || !rect || rect.width === 0) return;

    const next = getFrameIndex(
      (event.clientX - rect.left) / rect.width,
      columns,
      rows,
    );

    setFrame((current) => (current === next ? current : next));
  }

  return (
    <Box
      ref={ref}
      style={{ position: "relative", width: "100%", height: "100%" }}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setFrame(null)}
    >
      {children}

      {scrubbable && frame !== null && columns && rows && (
        <Box
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            aspectRatio: aspectRatio ?? TILE_ASPECT_RATIO,
            width: wide ? "auto" : "100%",
            height: wide ? "100%" : "auto",
            backgroundImage: `url(${storyboard})`,
            backgroundRepeat: "no-repeat",
            backgroundSize: getSpriteSize(columns, rows),
            backgroundPosition: getSpritePosition(frame, columns, rows),
            pointerEvents: "none",
          }}
        />
      )}
    </Box>
  );
}

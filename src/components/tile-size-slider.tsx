import { useTheme_v2 } from "@sanity/ui";
import type { CSSProperties } from "react";
import { styled } from "styled-components";

import { labels } from "../labels";
import { MAX_TILE_SIZE, MIN_TILE_SIZE } from "../lib/constants";
import { useVideos } from "./video-context";

type RangeProps = {
  $track: string;
  $fill: string;
  $focus: string;
};

const Range = styled.input<RangeProps>`
  appearance: none;
  width: 80px;
  height: 16px;
  margin: 0;
  background: transparent;
  cursor: pointer;

  &::-webkit-slider-runnable-track {
    height: 4px;
    border-radius: 2px;
    background: linear-gradient(
      to right,
      ${(props) => props.$fill} var(--fill),
      ${(props) => props.$track} var(--fill)
    );
  }

  &::-moz-range-track {
    height: 4px;
    border-radius: 2px;
    background: ${(props) => props.$track};
  }

  &::-moz-range-progress {
    height: 4px;
    border-radius: 2px;
    background: ${(props) => props.$fill};
  }

  &::-webkit-slider-thumb {
    appearance: none;
    width: 12px;
    height: 12px;
    margin-top: -4px;
    border: none;
    border-radius: 50%;
    background: ${(props) => props.$fill};
  }

  &::-moz-range-thumb {
    width: 12px;
    height: 12px;
    border: none;
    border-radius: 50%;
    background: ${(props) => props.$fill};
  }

  &:focus-visible {
    outline: 2px solid ${(props) => props.$focus};
    outline-offset: 2px;
    border-radius: 2px;
  }
`;

export function TileSizeSlider() {
  const { state, update } = useVideos();
  const { color } = useTheme_v2();
  const states = color.selectable.default;
  const fill =
    ((state.tileSize - MIN_TILE_SIZE) / (MAX_TILE_SIZE - MIN_TILE_SIZE)) * 100;

  return (
    <Range
      type="range"
      min={MIN_TILE_SIZE}
      max={MAX_TILE_SIZE}
      step={10}
      value={state.tileSize}
      aria-label={labels.header.tileSize}
      $track={states.pressed.bg}
      $fill={states.selected.bg}
      $focus={color.focusRing}
      style={{ "--fill": `${fill}%` } as CSSProperties}
      onChange={(event) =>
        update({ tileSize: Number(event.currentTarget.value) })
      }
    />
  );
}

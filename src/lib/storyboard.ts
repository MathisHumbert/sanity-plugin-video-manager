export function getFrameIndex(ratio: number, columns: number, rows: number) {
  const count = columns * rows;
  const frame = Math.floor(ratio * count);

  return Math.min(Math.max(frame, 0), count - 1);
}

export function getSpritePosition(
  frame: number,
  columns: number,
  rows: number,
) {
  const column = frame % columns;
  const row = Math.floor(frame / columns);
  const x = columns > 1 ? (column / (columns - 1)) * 100 : 0;
  const y = rows > 1 ? (row / (rows - 1)) * 100 : 0;

  return `${x}% ${y}%`;
}

export function getSpriteSize(columns: number, rows: number) {
  return `${columns * 100}% ${rows * 100}%`;
}

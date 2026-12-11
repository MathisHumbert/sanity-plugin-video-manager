const MIB = 1024 * 1024;
const MIN_PART_SIZE = 16 * MIB;
const MAX_PARTS = 10_000;

export function getPartSize(size: number) {
  const needed = Math.ceil(size / MAX_PARTS / MIB) * MIB;

  return Math.max(MIN_PART_SIZE, needed);
}

export function getPartCount(size: number) {
  return Math.ceil(size / getPartSize(size));
}

export function getPartLength(size: number, partNumber: number) {
  const partSize = getPartSize(size);
  const count = getPartCount(size);

  if (partNumber < count) return partSize;

  return size - partSize * (count - 1);
}

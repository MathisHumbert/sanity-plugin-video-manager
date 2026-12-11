const SAMPLE_SIZE = 1024 * 1024;

export function toHex(buffer: ArrayBuffer) {
  return Array.from(new Uint8Array(buffer), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export async function getFingerprint(file: Blob) {
  const sample =
    file.size <= SAMPLE_SIZE * 2
      ? file
      : new Blob([
          file.slice(0, SAMPLE_SIZE),
          file.slice(file.size - SAMPLE_SIZE),
        ]);
  const digest = await crypto.subtle.digest(
    "SHA-256",
    await sample.arrayBuffer(),
  );

  return `${file.size}-${toHex(digest)}`;
}

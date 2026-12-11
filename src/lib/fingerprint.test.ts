import { describe, expect, it } from "vitest";

import { getFingerprint } from "./fingerprint";

const MIB = 1024 * 1024;

describe("getFingerprint", () => {
  it("prefixes the size and hashes small files whole", async () => {
    const fingerprint = await getFingerprint(new Blob(["abc"]));

    expect(fingerprint).toBe(
      "3-ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });

  it("is stable for identical content", async () => {
    const a = await getFingerprint(new Blob([new Uint8Array(3 * MIB)]));
    const b = await getFingerprint(new Blob([new Uint8Array(3 * MIB)]));

    expect(a).toBe(b);
  });

  it("ignores the middle of large files but not the ends", async () => {
    const base = new Uint8Array(4 * MIB);
    const middle = base.slice();
    const end = base.slice();

    middle[2 * MIB] = 1;
    end[4 * MIB - 1] = 1;

    const reference = await getFingerprint(new Blob([base]));

    expect(await getFingerprint(new Blob([middle]))).toBe(reference);
    expect(await getFingerprint(new Blob([end]))).not.toBe(reference);
  });

  it("hashes the whole file up to 2 MiB", async () => {
    const base = new Uint8Array(2 * MIB);
    const changed = base.slice();

    changed[MIB] = 1;

    expect(await getFingerprint(new Blob([changed]))).not.toBe(
      await getFingerprint(new Blob([base])),
    );
  });
});

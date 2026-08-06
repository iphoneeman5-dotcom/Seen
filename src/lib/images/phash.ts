import sharp from "sharp";

/**
 * Difference hash (dHash) — a real, working perceptual hash: shrink to a
 * 9x8 grayscale grid, compare each pixel to its right neighbor, and pack
 * the 64 comparison bits into a 16-character hex string. Two images that
 * look alike (even resized, recompressed, or lightly cropped/watermarked
 * — the common case for the same product re-shared across sites) produce
 * hashes with a small Hamming distance; unrelated images differ by ~32 of
 * 64 bits on average. This is the standard technique behind "find similar
 * images" features — not a placeholder.
 */
export async function computePerceptualHash(buffer: Buffer): Promise<string> {
  const { data } = await sharp(buffer)
    .rotate()
    .greyscale()
    .resize(9, 8, { fit: "fill" })
    .raw()
    .toBuffer({ resolveWithObject: true });

  let bits = "";
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const left = data[row * 9 + col];
      const right = data[row * 9 + col + 1];
      bits += left > right ? "1" : "0";
    }
  }

  // Pack the 64-bit binary string into 16 hex chars.
  let hex = "";
  for (let i = 0; i < 64; i += 4) {
    hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  }
  return hex;
}

/** Hamming distance between two same-length hex hashes, in bits. */
export function hammingDistance(hashA: string, hashB: string): number {
  if (hashA.length !== hashB.length) return Infinity;
  let distance = 0;
  for (let i = 0; i < hashA.length; i++) {
    let xor = parseInt(hashA[i], 16) ^ parseInt(hashB[i], 16);
    while (xor) {
      distance += xor & 1;
      xor >>= 1;
    }
  }
  return distance;
}

/** Empirically reasonable threshold for "same image" with a 64-bit dHash —
 * anything at or below this many differing bits is treated as a visual
 * duplicate rather than a coincidentally similar photo. */
export const PHASH_DUPLICATE_THRESHOLD = 8;

import sharp from "sharp";

const MAX_DIMENSION = 1600;
const BLUR_SIZE = 16;

export interface ProcessedImage {
  buffer: Buffer;
  contentType: "image/webp";
  width: number;
  height: number;
  blurDataUrl: string;
}

/**
 * Optimizes an uploaded image for storage: re-encodes to WebP, caps the
 * longest edge at MAX_DIMENSION, strips EXIF, and generates a tiny
 * base64 LQIP blur placeholder for instant paint via next/image.
 */
export async function processUploadedImage(input: Buffer): Promise<ProcessedImage> {
  const image = sharp(input, { failOn: "none" }).rotate(); // auto-orient from EXIF, then strip it

  const metadata = await image.metadata();
  const width = metadata.width ?? MAX_DIMENSION;
  const height = metadata.height ?? MAX_DIMENSION;
  const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));

  const resized = image.resize({
    width: Math.round(width * scale),
    height: Math.round(height * scale),
    fit: "inside",
    withoutEnlargement: true,
  });

  const [main, blurBuffer] = await Promise.all([
    resized.clone().webp({ quality: 82 }).toBuffer({ resolveWithObject: true }),
    sharp(input).rotate().resize(BLUR_SIZE).webp({ quality: 40 }).toBuffer(),
  ]);

  return {
    buffer: main.data,
    contentType: "image/webp",
    width: main.info.width,
    height: main.info.height,
    blurDataUrl: `data:image/webp;base64,${blurBuffer.toString("base64")}`,
  };
}

/** Downloads a remote image (e.g. from a saved-link scrape) as a Buffer. */
export async function fetchImageBuffer(url: string): Promise<Buffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch image: ${res.status}`);
  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

const ICON_SVG = `
<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <rect width="512" height="512" rx="112" fill="#171717"/>
  <text x="256" y="345" font-family="Georgia, 'Times New Roman', serif" font-style="italic"
        font-size="300" fill="#ffffff" text-anchor="middle">S</text>
</svg>`;

const OG_SVG = `
<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#ffffff"/>
  <text x="600" y="330" font-family="Georgia, 'Times New Roman', serif" font-style="italic"
        font-size="140" fill="#171717" text-anchor="middle">Seen</text>
  <text x="600" y="400" font-family="-apple-system, Helvetica, sans-serif" letter-spacing="4"
        font-size="24" fill="#6b6b6b" text-anchor="middle">ONE CLOSET. EVERY DEVICE.</text>
</svg>`;

async function main() {
  const publicDir = path.join(ROOT, "public");
  const iconsDir = path.join(publicDir, "icons");
  const extIconsDir = path.join(ROOT, "extension", "icons");
  await mkdir(iconsDir, { recursive: true });
  await mkdir(extIconsDir, { recursive: true });

  await writeFile(path.join(iconsDir, "icon.svg"), ICON_SVG.trim());

  const appSizes = [192, 512];
  for (const size of appSizes) {
    await sharp(Buffer.from(ICON_SVG)).resize(size, size).png().toFile(path.join(iconsDir, `icon-${size}.png`));
  }
  await sharp(Buffer.from(ICON_SVG)).resize(180, 180).png().toFile(path.join(iconsDir, "apple-touch-icon.png"));
  await sharp(Buffer.from(ICON_SVG)).resize(32, 32).png().toFile(path.join(publicDir, "favicon-32.png"));
  await sharp(Buffer.from(ICON_SVG)).resize(512, 512).png().toFile(path.join(publicDir, "favicon.png"));

  for (const size of [16, 48, 128]) {
    await sharp(Buffer.from(ICON_SVG)).resize(size, size).png().toFile(path.join(extIconsDir, `icon${size}.png`));
  }

  await sharp(Buffer.from(OG_SVG)).resize(1200, 630).png().toFile(path.join(publicDir, "og.png"));

  console.log("Icons generated.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

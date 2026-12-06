/**
 * Writes optimized WebP derivatives for every JPG in public/card-images/:
 *  - public/card-images/thumbs/{slug}.webp  (320px wide, grid & list thumbnails)
 *  - public/card-images/detail/{slug}.webp  (960px wide, card detail stage)
 *
 * Run after adding or replacing scans: `npm run generate:thumbs`
 */
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const CARD_DIR = path.join(ROOT, "public", "card-images");
const THUMB_DIR = path.join(CARD_DIR, "thumbs");
const DETAIL_DIR = path.join(CARD_DIR, "detail");

const THUMB_WIDTH = 320;
const THUMB_QUALITY = 78;
const DETAIL_WIDTH = 960;
const DETAIL_QUALITY = 84;

async function main() {
  await fs.mkdir(THUMB_DIR, { recursive: true });
  await fs.mkdir(DETAIL_DIR, { recursive: true });

  const entries = await fs.readdir(CARD_DIR, { withFileTypes: true });
  const jpgs = entries.filter((e) => e.isFile() && e.name.toLowerCase().endsWith(".jpg"));

  if (!jpgs.length) {
    console.warn(`No .jpg files in ${path.relative(ROOT, CARD_DIR)}`);
    return;
  }

  let ok = 0;
  for (const e of jpgs) {
    const base = e.name.replace(/\.jpg$/i, "");
    const inPath = path.join(CARD_DIR, e.name);

    await sharp(inPath)
      .rotate()
      .resize({ width: THUMB_WIDTH, withoutEnlargement: true })
      .webp({ quality: THUMB_QUALITY, effort: 4 })
      .toFile(path.join(THUMB_DIR, `${base}.webp`));

    await sharp(inPath)
      .rotate()
      .resize({ width: DETAIL_WIDTH, withoutEnlargement: true })
      .webp({ quality: DETAIL_QUALITY, effort: 4 })
      .toFile(path.join(DETAIL_DIR, `${base}.webp`));

    ok += 1;
  }

  console.log(
    `Wrote ${ok} thumbnails (${path.relative(ROOT, THUMB_DIR)}) and ${ok} detail images (${path.relative(ROOT, DETAIL_DIR)})`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

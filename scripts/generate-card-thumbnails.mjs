/**
 * Writes the web derivatives for every scan in public/card-images/:
 *  - thumbs/{slug}.webp   (360px wide)
 *  - detail/{slug}.webp   (960px wide)
 *
 * Each scan is cropped to an even paper margin around its printed black frame, which removes
 * the scanner bed, then given real rounded corners (alpha). Every output shares one ratio, so
 * CSS can rely on `aspect-card`. The original JPGs are never modified.
 *
 * Run after adding or replacing scans: `npm run generate:thumbs`
 */
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const CARD_DIR = path.join(ROOT, "public", "card-images");

/** Shared output ratio: width / height. Keep in sync with `aspectRatio.card` in Tailwind. */
const RATIO = 0.585;
const SIZES = [
  { dir: "thumbs", width: 360, quality: 80 },
  { dir: "detail", width: 960, quality: 85 },
];
/** Paper left around the printed frame, and the corner radius, as fractions of width. */
const MARGIN = 0.026;
const RADIUS = 0.05;

/** Find the printed frame: the first mostly-dark line walking in from each edge. */
function findFrame(data, w, h) {
  const dark = (x, y) => data[y * w + x] < 110;
  const colRatio = (x) => {
    let n = 0;
    for (let y = Math.floor(h * 0.2); y < h * 0.8; y += 2) if (dark(x, y)) n++;
    return n / ((h * 0.6) / 2);
  };
  const rowRatio = (y) => {
    let n = 0;
    for (let x = Math.floor(w * 0.2); x < w * 0.8; x += 2) if (dark(x, y)) n++;
    return n / ((w * 0.6) / 2);
  };
  // Scans sit up to a degree off square, so a frame line only partly fills one pixel column.
  const scan = (from, to, step, ratio) => {
    for (let i = from; step > 0 ? i < to : i > to; i += step) if (ratio(i) > 0.22) return i;
    return null;
  };
  return {
    left: scan(4, w * 0.12, 1, colRatio),
    right: scan(w - 5, w * 0.88, -1, colRatio),
    top: scan(4, h * 0.08, 1, rowRatio),
    bottom: scan(h - 5, h * 0.92, -1, rowRatio),
  };
}

async function cropBox(file, slug) {
  const { data, info } = await sharp(file)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  if (slug === "back") {
    // The back has no printed frame, so centre on the blue pattern, measured by hand.
    const width = Math.round(w * 0.945);
    const height = Math.round(width / RATIO);
    return {
      left: Math.round(w * 0.507 - width / 2),
      top: Math.round(h * 0.504 - height / 2),
      width,
      height,
    };
  }
  const f = findFrame(data, w, h);
  const m = Math.round(w * MARGIN);
  if ([f.left, f.right, f.top, f.bottom].some((v) => v == null)) {
    console.warn(`${slug}: frame not found, using a fixed inset`, f);
    const inset = Math.round(w * 0.022);
    return { left: inset, top: inset, width: w - inset * 2, height: h - inset * 2 };
  }
  const left = Math.max(0, f.left - m);
  const top = Math.max(0, f.top - m);
  return {
    left,
    top,
    width: Math.min(w, f.right + m) - left,
    height: Math.min(h, f.bottom + m) - top,
  };
}

async function main() {
  const entries = await fs.readdir(CARD_DIR, { withFileTypes: true });
  const jpgs = entries.filter((e) => e.isFile() && e.name.toLowerCase().endsWith(".jpg"));
  if (!jpgs.length) {
    console.warn(`No .jpg files in ${path.relative(ROOT, CARD_DIR)}`);
    return;
  }
  for (const { dir } of SIZES) await fs.mkdir(path.join(CARD_DIR, dir), { recursive: true });

  const queue = [...jpgs];
  const processCard = async (e) => {
    const slug = e.name.replace(/\.jpg$/i, "");
    let file = path.join(CARD_DIR, e.name);
    // The back was scanned slightly crooked.
    if (slug === "back") {
      const { width: w, height: h } = await sharp(file).metadata();
      const turned = await sharp(file).rotate(0.7, { background: "#e9dcc3" }).png().toBuffer();
      const t = await sharp(turned).metadata();
      file = await sharp(turned)
        .extract({
          left: Math.floor((t.width - w) / 2),
          top: Math.floor((t.height - h) / 2),
          width: w,
          height: h,
        })
        .png()
        .toBuffer();
    }
    const box = await cropBox(file, slug);

    for (const { dir, width, quality } of SIZES) {
      const height = Math.round(width / RATIO);
      const r = Math.round(width * RADIUS);
      const mask = Buffer.from(
        `<svg width="${width}" height="${height}"><rect width="${width}" height="${height}" rx="${r}" fill="#fff"/></svg>`,
      );
      const flat = await sharp(file)
        .extract(box)
        .resize({ width, height, fit: "fill" })
        .png()
        .toBuffer();
      await sharp(flat)
        .ensureAlpha()
        .composite([{ input: mask, blend: "dest-in" }])
        .webp({ quality, effort: 5 })
        .toFile(path.join(CARD_DIR, dir, `${slug}.webp`));
    }
  };
  // Four at a time: quick, without saturating the machine (sharp is itself threaded).
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let e = queue.shift(); e; e = queue.shift()) await processCard(e);
    }),
  );

  console.log(`Wrote ${jpgs.length} cards`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

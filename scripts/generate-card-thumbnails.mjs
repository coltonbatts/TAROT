/**
 * Writes the web derivatives for every scan in public/card-images/:
 *  - thumbs/{slug}.webp   (360px wide)
 *  - detail/{slug}.webp   (960px wide)
 *  - src/data/card-palette.json   (page wash + accent sampled from each scan)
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
const PALETTE_FILE = path.join(ROOT, "src", "data", "card-palette.json");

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

/* --- color ------------------------------------------------------------------------- */

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

function rgbToOklch(r, g, b) {
  const [R, G, B] = [r, g, b].map((v) => toLinear(v / 255));
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const Bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    C: Math.hypot(A, Bb),
    h: (Math.atan2(Bb, A) * 180) / Math.PI,
  };
}

function oklchToHex(L, C, h) {
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return `#${rgb
    .map((v) => Math.round(Math.min(1, Math.max(0, toSrgb(v))) * 255))
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")}`;
}

/**
 * The page color behind a card, taken from the colors that fill it, the sky most of all.
 * Red fills robes and roofs rather than skies, and turns pink this light, so it only wins
 * when little else is there.
 */
async function paletteFor(input) {
  const { data, info } = await sharp(input)
    .removeAlpha()
    .extract({ left: 60, top: 70, width: 840, height: 1230 })
    .resize(84, 123, { kernel: "cubic" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const families = {
    red: { from: -40, to: 58, pull: 0.3, chroma: [0.045, 0.05], w: 0, x: 0, y: 0, C: 0 },
    yellow: { from: 58, to: 112, pull: 1, chroma: [0.06, 0.1], w: 0, x: 0, y: 0, C: 0 },
    // The deck's sky is a pale mint, so it needs the extra pull and a floor on its chroma.
    cool: { from: 112, to: 320, pull: 1.6, chroma: [0.05, 0.075], w: 0, x: 0, y: 0, C: 0 },
  };
  for (let i = 0; i < info.width * info.height; i++) {
    const c = rgbToOklch(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);
    // Skip black ink and bare paper.
    if (c.L < 0.45 || c.C < 0.02 || (c.L > 0.8 && c.C < 0.06 && c.h > 20 && c.h < 100)) continue;
    const hue = c.h < -40 ? c.h + 360 : c.h;
    const family = Object.values(families).find((f) => hue >= f.from && hue < f.to);
    if (!family) continue;
    const w = family.pull * (Math.floor(i / info.width) < info.height * 0.45 ? 2 : 1);
    family.w += w;
    family.x += w * Math.cos((hue * Math.PI) / 180);
    family.y += w * Math.sin((hue * Math.PI) / 180);
    family.C += w * c.C;
  }
  const best = Object.values(families).reduce((a, b) => (b.w > a.w ? b : a));
  const hue = (Math.atan2(best.y, best.x) * 180) / Math.PI;
  const chroma = best.C / best.w;
  const [min, max] = best.chroma;
  return {
    wash: oklchToHex(0.87, Math.min(max, Math.max(min, chroma)), hue),
    accent: oklchToHex(0.42, Math.min(0.11, Math.max(0.06, chroma)), hue),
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

  const palette = {};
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
      if (dir === "detail" && slug !== "back") palette[slug] = await paletteFor(flat);
    }
  };
  // Four at a time: quick, without saturating the machine (sharp is itself threaded).
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let e = queue.shift(); e; e = queue.shift()) await processCard(e);
    }),
  );

  const sorted = Object.fromEntries(Object.entries(palette).sort(([a], [b]) => (a < b ? -1 : 1)));
  await fs.writeFile(PALETTE_FILE, `${JSON.stringify(sorted, null, 2)}\n`);
  console.log(`Wrote ${jpgs.length} cards and ${path.relative(ROOT, PALETTE_FILE)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

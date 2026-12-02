// Makes the app's icons (icons/*.png) with no tools or packages: draws them and writes plain PNG files.
// Run `node scripts/make-icons.mjs` once, or again to change the look; the PNG files are kept in git.
// Three rising bars (steps) in the page's sand colour on the olive accent colour (css/styles.css).
import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ACCENT = [0x4f, 0x6b, 0x3a];
const SAND = [0xfb, 0xf6, 0xec];

function crc32(buffer) {
  let c;
  let crc = 0xffffffff;
  for (const byte of buffer) {
    c = (crc ^ byte) & 0xff;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function png(size, pixel) {
  const rows = [];
  for (let y = 0; y < size; y += 1) {
    const row = Buffer.alloc(1 + size * 3);
    for (let x = 0; x < size; x += 1) {
      const [r, g, b] = pixel(x, y);
      row[1 + x * 3] = r;
      row[2 + x * 3] = g;
      row[3 + x * 3] = b;
    }
    rows.push(row);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bits per channel
  header[9] = 2; // colour type 2: red, green, blue
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(Buffer.concat(rows))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// Is the point inside a rectangle with rounded corners? (x, y, w, h, r in the 0..1 square.)
function inRound(px, py, x, y, w, h, r) {
  if (px < x || px > x + w || py < y || py > y + h) return false;
  const cx = Math.min(Math.max(px, x + r), x + w - r);
  const cy = Math.min(Math.max(py, y + r), y + h - r);
  return (px - cx) ** 2 + (py - cy) ** 2 <= r * r;
}

// inset: how far the drawing is pulled in from the edge (a maskable icon keeps its art inside the middle 80%).
function make(size, { inset }) {
  const bars = [
    [0.27, 0.52, 0.14, 0.2],
    [0.43, 0.4, 0.14, 0.32],
    [0.59, 0.28, 0.14, 0.44],
  ];
  const scale = 1 - 2 * inset;
  const sample = (u, v) => {
    // Pull the picture in toward the middle by `inset`.
    const x = (u - inset) / scale;
    const y = (v - inset) / scale;
    return bars.some(([bx, by, bw, bh]) => inRound(x, y, bx, by, bw, bh, 0.04));
  };
  return png(size, (px, py) => {
    // 3 x 3 samples per pixel, so the edges are smooth.
    let on = 0;
    for (let i = 0; i < 3; i += 1) {
      for (let j = 0; j < 3; j += 1) {
        if (sample((px + (i + 0.5) / 3) / size, (py + (j + 0.5) / 3) / size)) on += 1;
      }
    }
    const t = on / 9;
    return ACCENT.map((a, k) => Math.round(a + (SAND[k] - a) * t));
  });
}

mkdirSync(path.join(ROOT, "icons"), { recursive: true });
const files = {
  "icon-192.png": make(192, { inset: 0 }),
  "icon-512.png": make(512, { inset: 0 }),
  "icon-maskable-512.png": make(512, { inset: 0.1 }),
  "apple-touch-icon.png": make(180, { inset: 0 }),
};
for (const [name, data] of Object.entries(files)) {
  writeFileSync(path.join(ROOT, "icons", name), data);
  console.log(`icons/${name} (${data.length} bytes)`);
}

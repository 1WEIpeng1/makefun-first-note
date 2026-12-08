// make.fun entry: FIRST NOTE — Badge Presentation Sprint
// Writes one image to /output/entry.png (or $MAKEFUN_OUTPUT_DIR/entry.png).
// The image is a Detail Passport presentation card for the FIRST NOTE badge:
// the stamp, the entrant's name, Prelude Pass number and 8-note melody,
// all drawn in pure Node (no network, no dependencies, no randomness),
// so two runs produce byte-identical PNGs.
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- canvas
const px = new Uint8Array(W * H * 4); // RGBA, opaque

type RGB = [number, number, number];

function put(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
  px[i + 3] = 255;
}

function blend(x: number, y: number, c: RGB, a: number): void {
  if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
  const i = (y * W + x) * 4;
  px[i] = Math.round(px[i] * (1 - a) + c[0] * a);
  px[i + 1] = Math.round(px[i + 1] * (1 - a) + c[1] * a);
  px[i + 2] = Math.round(px[i + 2] * (1 - a) + c[2] * a);
  px[i + 3] = 255;
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) put(xx, yy, c);
  }
}

function hline(x0: number, x1: number, y: number, c: RGB, t = 1): void {
  for (let t2 = 0; t2 < t; t2++) {
    for (let x = x0; x <= x1; x++) put(x, y + t2, c);
  }
}

function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let dy = -r; dy <= r; dy++) {
    const dx = Math.floor(Math.sqrt(r * r - dy * dy));
    for (let x = cx - dx; x <= cx + dx; x++) put(x, cy + dy, c);
  }
}

function ring(cx: number, cy: number, rOut: number, rIn: number, c: RGB): void {
  for (let dy = -rOut; dy <= rOut; dy++) {
    for (let dx = -rOut; dx <= rOut; dx++) {
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d <= rOut && d >= rIn) put(cx + dx, cy + dy, c);
    }
  }
}

function fillEllipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
  for (let dy = -ry; dy <= ry; dy++) {
    const dx = Math.floor((rx * Math.sqrt(ry * ry - dy * dy)) / ry);
    for (let x = cx - dx; x <= cx + dx; x++) put(x, cy + dy, c);
  }
}

function fillPolygon(pts: Array<[number, number]>, c: RGB): void {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [, y] of pts) {
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[(i + 1) % pts.length];
      if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
        xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) put(x, y, c);
    }
  }
}

// Four-point star centred at (cx, cy) with radius r.
function drawStar(cx: number, cy: number, r: number, c: RGB): void {
  const w = Math.round(r * 0.28);
  fillPolygon(
    [
      [cx, cy - r],
      [cx + w, cy - w],
      [cx + r, cy],
      [cx + w, cy + w],
      [cx, cy + r],
      [cx - w, cy + w],
      [cx - r, cy],
      [cx - w, cy - w],
    ],
    c,
  );
}

// ---------------------------------------------------------------- 5x7 font
// Each glyph is 7 rows of 5 cells ("#" = on).
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  "@": ["01110", "10001", "10111", "10101", "10110", "10000", "01110"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "*": ["00000", "10101", "01110", "10101", "00000", "00000", "00000"],
};

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function drawText(s: string, cx: number, y: number, scale: number, c: RGB): void {
  const w = textWidth(s, scale);
  let x = Math.round(cx - w / 2);
  for (const ch of s.toUpperCase()) {
    const g = FONT[ch] ?? FONT[" "];
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === "1") {
          fillRect(x + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
    x += 6 * scale;
  }
}

// ---------------------------------------------------------------- PNG encode
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0; // filter: none
    Buffer.from(px.buffer, y * W * 4, W * 4).copy(raw, y * (1 + W * 4) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- palette
const NAVY_TOP: RGB = [14, 23, 52];
const NAVY_BOT: RGB = [27, 38, 80];
const GLOW: RGB = [46, 63, 133];
const DISC: RGB = [37, 52, 110];
const DISC_HI: RGB = [52, 70, 138];
const GOLD: RGB = [216, 180, 90];
const GOLD_HI: RGB = [240, 208, 137];
const GOLD_DIM: RGB = [154, 123, 46];
const WHITE: RGB = [245, 241, 230];
const MUTED: RGB = [185, 192, 216];
const STAFF: RGB = [138, 147, 184];

// ---------------------------------------------------------------- paint
// Background: vertical gradient + soft radial glow behind the stamp.
for (let y = 0; y < H; y++) {
  const t = y / (H - 1);
  const base: RGB = [
    Math.round(NAVY_TOP[0] + (NAVY_BOT[0] - NAVY_TOP[0]) * t),
    Math.round(NAVY_TOP[1] + (NAVY_BOT[1] - NAVY_TOP[1]) * t),
    Math.round(NAVY_TOP[2] + (NAVY_BOT[2] - NAVY_TOP[2]) * t),
  ];
  for (let x = 0; x < W; x++) fillRect(x, y, 1, 1, base);
}
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const dx = x - 512;
    const dy = y - 392;
    const d = Math.sqrt(dx * dx + dy * dy);
    const g = Math.max(0, 1 - d / 430);
    if (g > 0) blend(x, y, GLOW, g * g * 0.45);
  }
}

// Frame: double gold border.
for (let t = 0; t < 4; t++) {
  hline(28, 1024 - 29, 28 + t, GOLD);
  hline(28, 1024 - 29, 1024 - 29 - t, GOLD);
  for (let y = 28; y < 1024 - 28; y++) {
    put(28 + t, y, GOLD);
    put(1024 - 29 - t, y, GOLD);
  }
}
hline(40, 1024 - 41, 40, GOLD_DIM);
hline(40, 1024 - 41, 1024 - 41, GOLD_DIM);
for (let y = 40; y < 1024 - 40; y++) {
  put(40, y, GOLD_DIM);
  put(1024 - 41, y, GOLD_DIM);
}
// Small gold diamonds on the inner frame's corners.
for (const [dx, dy] of [
  [40, 40],
  [1024 - 41, 40],
  [40, 1024 - 41],
  [1024 - 41, 1024 - 41],
] as Array<[number, number]>) {
  drawStar(dx, dy, 7, GOLD);
}

// Header.
drawText("SOUNDCHECK", 512, 72, 3, GOLD);
drawText("DETAIL PASSPORT", 512, 112, 5, WHITE);
hline(232, 792, 158, GOLD_DIM, 2);

// The FIRST NOTE stamp: concentric gold rings, deep disc, note, title.
const CX = 512;
const CY = 392;
fillCircle(CX, CY, 208, DISC_HI);
fillCircle(CX, CY, 200, DISC);
ring(CX, CY, 208, 198, GOLD_HI);
ring(CX, CY, 188, 185, GOLD);
ring(CX, CY, 168, 166, GOLD_DIM);
// Eighth-note glyph: tilted head, stem, flag.
fillEllipse(498, 322, 26, 18, GOLD_HI);
fillRect(520, 232, 7, 96, GOLD_HI);
fillPolygon(
  [
    [527, 232],
    [574, 260],
    [574, 276],
    [527, 254],
  ],
  GOLD_HI,
);
// Stamp title and subtitle, flanked by small stars.
drawText("FIRST NOTE", 512, 398, 6, WHITE);
drawText("SYMPHONY PRELUDE", 512, 468, 2, GOLD);
drawStar(362, 475, 9, GOLD);
drawStar(662, 475, 9, GOLD);

// Detail rows: label above value, all centred.
drawText("NAME", 512, 648, 2, GOLD);
drawText("@SILVER-METEOR-55-5479", 512, 672, 3, WHITE);
drawText("PRELUDE PASS", 512, 716, 2, GOLD);
drawText("NO. 0042", 512, 740, 4, WHITE);
drawText("MELODY", 512, 784, 2, GOLD);
drawText("C4 E4 G4 A4 G4 E4 D4 C4", 512, 808, 3, WHITE);

// Five-line staff with the 8-note melody; note names below.
const STAFF_TOP = 856;
const STAFF_X0 = 262;
const STAFF_X1 = 762;
for (let i = 0; i < 5; i++) hline(STAFF_X0, STAFF_X1, STAFF_TOP + i * 11, STAFF, 2);
const STEPS = [0, 2, 4, 5, 4, 2, 1, 0]; // C E G A G E D C, diatonic steps
const NAMES = ["C", "E", "G", "A", "G", "E", "D", "C"];
for (let i = 0; i < 8; i++) {
  const nx = 292 + i * 66;
  const ny = Math.round(STAFF_TOP + 22 - STEPS[i] * 5.5);
  fillEllipse(nx, ny, 11, 8, WHITE);
  fillRect(nx + 9, ny - 34, 3, 34, WHITE);
  drawText(NAMES[i], nx, 912, 2, MUTED);
}

// Footer.
drawText("EARNED ON SOUNDCHECK", 512, 952, 2, GOLD);

// ---------------------------------------------------------------- write out
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "entry.png");
const png = encodePNG();
writeFileSync(outPath, png);

// Read back and require a whole, in-gate PNG before exiting.
const back = readFileSync(outPath);
if (back.length !== png.length || !back.equals(png)) {
  throw new Error("entry.png round-trip mismatch");
}
if (back.length > 1048576) {
  throw new Error(`entry.png is ${back.length} bytes, over the 1 MiB gate`);
}
console.log(`wrote ${back.length} bytes to ${outPath}`);

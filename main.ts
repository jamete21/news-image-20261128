// THE WORLD TODAY — one-page front page for Saturday 28 November 2026.
// Draws the whole newspaper in code (no image files, no network) with a
// small 5x7 pixel font I defined below, then encodes a plain PNG by hand
// using only Node's standard library (zlib + fs). Fully deterministic:
// same input, same bytes, every run.

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { join } from "node:path";

const W = 1024;
const H = 1024;

// ---- palette ---------------------------------------------------------------
const PAPER: RGB = [247, 242, 231];
const INK: RGB = [20, 20, 20];
const RED: RGB = [176, 30, 30];
const BLUE: RGB = [29, 78, 137];
const NAVY: RGB = [16, 28, 52];
const GOLD: RGB = [198, 142, 32];
const GREY: RGB = [110, 108, 100];
const LIGHT: RGB = [232, 226, 210];
const WHITE: RGB = [250, 248, 242];

type RGB = [number, number, number];

// ---- canvas ----------------------------------------------------------------
const px = new Uint8Array(W * H * 3);
function paint(c: RGB): void {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0];
    px[i * 3 + 1] = c[1];
    px[i * 3 + 2] = c[2];
  }
}
function dot(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++) dot(xx, yy, c);
}
function rule(x: number, y: number, w: number, h: number, c: RGB): void {
  rect(x, y, w, h, c);
}
function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let yy = cy - r; yy <= cy + r; yy++)
    for (let xx = cx - r; xx <= cx + r; xx++) {
      const dx = xx - cx;
      const dy = yy - cy;
      if (dx * dx + dy * dy <= r * r) dot(xx, yy, c);
    }
}
// A filled triangle (roof lines etc.) by scanline interpolation.
function tri(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, c: RGB): void {
  const minY = Math.min(ay, by, cy);
  const maxY = Math.max(ay, by, cy);
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    for (const [x1, y1, x2, y2] of [[ax, ay, bx, by], [bx, by, cx, cy], [cx, cy, ax, ay]] as const) {
      if ((y1 <= y && y < y2) || (y2 <= y && y < y1)) {
        xs.push(Math.round(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1)));
      }
    }
    if (xs.length >= 2) {
      const lo = Math.min(...xs);
      const hi = Math.max(...xs);
      for (let x = lo; x <= hi; x++) dot(x, y, c);
    }
  }
}

// ---- 5x7 pixel font (my own patterns) --------------------------------------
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
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "*": ["00000", "10101", "01110", "11111", "01110", "10101", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
};

const CHAR_W = 6; // 5 px glyph + 1 px gap
const CHAR_H = 7;

function glyph(ch: string, x: number, y: number, s: number, c: RGB): void {
  const rows = FONT[ch] ?? FONT[" "]!;
  for (let r = 0; r < 7; r++)
    for (let col = 0; col < 5; col++)
      if (rows[r]![col] === "1") rect(x + col * s, y + r * s, s, s, c);
}
function textWidth(t: string, s: number): number {
  return t.length * CHAR_W * s - s;
}
function drawText(x: number, y: number, t: string, s: number, c: RGB): void {
  const up = t.toUpperCase();
  for (let i = 0; i < up.length; i++) glyph(up[i]!, x + i * CHAR_W * s, y, s, c);
}
function drawCentred(cx: number, y: number, t: string, s: number, c: RGB): void {
  drawText(cx - Math.floor(textWidth(t, s) / 2), y, t, s, c);
}
// Word-wrap into lines that fit maxW, then draw them. Returns the y after the last line.
function drawPara(x: number, y: number, maxW: number, t: string, s: number, c: RGB, leading: number): number {
  const words = t.toUpperCase().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur ? cur + " " + w : w;
    if (textWidth(trial, s) <= maxW || !cur) cur = trial;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  for (const line of lines) {
    drawText(x, y, line, s, c);
    y += leading;
  }
  return y;
}

// ---- PNG encoding (hand-rolled, deterministic) ------------------------------
const CRC_TABLE: number[] = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table.push(c >>> 0);
  }
  return table;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePng(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- the front page ----------------------------------------------------------
paint(PAPER);

// Masthead
drawCentred(512, 26, "THE WORLD TODAY", 9, INK);
rule(36, 112, 952, 3, INK);
drawCentred(512, 126, "SATURDAY, 28 NOVEMBER 2026", 4, RED);
drawCentred(512, 158, "ONE DAY  -  ONE PAGE  -  THE WORLD IN BRIEF", 2, GREY);
rule(36, 186, 952, 2, INK);

// Lead story: headline + picture + text
drawText(36, 206, "MISSILES OVER RIYADH", 4, INK);
drawText(36, 252, "SAUDI DEFENCES INTERCEPT HOUTHI", 3, RED);
drawText(36, 276, "ATTACK ON CAPITAL AND OIL SITES", 3, RED);
rule(36, 306, 560, 2, INK);

// Lead picture: night sky over Riyadh, interceptor bursts, skyline.
const picX = 36;
const picY = 318;
const picW = 560;
const picH = 150;
rect(picX, picY, picW, picH, NAVY);
disc(500, 350, 14, GOLD); // moon
for (let i = 0; i < 40; i++) dot(picX + ((i * 137) % picW), picY + ((i * 53) % 60), WHITE);
const towers = [0, 52, 110, 168, 232, 296, 360, 424, 486];
for (let i = 0; i < towers.length; i++) {
  const bx = picX + towers[i]!;
  const bh = 60 + ((i * 37) % 70);
  rect(bx, picY + picH - bh, 44, bh, INK);
  for (let wy = picY + picH - bh + 8; wy < picY + picH - 8; wy += 14)
    for (let wx = bx + 6; wx < bx + 38; wx += 12) dot(wx, wy, GOLD);
}
// interceptor bursts
disc(180, 360, 16, [255, 120, 40]);
disc(180, 360, 9, [255, 220, 120]);
disc(430, 345, 13, [255, 120, 40]);
disc(430, 345, 7, [255, 220, 120]);
rect(150, 388, 260, 4, [255, 180, 80]);
rect(380, 372, 160, 4, [255, 180, 80]);
drawText(picX + 10, picY + picH - 26, "RIYADH SKYLINE AT NIGHT", 2, WHITE);

// Lead body text
let y = 480;
y = drawPara(36, y, 560, "Saudi air defences intercepted several missiles fired at the kingdom on Saturday, including a cruise missile aimed at Riyadh overnight.", 2, INK, 22);
y = drawPara(36, y + 8, 560, "The Houthis claimed attacks on the airport and energy sites, including the Aramco refinery at Jazan.", 2, INK, 22);

// Lead side box: key facts
rect(624, 206, 364, 302, LIGHT);
rule(624, 206, 364, 6, RED);
drawText(644, 228, "THE DAY AT A GLANCE", 2, RED);
rule(644, 254, 324, 2, INK);
let gy = 268;
gy = drawPara(644, gy, 324, "RIYADH: MISSILE AIMED AT THE CAPITAL SHOT DOWN.", 2, INK, 20);
gy = drawPara(644, gy + 10, 324, "JAZAN: HOUTHIS CLAIM A HIT ON THE ARAMCO REFINERY.", 2, INK, 20);
gy = drawPara(644, gy + 10, 324, "RESPONSE: COALITION STRIKES HOUTHI SITES.", 2, INK, 20);
gy = drawPara(644, gy + 10, 324, "SOURCE: REUTERS.", 2, GREY, 20);
rule(644, gy + 8, 324, 2, INK);
drawPara(644, gy + 20, 324, "GULF TENSIONS RISE AS HORMUZ STANDOFF GOES ON.", 2, INK, 20);

// Divider before the two columns
rule(36, 640, 952, 3, INK);

// Column 1: Myanmar school strike
rect(36, 660, 464, 190, WHITE);
rule(36, 660, 464, 6, BLUE);
drawText(56, 678, "SCHOOL HIT IN MYANMAR", 3, INK);
drawText(56, 706, "AT LEAST 30 KILLED", 2, RED);
tri(56, 800, 116, 742, 176, 800, BLUE);
rect(66, 800, 100, 34, BLUE);
rect(96, 808, 20, 26, PAPER);
drawPara(196, 742, 284, "A military airstrike hit a school in a rebel-held village in Magway. At least 30 were killed, including children.", 2, INK, 18);

// Column 2: Afghanistan school blast
rect(524, 660, 464, 190, WHITE);
rule(524, 660, 464, 6, RED);
drawText(544, 678, "BLAST AT AFGHAN SCHOOL", 3, INK);
drawText(544, 706, "10 KILLED, 110 HURT", 2, RED);
tri(544, 800, 604, 742, 664, 800, RED);
rect(554, 800, 100, 34, RED);
rect(584, 808, 20, 26, PAPER);
drawPara(684, 742, 284, "An explosion beside a school in Asadabad killed 10 people and injured about 110, most of them children.", 2, INK, 18);

// IN BRIEF strip
rule(36, 872, 952, 3, INK);
drawText(36, 888, "IN BRIEF", 3, RED);
drawText(200, 888, "ALBANIA: STUDENT PROTEST IN TIRANA TURNS VIOLENT.", 2, INK);
drawText(36, 920, "TAIWAN: RULING PARTY GAINS IN LOCAL VOTES; VOTERS BACK NUCLEAR POWER.", 2, INK);
drawText(36, 944, "USA: BIGGEST BANK FAILURE IN TWO YEARS; FIRST CITIZENS TAKES OVER.", 2, INK);
drawText(36, 968, "KAMCHATKA: 6.7 QUAKE OFF RUSSIA. KENYA: CULT LEADER GUILTY OVER 123 DEATHS.", 2, INK);

// Markets footer
rule(36, 992, 952, 2, INK);
drawText(36, 1002, "MARKETS: S&P +1.6%, NASDAQ +2.3%. BRENT $90.84. GOLD $3,668.", 2, GREY);

// ---- write out ----------------------------------------------------------------
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), encodePng());
console.log("wrote entry.png 1024x1024");

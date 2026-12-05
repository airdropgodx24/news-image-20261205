// Saturday 5 December 2026 - world news in one image.
// Newspaper front page drawn pixel by pixel, PNG encoded with node:zlib only.
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 3);

type RGB = [number, number, number];
const NAVY: RGB = [15, 32, 64];
const CREAM: RGB = [247, 241, 222];
const INK: RGB = [20, 20, 20];
const WHITE: RGB = [255, 255, 255];
const RED: RGB = [193, 39, 45];
const ORANGE: RGB = [230, 126, 34];
const TEAL: RGB = [14, 124, 123];
const BLUE: RGB = [29, 78, 216];
const PURPLE: RGB = [109, 40, 217];
const GREEN: RGB = [21, 128, 61];
const GOLD: RGB = [180, 83, 9];
const GREY: RGB = [90, 90, 90];
const SKY: RGB = [186, 220, 240];
const SEA: RGB = [30, 100, 160];

function setP(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) setP(xx, yy, c);
}
function border(x: number, y: number, w: number, h: number, c: RGB, t: number): void {
  rect(x, y, w, t, c); rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c); rect(x + w - t, y, t, h, c);
}
function circle(cx: number, cy: number, r: number, c: RGB): void {
  for (let yy = cy - r; yy <= cy + r; yy++)
    for (let xx = cx - r; xx <= cx + r; xx++)
      if ((xx - cx) * (xx - cx) + (yy - cy) * (yy - cy) <= r * r) setP(xx, yy, c);
}
function ring(cx: number, cy: number, r: number, c: RGB, t: number): void {
  for (let yy = cy - r; yy <= cy + r; yy++)
    for (let xx = cx - r; xx <= cx + r; xx++) {
      const d = Math.sqrt((xx - cx) * (xx - cx) + (yy - cy) * (yy - cy));
      if (d <= r && d >= r - t) setP(xx, yy, c);
    }
}
function line(x0: number, y0: number, x1: number, y1: number, c: RGB, t: number): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / steps);
    const y = Math.round(y0 + ((y1 - y0) * i) / steps);
    rect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
  }
}
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minX = Math.min(x0, x1, x2), maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2), maxY = Math.max(y0, y1, y2);
  const den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
  if (den === 0) return;
  for (let yy = minY; yy <= maxY; yy++)
    for (let xx = minX; xx <= maxX; xx++) {
      const a = ((y1 - y2) * (xx - x2) + (x2 - x1) * (yy - y2)) / den;
      const b = ((y2 - y0) * (xx - x2) + (x0 - x2) * (yy - y2)) / den;
      const g = 1 - a - b;
      if (a >= 0 && b >= 0 && g >= 0) setP(xx, yy, c);
    }
}

// 5x7 bitmap font, each glyph 7 rows of 5 bits.
const FONT: Record<string, string[]> = {
  A: ["01110","10001","10001","11111","10001","10001","10001"],
  B: ["11110","10001","10001","11110","10001","10001","11110"],
  C: ["01110","10001","10000","10000","10000","10001","01110"],
  D: ["11100","10010","10001","10001","10001","10010","11100"],
  E: ["11111","10000","10000","11110","10000","10000","11111"],
  F: ["11111","10000","10000","11110","10000","10000","10000"],
  G: ["01110","10001","10000","10111","10001","10001","01111"],
  H: ["10001","10001","10001","11111","10001","10001","10001"],
  I: ["01110","00100","00100","00100","00100","00100","01110"],
  J: ["00111","00010","00010","00010","00010","10010","01100"],
  K: ["10001","10010","10100","11000","10100","10010","10001"],
  L: ["10000","10000","10000","10000","10000","10000","11111"],
  M: ["10001","11011","10101","10101","10001","10001","10001"],
  N: ["10001","11001","10101","10011","10001","10001","10001"],
  O: ["01110","10001","10001","10001","10001","10001","01110"],
  P: ["11110","10001","10001","11110","10000","10000","10000"],
  Q: ["01110","10001","10001","10001","10101","10010","01101"],
  R: ["11110","10001","10001","11110","10100","10010","10001"],
  S: ["01111","10000","10000","01110","00001","00001","11110"],
  T: ["11111","00100","00100","00100","00100","00100","00100"],
  U: ["10001","10001","10001","10001","10001","10001","01110"],
  V: ["10001","10001","10001","10001","10001","01010","00100"],
  W: ["10001","10001","10001","10101","10101","10101","01010"],
  X: ["10001","01010","00100","00100","00100","01010","10001"],
  Y: ["10001","10001","01010","00100","00100","00100","00100"],
  Z: ["11111","00001","00010","00100","01000","10000","11111"],
  "0": ["01110","10001","10011","10101","11001","10001","01110"],
  "1": ["00100","01100","00100","00100","00100","00100","01110"],
  "2": ["01110","10001","00001","00110","01000","10000","11111"],
  "3": ["11110","00001","00001","01110","00001","00001","11110"],
  "4": ["00010","00110","01010","10010","11111","00010","00010"],
  "5": ["11111","10000","11110","00001","00001","10001","01110"],
  "6": ["00110","01000","10000","11110","10001","10001","01110"],
  "7": ["11111","00001","00010","00100","01000","01000","01000"],
  "8": ["01110","10001","10001","01110","10001","10001","01110"],
  "9": ["01110","10001","10001","01111","00001","00010","01100"],
  " ": ["00000","00000","00000","00000","00000","00000","00000"],
  $: ["00100","01111","10100","01110","00101","11110","00100"],
  "%": ["11001","11010","00010","00100","01000","01011","10011"],
  ",": ["00000","00000","00000","00000","01100","00100","01000"],
  ".": ["00000","00000","00000","00000","00000","01100","01100"],
  "-": ["00000","00000","00000","01110","00000","00000","00000"],
  "'": ["00100","00100","01000","00000","00000","00000","00000"],
  ":": ["00000","01100","01100","00000","01100","01100","00000"],
  "/": ["00001","00010","00010","00100","01000","01000","10000"],
  "|": ["00100","00100","00100","00100","00100","00100","00100"],
  "+": ["00000","00100","00100","01110","00100","00100","00000"],
  "!": ["00100","00100","00100","00100","00100","00000","00100"],
};

function textW(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function drawText(x: number, y: number, s: string, scale: number, c: RGB, bold: boolean): void {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const g = FONT[ch] ?? FONT[" "];
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (g[r][col] === "1") {
          rect(cx + col * scale, y + r * scale, scale, scale, c);
          if (bold) rect(cx + col * scale + Math.max(1, Math.floor(scale / 2)), y + r * scale, scale, scale, c);
        }
    cx += 6 * scale;
  }
}
function centerText(y: number, s: string, scale: number, c: RGB, bold: boolean): void {
  drawText(Math.floor((W - textW(s, scale)) / 2), y, s, scale, c, bold);
}

// ---- background ----
rect(0, 0, W, H, CREAM);

// ---- masthead ----
rect(0, 0, W, 148, NAVY);
rect(0, 148, W, 6, RED);
centerText(22, "SATURDAY 5 DECEMBER 2026", 6, CREAM, false);
centerText(82, "THE WORLD IN ONE IMAGE", 4, [255, 210, 90], false);
rect(180, 122, 664, 3, [255, 210, 90]);

// ---- lead story ----
const leadY = 166;
rect(14, leadY, 996, 196, WHITE);
border(14, leadY, 996, 196, INK, 4);
rect(14, leadY, 996, 34, RED);
drawText(28, leadY + 7, "MIDDLE EAST - LEAD STORY", 3, WHITE, true);
drawText(28, leadY + 50, "US F-16 GOES DOWN", 5, INK, true);
drawText(28, leadY + 92, "NEAR STRAIT OF HORMUZ", 5, INK, true);
drawText(28, leadY + 138, "PILOT RESCUED BY DRONE BOAT", 3, RED, true);
drawText(28, leadY + 166, "TRUMP: 'IN GREAT SHAPE' - CAUSE UNCLEAR", 2, INK, false);
// jet pictogram: sky box, jet silhouette, sea
rect(790, leadY + 48, 200, 132, SKY);
rect(790, leadY + 140, 200, 40, SEA);
border(790, leadY + 48, 200, 132, INK, 3);
tri(830, leadY + 105, 950, leadY + 88, 880, leadY + 118, NAVY);
tri(860, leadY + 100, 905, leadY + 72, 915, leadY + 104, NAVY);
tri(845, leadY + 112, 880, leadY + 132, 905, leadY + 114, NAVY);
circle(905, leadY + 98, 5, SKY);
line(815, leadY + 112, 845, leadY + 108, WHITE, 3);
line(812, leadY + 120, 848, leadY + 116, WHITE, 3);
rect(930, leadY + 150, 34, 8, ORANGE);
circle(947, leadY + 146, 6, INK);

// ---- grid panels ----
interface Panel { tag: string; tagC: RGB; h1: string; h2: string; s1: string; s2: string; icon: string; }
const panels: Panel[] = [
  { tag: "MARKETS", tagC: ORANGE, h1: "BITCOIN FALLS", h2: "BELOW $50,000", s1: "FIRST TIME SINCE AUG 2024", s2: "AI ENCRYPTION FEARS", icon: "btc" },
  { tag: "TECH", tagC: BLUE, h1: "NVIDIA CEO HUANG", h2: "GRILLED IN SENATE", s1: "BOARD PROBE, FILING DELAYED", s2: "AI CHIPS + EXPORT CONTROLS", icon: "chip" },
  { tag: "CHESS", tagC: PURPLE, h1: "WORLD CHESS:", h2: "GAME 9 DRAWN", s1: "GUKESH HOLDS SINDAROV", s2: "UZBEK LEADS BY 2", icon: "pawn" },
  { tag: "FORMULA 1", tagC: RED, h1: "F1 ABU DHABI:", h2: "QUALIFYING SATURDAY", s1: "SEASON FINALE AT YAS MARINA", s2: "ANTONELLI ALREADY CHAMPION", icon: "car" },
  { tag: "ASIA", tagC: GOLD, h1: "PAPUA RIOTS:", h2: "62 KILLED", s1: "11,000 EVACUATED", s2: "IN INDONESIA'S PAPUA", icon: "flame" },
  { tag: "RUSSIA", tagC: [80, 80, 80], h1: "BLAST AT RUSSIAN", h2: "NUCLEAR CENTRE", s1: "5 DEAD AT SAROV", s2: "NO RADIATION RISK: OFFICIALS", icon: "atom" },
  { tag: "INDIA", tagC: GREEN, h1: "INDIA RBI HIKES", h2: "RATE TO 6%", s1: "REPO RATE UP 50BP", s2: "TO FIGHT INFLATION", icon: "pct" },
  { tag: "DIPLOMACY", tagC: TEAL, h1: "KIM RETURNS FROM", h2: "CHINA STATE VISIT", s1: "FIRST NORTH KOREAN", s2: "STATE VISIT IN 44 YEARS", icon: "train" },
];

function drawIcon(kind: string, x: number, y: number): void {
  if (kind === "btc") {
    circle(x + 28, y + 28, 27, ORANGE);
    ring(x + 28, y + 28, 27, INK, 3);
    drawText(x + 17, y + 14, "B", 4, WHITE, true);
  } else if (kind === "chip") {
    rect(x + 10, y + 10, 38, 38, NAVY);
    rect(x + 20, y + 20, 18, 18, SKY);
    for (let i = 0; i < 4; i++) {
      rect(x + 14 + i * 9, y + 2, 4, 8, INK);
      rect(x + 14 + i * 9, y + 48, 4, 8, INK);
      rect(x + 2, y + 14 + i * 9, 8, 4, INK);
      rect(x + 48, y + 14 + i * 9, 8, 4, INK);
    }
  } else if (kind === "pawn") {
    circle(x + 28, y + 14, 11, PURPLE);
    tri(x + 16, y + 44, x + 40, y + 44, x + 34, y + 22, PURPLE);
    tri(x + 16, y + 44, x + 40, y + 44, x + 22, y + 22, PURPLE);
    rect(x + 12, y + 44, 34, 7, INK);
  } else if (kind === "car") {
    rect(x + 4, y + 26, 50, 12, RED);
    tri(x + 18, y + 26, x + 34, y + 26, x + 28, y + 14, RED);
    rect(x + 46, y + 12, 8, 14, INK);
    circle(x + 14, y + 40, 8, INK); circle(x + 44, y + 40, 8, INK);
    circle(x + 14, y + 40, 3, WHITE); circle(x + 44, y + 40, 3, WHITE);
  } else if (kind === "flame") {
    tri(x + 28, y + 2, x + 12, y + 34, x + 28, y + 40, ORANGE);
    tri(x + 28, y + 2, x + 44, y + 34, x + 28, y + 40, ORANGE);
    tri(x + 28, y + 16, x + 19, y + 38, x + 28, y + 42, [255, 200, 60]);
    tri(x + 28, y + 16, x + 37, y + 38, x + 28, y + 42, [255, 200, 60]);
    rect(x + 10, y + 44, 38, 6, [120, 70, 20]);
  } else if (kind === "atom") {
    ring(x + 28, y + 28, 23, NAVY, 3);
    circle(x + 28, y + 28, 6, RED);
    circle(x + 28, y + 5, 4, NAVY);
    circle(x + 8, y + 40, 4, NAVY);
    circle(x + 48, y + 40, 4, NAVY);
  } else if (kind === "pct") {
    drawText(x + 6, y + 12, "6%", 5, GREEN, false);
    rect(x + 6, y + 50, 46, 4, GREEN);
  } else if (kind === "train") {
    rect(x + 6, y + 12, 44, 26, TEAL);
    rect(x + 12, y + 18, 10, 9, WHITE); rect(x + 27, y + 18, 10, 9, WHITE);
    circle(x + 16, y + 44, 7, INK); circle(x + 40, y + 44, 7, INK);
    rect(x + 2, y + 52, 54, 3, INK);
  }
}

const gridY = 374;
const colW = 492;
const rowH = 136;
for (let i = 0; i < panels.length; i++) {
  const col = i % 2;
  const row = Math.floor(i / 2);
  const x = 14 + col * (colW + 12);
  const y = gridY + row * (rowH + 8);
  const p = panels[i];
  rect(x, y, colW, rowH, WHITE);
  border(x, y, colW, rowH, INK, 3);
  rect(x, y, colW, 26, p.tagC);
  drawText(x + 12, y + 5, p.tag, 2, WHITE, true);
  drawText(x + 12, y + 36, p.h1, 3, INK, true);
  drawText(x + 12, y + 62, p.h2, 3, INK, true);
  drawText(x + 12, y + 92, p.s1, 2, INK, false);
  drawText(x + 12, y + 110, p.s2, 2, INK, false);
  drawIcon(p.icon, x + colW - 74, y + 40);
}

// ---- footer ticker ----
const footY = 948;
rect(0, footY, W, 76, NAVY);
drawText(20, footY + 8, "ALSO TODAY:", 2, [255, 210, 90], true);
drawText(20, footY + 27, "LEBANON GRENADE INJURES SOLDIERS AMID HEZBOLLAH PROTESTS", 2, CREAM, false);
drawText(20, footY + 46, "SPICEJET GROUNDS FLIGHTS 5-10 DEC  |  WORLD SOIL DAY", 2, CREAM, false);

// ---- PNG encode (deterministic) ----
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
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
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
console.log("wrote entry.png", png.length, "bytes");

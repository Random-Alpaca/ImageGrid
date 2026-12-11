import type { Photo } from "../../photoStore";
import type { PortfolioWork } from "../types";

/** px the hovered tile grows into the 12px gap; leaves 4px margin. */
export const EXPAND = 8;

/** Seeded once per page load: a fresh layout each visit, stable while you stay. */
const SEED = Date.now() >>> 0;

// Tile footprints [w, h, weight]. Big tiles stay a minority; rare 3x2 / 2x3
// "feature" tiles break the 1-2 cell rhythm.
const SHAPES: [number, number, number][] = [
  [1, 1, 38],
  [2, 1, 18],
  [1, 2, 18],
  [2, 2, 16],
  [3, 2, 5],
  [2, 3, 5],
];

// ── Deterministic PRNG (mulberry32) ─────────────────────────────────
function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Pool builder ────────────────────────────────────────────────────
// Lays the tiles out ourselves on a square block of cells: each tile goes at
// the first empty cell, choosing a random shape that fits there. Shapes are
// clipped to the block, so it is a perfect rectangle with no gaps. GridView
// repeats that block in every direction for the endless canvas, so there is
// no seam. The block is sized so every photo appears before any repeats.

/** A tile with its place in the block, in cells. */
export type GridItem = PortfolioWork & { col: number; row: number; w: number; h: number };
export type GridLayout = { tiles: GridItem[]; cols: number; rows: number };

export function buildImagePool(source: Photo[]): GridLayout {
  const n = source.length;
  // ~2.5 cells per photo (average tile is ~2.3 cells), at least 16x16.
  const cols = Math.max(16, Math.ceil(Math.sqrt(n * 2.5)));
  const rows = cols;
  if (n === 0) return { tiles: [], cols, rows };
  const rng = mulberry32(SEED);

  const filled = Array.from({ length: rows }, () => new Array<boolean>(cols).fill(false));
  const fits = (r: number, c: number, w: number, h: number) => {
    if (c + w > cols || r + h > rows) return false;
    for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) if (filled[y][x]) return false;
    return true;
  };

  // Every photo gets a target spot: hue left to right (it wraps, like the
  // grid), lightness top to bottom, mirrored so the vertical wrap is smooth
  // too. Greys have no real hue, so they get a random column. Photos without
  // colour data get a random spot, which is the old shuffled layout.
  const targets = source.map((p) => {
    const tone = p.colour ? hueAndLight(p.colour) : null;
    const x = tone && tone.chroma > 0.12 ? tone.hue : rng();
    const l = tone ? tone.light : rng();
    return [x * cols, (rng() < 0.5 ? l / 2 : 1 - l / 2) * rows];
  });
  const wrap = (d: number, size: number) => Math.min(Math.abs(d), size - Math.abs(d));

  // Each photo once per round, then another round if cells remain.
  const counts = new Array(n).fill(1);
  const placed: { c: number; r: number; p: number }[] = [];
  // Too alike: the same photo, or a near-identical shot, within a few cells.
  const tooAlike = (p: number, c: number, r: number) =>
    placed.some(
      (q) =>
        wrap(q.c - c, cols) < 5 &&
        wrap(q.r - r, rows) < 5 &&
        (q.p === p || hamming(source[q.p].hash, source[p].hash) <= 10),
    );

  // The unplaced photo closest to this cell, with a little randomness so each
  // visit still looks different.
  const pickPhoto = (cx: number, cy: number, c: number, r: number) => {
    if (!counts.some((k) => k > 0)) counts.fill(1);
    let best = -1;
    let bestScore = Infinity;
    for (const strict of [true, false]) {
      for (let p = 0; p < n; p++) {
        if (counts[p] === 0) continue;
        const score =
          wrap(targets[p][0] - cx, cols) ** 2 + wrap(targets[p][1] - cy, rows) ** 2 + rng() * 4;
        if (score < bestScore && !(strict && tooAlike(p, c, r))) { bestScore = score; best = p; }
      }
      if (best >= 0) break;
    }
    counts[best]--;
    placed.push({ c, r, p: best });
    return best;
  };

  const pool: GridItem[] = [];
  let lastBig = false;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (filled[r][c]) continue;
      // No two big tiles back-to-back: avoids stacked-block lattices.
      const options = SHAPES.filter(([w, h]) => fits(r, c, w, h) && !(lastBig && w * h >= 4));
      let roll = rng() * options.reduce((s, o) => s + o[2], 0);
      let [w, h] = options[0]; // 1x1 always fits
      for (const [ow, oh, weight] of options) {
        if (roll < weight) { w = ow; h = oh; break; }
        roll -= weight;
      }
      for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) filled[y][x] = true;
      lastBig = w * h >= 4;

      const photo = source[pickPhoto(c + w / 2, r + h / 2, c, r)];
      pool.push({
        ...photo,
        alt: photo.alt ?? photo.title,
        span: `col-span-${w} row-span-${h}`,
        id: `${photo.title}-${pool.length}`,
        col: c,
        row: r,
        w,
        h,
      });
    }
  }

  return { tiles: pool, cols, rows };
}

/** Hue and lightness (0-1) and how colourful (0-1) a #rrggbb colour is. */
function hueAndLight(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let hue = 0;
  if (d > 0) {
    hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    hue = ((hue / 6) % 1 + 1) % 1;
  }
  return { hue, light: (max + min) / 2, chroma: d };
}

/** How many of the 64 bits differ between two hashes (64 if either is missing). */
function hamming(a?: string, b?: string) {
  if (!a || !b || a.length !== 16 || b.length !== 16) return 64;
  let bits = 0;
  for (let i = 0; i < 16; i++) {
    let x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (x) { bits += x & 1; x >>= 1; }
  }
  return bits;
}

// Tailwind only ships classes it sees as literals; keep these in the bundle.
// col-span-1 col-span-2 col-span-3 row-span-1 row-span-2 row-span-3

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
// Lays the tiles out ourselves for the actual column count: each tile goes
// at the first empty cell, choosing a random shape that fits there. That is
// exactly where CSS `grid-flow-dense` puts it (every earlier cell is already
// taken), so the browser reproduces this layout.
//
// Shapes are clipped to `rows`, so the pool ends on a perfectly flat bottom
// with no filler tail. That flat bottom is what lets GridView repeat the pool
// back-to-back for the infinite drift without a seam.
export function buildImagePool(source: Photo[], cols: number): PortfolioWork[] {
  if (source.length === 0) return [];
  const rng = mulberry32(SEED);
  const n = source.length;
  const rows = Math.round(240 / cols); // ~240 cells per loop at any width

  const filled = Array.from({ length: rows }, () => new Array<boolean>(cols).fill(false));
  const fits = (r: number, c: number, w: number, h: number) => {
    if (c + w > cols || r + h > rows) return false;
    for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) if (filled[y][x]) return false;
    return true;
  };

  // Balanced remaining counts so every photo appears ~equally.
  const counts = new Array(n).fill(Math.floor(240 / n) + 1);
  // Keep the same photo out of the last few picks so repeats don't cluster.
  const window = Math.min(3, n - 1);
  const recent: number[] = [];

  const pickPhoto = () => {
    let candidates = counts.map((_, p) => p).filter((p) => counts[p] > 0 && !recent.includes(p));
    if (candidates.length === 0) candidates = counts.map((_, p) => p).filter((p) => counts[p] > 0);
    if (candidates.length === 0) candidates = [0];
    let r = rng() * candidates.reduce((s, p) => s + counts[p], 0);
    let pick = candidates[0];
    for (const p of candidates) {
      if (r < counts[p]) { pick = p; break; }
      r -= counts[p];
    }
    counts[pick]--;
    recent.push(pick);
    if (recent.length > window) recent.shift();
    return pick;
  };

  const pool: PortfolioWork[] = [];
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

      const photo = source[pickPhoto()];
      pool.push({
        ...photo,
        alt: photo.alt ?? photo.title,
        span: `col-span-${w} row-span-${h}`,
        id: `${photo.title}-${pool.length}`,
      });
    }
  }

  return pool;
}

// Tailwind only ships classes it sees as literals; keep these in the bundle.
// col-span-1 col-span-2 col-span-3 row-span-1 row-span-2 row-span-3

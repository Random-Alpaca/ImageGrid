import type { Photo } from "../../types";
import { thumbnailUrl } from "../thumbnails";
import type { GalleryPhoto } from "../types";
import { hashDistance, toneOf } from "./similarity";

/** A photo with its place and size in the block, in cells. */
export type GridItem = { photo: GalleryPhoto; col: number; row: number; w: number; h: number };
/** A square block of `size` x `size` cells, completely covered by tiles. */
export type GridLayout = { tiles: GridItem[]; size: number };

/** Set once per page load: a fresh layout each visit, stable while you stay. */
const SEED = Date.now() >>> 0;

// Tile shapes and how often each is picked. Big tiles stay a minority.
const SHAPES = [
  { w: 1, h: 1, weight: 38 },
  { w: 2, h: 1, weight: 18 },
  { w: 1, h: 2, weight: 18 },
  { w: 2, h: 2, weight: 16 },
  { w: 3, h: 2, weight: 5 },
  { w: 2, h: 3, weight: 5 },
];

/** Photos closer than this many cells must not look alike. */
const LOOKALIKE_RANGE = 5;
/** Two photos look alike if at most this many bits of their hashes differ. */
const LOOKALIKE_BITS = 10;

/**
 * Lays the photos out on a square block of cells, with no gaps. The grid
 * repeats the block in every direction, so distances here wrap around its
 * edges. Similar colours end up close together, near-identical shots apart, and
 * every photo appears before any repeats.
 */
export function buildGridLayout(photos: Photo[]): GridLayout {
  // About 2.5 cells per photo (the average tile is about 2.3), at least 16x16.
  const size = Math.max(16, Math.ceil(Math.sqrt(photos.length * 2.5)));
  if (photos.length === 0) return { tiles: [], size };

  const random = seededRandom(SEED);
  const nextShape = shapePicker(size, random);
  const nextPhoto = photoPicker(photos, size, random);

  const tiles: GridItem[] = [];
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const shape = nextShape(col, row);
      if (!shape) continue; // an earlier tile covers this cell
      const { w, h } = shape;
      const photo = nextPhoto(col, row, w, h);
      tiles.push({
        photo: {
          ...photo,
          id: `${photo.title}-${tiles.length}`,
          alt: photo.alt ?? photo.title,
          thumb: thumbnailUrl(photo.src, w === 1 ? "small" : "large"),
        },
        col, row, w, h,
      });
    }
  }
  return { tiles, size };
}

/** Picks a random shape that fits at a cell and marks its cells as taken. */
function shapePicker(size: number, random: () => number) {
  const taken = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  let lastWasBig = false;

  const fits = (col: number, row: number, w: number, h: number) => {
    if (col + w > size || row + h > size) return false;
    for (let y = row; y < row + h; y++) for (let x = col; x < col + w; x++) if (taken[y][x]) return false;
    return true;
  };

  return (col: number, row: number) => {
    if (taken[row][col]) return null;
    // Never two big tiles in a row, which would look like stacked blocks.
    const options = SHAPES.filter(({ w, h }) => fits(col, row, w, h) && !(lastWasBig && w * h >= 4));
    let roll = random() * options.reduce((sum, shape) => sum + shape.weight, 0);
    // The 1x1 shape always fits, so there is always a first option.
    const shape = options.find(({ weight }) => (roll -= weight) < 0) ?? options[0];

    for (let y = row; y < row + shape.h; y++) for (let x = col; x < col + shape.w; x++) taken[y][x] = true;
    lastWasBig = shape.w * shape.h >= 4;
    return shape;
  };
}

/** Picks the best photo for each tile, using every photo once before any repeats. */
function photoPicker(photos: Photo[], size: number, random: () => number) {
  /** The distance between two columns or rows, the short way round. */
  const distance = (a: number, b: number) => Math.min(Math.abs(a - b), size - Math.abs(a - b));

  // Where each photo would like to be: hue from left to right, lightness from
  // top to bottom and back so that it wraps smoothly. Greys have no real hue,
  // so they get a random column. Photos without colour data go anywhere.
  const targets = photos.map((photo) => {
    const tone = photo.colour ? toneOf(photo.colour) : null;
    const x = tone && tone.chroma > 0.12 ? tone.hue : random();
    const lightness = tone ? tone.lightness : random();
    const y = random() < 0.5 ? lightness / 2 : 1 - lightness / 2;
    return { x: x * size, y: y * size };
  });

  const unused = new Set(photos.keys());
  const placed: { index: number; col: number; row: number }[] = [];

  const hasLookalikeNearby = (index: number, col: number, row: number) =>
    placed.some(
      (other) =>
        distance(other.col, col) < LOOKALIKE_RANGE &&
        distance(other.row, row) < LOOKALIKE_RANGE &&
        (other.index === index ||
          hashDistance(photos[other.index].hash, photos[index].hash) <= LOOKALIKE_BITS),
    );

  return (col: number, row: number, w: number, h: number) => {
    if (unused.size === 0) photos.forEach((_, index) => unused.add(index));

    // The unused photo that most wants this spot, with a little randomness.
    const findBest = (allowLookalikes: boolean) => {
      let best = -1;
      let bestScore = Infinity;
      for (const index of unused) {
        const target = targets[index];
        const score =
          distance(target.x, col + w / 2) ** 2 + distance(target.y, row + h / 2) ** 2 + random() * 4;
        if (score < bestScore && (allowLookalikes || !hasLookalikeNearby(index, col, row))) {
          bestScore = score;
          best = index;
        }
      }
      return best;
    };
    let index = findBest(false);
    if (index < 0) index = findBest(true);

    unused.delete(index);
    placed.push({ index, col, row });
    return photos[index];
  };
}

/** Random numbers from 0 to 1 that are always the same for the same seed (mulberry32). */
function seededRandom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

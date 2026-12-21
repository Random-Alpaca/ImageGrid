import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useMotionValueEvent, type MotionValue } from "motion/react";
import type { GalleryPhoto } from "../types";
import type { GridLayout } from "./gridLayout";

/** The space between tiles, in px. */
const GAP = 12;

export interface VisibleTile {
  photo: GalleryPhoto;
  style: CSSProperties;
  /** False for tiles rendered just outside the screen, which Tab skips. */
  onScreen: boolean;
}

function useScreenSize() {
  const read = () => ({ width: window.innerWidth, height: window.innerHeight });
  const [size, setSize] = useState(read);
  useEffect(() => {
    const onResize = () => setSize(read());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return size;
}

/**
 * The layout is one block of tiles that repeats forever in every direction.
 * This picks the tiles on or near the screen once the canvas has moved by x and
 * y. It re-renders only when a new row or column comes into view.
 */
export function useVisibleTiles(layout: GridLayout, x: MotionValue<number>, y: MotionValue<number>) {
  const { width, height } = useScreenSize();
  const cell = (width < 768 ? 122 : 150) + GAP; // a one-cell tile and its gap

  // The column and row at the top left of the screen.
  const [corner, setCorner] = useState({ col: 0, row: 0 });
  const updateCorner = () => {
    const col = Math.floor(-x.get() / cell);
    const row = Math.floor(-y.get() / cell);
    setCorner((prev) => (prev.col === col && prev.row === row ? prev : { col, row }));
  };
  useMotionValueEvent(x, "change", updateCorner);
  useMotionValueEvent(y, "change", updateCorner);
  useEffect(updateCorner, [cell]);

  return useMemo(() => {
    const { tiles, size } = layout;
    const visible: VisibleTile[] = [];
    if (tiles.length === 0) return visible;

    // A few cells beyond each edge, so photos can load before they slide in.
    const firstCol = corner.col - 3;
    const firstRow = corner.row - 3;
    const lastCol = corner.col + Math.ceil(width / cell) + 2;
    const lastRow = corner.row + Math.ceil(height / cell) + 2;

    for (let blockY = Math.floor(firstRow / size); blockY <= Math.floor(lastRow / size); blockY++) {
      for (let blockX = Math.floor(firstCol / size); blockX <= Math.floor(lastCol / size); blockX++) {
        for (const tile of tiles) {
          const { photo, w, h } = tile;
          const col = blockX * size + tile.col;
          const row = blockY * size + tile.row;
          if (col + w <= firstCol || col > lastCol || row + h <= firstRow || row > lastRow) continue;
          visible.push({
            photo: { ...photo, id: `${photo.id}@${blockX},${blockY}` },
            style: { left: col * cell, top: row * cell, width: w * cell - GAP, height: h * cell - GAP },
            // At least one cell of the tile shows, clear of the header.
            onScreen:
              col + w > corner.col + 1 && col < corner.col + Math.floor(width / cell) &&
              row + h > corner.row + 1 && row < corner.row + Math.floor(height / cell),
          });
        }
      }
    }
    return visible;
  }, [layout, corner, width, height, cell]);
}

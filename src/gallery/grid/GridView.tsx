import { useCallback, useRef, useState, type PointerEvent } from "react";
import { motion } from "motion/react";
import { EASE } from "../animations";
import type { GalleryPhoto } from "../types";
import { GridTile } from "./GridTile";
import type { GridLayout } from "./gridLayout";
import { usePanning } from "./usePanning";
import { useVisibleTiles } from "./useVisibleTiles";

interface GridViewProps {
  layout: GridLayout;
  isPaused: boolean;
  onSelect: (photo: GalleryPhoto, from: DOMRect) => void;
}

/** An endless canvas of photos that visitors can move in any direction. */
export function GridView({ layout, isPaused, onSelect }: GridViewProps) {
  const [hovered, setHovered] = useState<string | null>(null);
  const clearHover = useCallback(() => setHovered(null), []);

  const { x, y, isMoving, viewportProps, dragProps } = usePanning({
    isPaused,
    holdDrift: hovered !== null,
    onPan: clearHover,
  });
  const tiles = useVisibleTiles(layout, x, y);

  // A photo counts as hovered only when the mouse itself moved onto it. Photos
  // that slide under a resting cursor, drags and touch taps don't count.
  const lastMouse = useRef({ x: NaN, y: NaN });
  const handlePointerMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || isMoving()) return;
    if (e.clientX === lastMouse.current.x && e.clientY === lastMouse.current.y) return;
    lastMouse.current = { x: e.clientX, y: e.clientY };
    // Crossing the gap between photos keeps the last one, so the drift and
    // the dimming don't flick on and off between tiles.
    const tile = (e.target as Element).closest<HTMLElement>("[data-tile]");
    if (tile) setHovered(tile.dataset.tile!);
  };

  return (
    <motion.section
      className="relative z-10 flex h-screen w-full flex-col"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25, ease: EASE }}
    >
      <div
        {...viewportProps}
        // clip, not hidden: a hidden box still scrolls when a tile gets focus.
        className="relative flex-1 touch-none overflow-clip select-none"
        onPointerMove={handlePointerMove}
        onPointerLeave={clearHover}
      >
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-28 bg-gradient-to-t from-background to-transparent" />
        <motion.div className="absolute left-0 top-0" {...dragProps}>
          <motion.div style={{ x, y }} className="group/canvas" data-hovering={hovered !== null}>
            {tiles.map(({ photo, style, onScreen }) => (
              <GridTile
                key={photo.id}
                photo={photo}
                style={style}
                onScreen={onScreen}
                isHovered={hovered === photo.id}
                onHover={setHovered}
                onUnhover={clearHover}
                onSelect={onSelect}
              />
            ))}
          </motion.div>
        </motion.div>
      </div>
    </motion.section>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  animate,
  motion,
  useAnimationFrame,
  useDragControls,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from "motion/react";
import { GridTile } from "./GridTile";
import type { GridLayout } from "../lib/imagePool";
import type { PortfolioWork } from "../types";

interface GridViewProps {
  imagePool: GridLayout;
  isPaused: boolean;
  onSelect: (work: PortfolioWork, from?: DOMRect) => void;
}

const GAP = 12;
/** Upward drift (px/s) while nobody is hovering, dragging or flinging. */
const DRIFT_SPEED = 40;
/** Each wheel/trackpad pixel adds this much coasting speed (px/s). Glide distance = WHEEL_GAIN / DECAY_RATE per pixel. */
const WHEEL_GAIN = 8;
/** How fast that coasting dies away (per second); higher = shorter glide. */
const DECAY_RATE = 10;
/** A short, quick drag fling. */
const DRAG_TRANSITION = { power: 0.4, timeConstant: 200 };
const KEY_EASE = { duration: 0.25, ease: [0.2, 0.8, 0.2, 1] as const };
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [1, 0],
  ArrowRight: [-1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};

function useViewport() {
  const read = () => ({ w: window.innerWidth, h: window.innerHeight });
  const [vp, setVp] = useState(read);
  useEffect(() => {
    const onResize = () => setVp(read());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return vp;
}

/**
 * An endless canvas: the photo block from buildImagePool repeats in every
 * direction. Pan with the wheel/trackpad, drag (mouse or touch, with momentum)
 * or the arrow keys. Only tiles near the viewport are rendered.
 */
export function GridView({ imagePool, isPaused, onSelect }: GridViewProps) {
  const { tiles, cols, rows } = imagePool;
  const vp = useViewport();
  const pitch = (vp.w < 768 ? 122 : 150) + GAP;

  // Canvas offset. Panning only moves these; React re-renders only when the
  // top-left visible cell changes.
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [origin, setOrigin] = useState({ c: 0, r: 0 });
  const syncOrigin = () => {
    const c = Math.floor(-x.get() / pitch);
    const r = Math.floor(-y.get() / pitch);
    setOrigin((o) => (o.c === c && o.r === r ? o : { c, r }));
  };
  useMotionValueEvent(x, "change", syncOrigin);
  useMotionValueEvent(y, "change", syncOrigin);
  useEffect(syncOrigin, [pitch]);

  const canvasRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const move = () => {
      if (canvasRef.current) canvasRef.current.style.transform = `translate3d(${x.get()}px,${y.get()}px,0)`;
    };
    move();
    const offX = x.on("change", move), offY = y.on("change", move);
    return () => (offX(), offY());
  }, [x, y]);

  const [hovered, setHovered] = useState<string | null>(null);
  const dragging = useRef(false);
  const dragged = useRef(false); // swallow the click that ends a drag
  const reduceMotion = useReducedMotion();
  const controls = useDragControls();
  const viewportRef = useRef<HTMLDivElement>(null);

  // Tiles overlapping the viewport (plus a margin), from every repeat of the block.
  const visible = useMemo(() => {
    if (tiles.length === 0) return [];
    const c0 = origin.c - 3, c1 = origin.c + Math.ceil(vp.w / pitch) + 2;
    const r0 = origin.r - 3, r1 = origin.r + Math.ceil(vp.h / pitch) + 2;
    const out = [];
    for (let by = Math.floor(r0 / rows); by <= Math.floor(r1 / rows); by++) {
      for (let bx = Math.floor(c0 / cols); bx <= Math.floor(c1 / cols); bx++) {
        for (const t of tiles) {
          const c = bx * cols + t.col, r = by * rows + t.row;
          if (c + t.w <= c0 || c > c1 || r + t.h <= r0 || r > r1) continue;
          // At least one cell of the tile shows, clear of the header.
          const onScreen =
            c + t.w > origin.c + 1 && c < origin.c + Math.floor(vp.w / pitch) &&
            r + t.h > origin.r + 1 && r < origin.r + Math.floor(vp.h / pitch);
          out.push({
            work: { ...t, id: `${t.id}@${bx},${by}`, onScreen },
            style: {
              position: "absolute" as const,
              left: c * pitch,
              top: r * pitch,
              width: t.w * pitch - GAP,
              height: t.h * pitch - GAP,
            },
          });
        }
      }
    }
    return out;
  }, [tiles, cols, rows, origin, vp, pitch]);

  // Slow upward drift plus any coasting speed from the wheel, which eases off.
  const velocity = useRef({ x: 0, y: 0 });
  useAnimationFrame((_, delta) => {
    const v = velocity.current;
    if (isPaused || dragging.current || x.isAnimating() || y.isAnimating()) {
      v.x = v.y = 0;
      return;
    }
    const dt = Math.min(delta, 100) / 1000;
    const decay = Math.exp(-DECAY_RATE * dt);
    v.x = Math.abs(v.x) > 0.5 ? v.x * decay : 0;
    v.y = Math.abs(v.y) > 0.5 ? v.y * decay : 0;
    const drift = hovered || reduceMotion ? 0 : DRIFT_SPEED;
    if (v.x) x.set(x.get() - v.x * dt);
    if (v.y || drift) y.set(y.get() - (v.y + drift) * dt);
  });

  // Wheel / trackpad nudges the canvas in both axes; it coasts and slows down.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const k = e.deltaMode === 1 ? 16 : 1; // Firefox line mode
      x.stop();
      y.stop();
      setHovered(null);
      velocity.current.x += e.deltaX * k * WHEEL_GAIN;
      velocity.current.y += e.deltaY * k * WHEEL_GAIN;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [x, y]);

  // Arrow keys glide by a quarter of the screen.
  useEffect(() => {
    if (isPaused) return;
    const onKey = (e: KeyboardEvent) => {
      const dir = ARROWS[e.key];
      if (!dir) return;
      e.preventDefault();
      setHovered(null);
      const step = Math.min(vp.w, vp.h) * 0.25;
      if (dir[0]) animate(x, x.get() + dir[0] * step, KEY_EASE);
      if (dir[1]) animate(y, y.get() + dir[1] * step, KEY_EASE);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isPaused, vp, x, y]);

  // Hover pauses the drift, but only when the visitor is really pointing at a
  // tile: the mouse itself moved. Tiles sliding under a resting cursor (drift,
  // wheel, fling, keys), drags and touch taps don't count.
  const lastPointer = useRef({ x: NaN, y: NaN });
  const handlePointerMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || dragging.current) return;
    if (x.isAnimating() || y.isAnimating()) return;
    if (Math.abs(velocity.current.x) + Math.abs(velocity.current.y) > 20) return; // still coasting
    const p = lastPointer.current;
    if (e.clientX === p.x && e.clientY === p.y) return;
    lastPointer.current = { x: e.clientX, y: e.clientY };
    // Crossing the gap between photos keeps the last one, so the drift and
    // the dimming don't flick on and off between tiles.
    const tile = (e.target as Element).closest<HTMLElement>("[data-tile]");
    if (tile) setHovered(tile.dataset.tile ?? null);
  };
  const handleHover = useCallback((id: string) => setHovered(id), []);
  const handleUnhover = useCallback(() => setHovered(null), []);

  return (
    <motion.section
      key="grid"
      className="relative z-10 flex h-screen w-full flex-col"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <div
        ref={viewportRef}
        // clip, not hidden: a hidden box still scrolls when a tile gets focus.
        className="relative flex-1 touch-none overflow-clip select-none"
        onPointerDown={(e) => {
          dragged.current = false;
          controls.start(e);
        }}
        onClickCapture={(e) => {
          if (dragged.current) e.stopPropagation();
        }}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHovered(null)}
      >
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-28 bg-gradient-to-t from-background to-transparent" />
        <motion.div
          className="absolute left-0 top-0"
          // Drag writes to x/y without moving this element. The tiles move in a
          // plain div below, so Motion's photo pop out (layoutId) measures them
          // where they really are, not where they'd be without the pan.
          _dragX={x}
          _dragY={y}
          drag
          dragControls={controls}
          dragListener={false}
          dragTransition={DRAG_TRANSITION}
          onDragStart={() => {
            dragging.current = dragged.current = true;
            setHovered(null);
          }}
          onDragEnd={() => {
            dragging.current = false;
          }}
        >
          <div ref={canvasRef} className="group/canvas" data-hovering={hovered !== null}>
            {visible.map(({ work, style }) => (
              <GridTile
                key={work.id}
                work={work}
                style={style}
                isHovered={hovered === work.id}
                  onHover={handleHover}
                onUnhover={handleUnhover}
                onSelect={onSelect}
              />
            ))}
          </div>
        </motion.div>
      </div>
    </motion.section>
  );
}

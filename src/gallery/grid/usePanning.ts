import { useEffect, useRef, type MouseEvent, type PointerEvent } from "react";
import {
  animate,
  useAnimationFrame,
  useDragControls,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { EASE } from "../animations";

/** Upward drift (px/s) while nobody is pointing, dragging or flinging. */
const DRIFT_SPEED = 40;
/** Each wheel/trackpad pixel adds this much coasting speed (px/s). Glide distance = WHEEL_GAIN / DECAY_RATE per pixel. */
const WHEEL_GAIN = 8;
/** How fast that coasting dies away (per second); higher = shorter glide. */
const DECAY_RATE = 10;
/** A short, quick drag fling. */
const DRAG_TRANSITION = { power: 0.4, timeConstant: 200 };
const ARROWS: Record<string, [x: number, y: number]> = {
  ArrowLeft: [1, 0],
  ArrowRight: [-1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};

interface PanningOptions {
  /** Ignore all movement, while a photo is open. */
  isPaused: boolean;
  /** Stop only the drift, while someone points at a photo. */
  holdDrift: boolean;
  /** Runs when the visitor moves the canvas. */
  onPan: () => void;
}

/**
 * Moves the canvas: it drifts slowly upward by itself, and follows the wheel or
 * trackpad, dragging (mouse or touch, with momentum) and the arrow keys.
 * `x` and `y` are how far it has moved.
 */
export function usePanning({ isPaused, holdDrift, onPan }: PanningOptions) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const viewportRef = useRef<HTMLDivElement>(null);
  const coasting = useRef({ x: 0, y: 0 }); // speed left over from the wheel
  const dragControls = useDragControls();
  const isDragging = useRef(false);
  const hasDragged = useRef(false); // since the pointer last went down
  const reduceMotion = useReducedMotion();

  const isGliding = () => isDragging.current || x.isAnimating() || y.isAnimating();

  // Drift and coasting.
  useAnimationFrame((_, delta) => {
    const v = coasting.current;
    if (isPaused || isGliding()) {
      v.x = v.y = 0;
      return;
    }
    const seconds = Math.min(delta, 100) / 1000;
    const decay = Math.exp(-DECAY_RATE * seconds);
    v.x = Math.abs(v.x) > 0.5 ? v.x * decay : 0;
    v.y = Math.abs(v.y) > 0.5 ? v.y * decay : 0;
    const drift = holdDrift || reduceMotion ? 0 : DRIFT_SPEED;
    if (v.x) x.set(x.get() - v.x * seconds);
    if (v.y || drift) y.set(y.get() - (v.y + drift) * seconds);
  });

  // Wheel and trackpad. React's own onWheel can't preventDefault.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const pixels = e.deltaMode === 1 ? 16 : 1; // Firefox counts lines
      x.stop();
      y.stop();
      onPan();
      coasting.current.x += e.deltaX * pixels * WHEEL_GAIN;
      coasting.current.y += e.deltaY * pixels * WHEEL_GAIN;
    };
    viewport.addEventListener("wheel", onWheel, { passive: false });
    return () => viewport.removeEventListener("wheel", onWheel);
  }, [x, y, onPan]);

  // Arrow keys glide by a quarter of the screen.
  useEffect(() => {
    if (isPaused) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const direction = ARROWS[e.key];
      if (!direction) return;
      e.preventDefault();
      onPan();
      const step = Math.min(window.innerWidth, window.innerHeight) * 0.25;
      const glide = { duration: 0.25, ease: EASE };
      if (direction[0]) animate(x, x.get() + direction[0] * step, glide);
      if (direction[1]) animate(y, y.get() + direction[1] * step, glide);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isPaused, x, y, onPan]);

  return {
    x,
    y,
    /** Whether the visitor is moving the canvas, or it's still coasting. Drift doesn't count. */
    isMoving: () => isGliding() || Math.abs(coasting.current.x) + Math.abs(coasting.current.y) > 20,
    /** For the fixed element that the canvas moves behind. */
    viewportProps: {
      ref: viewportRef,
      onPointerDown: (e: PointerEvent) => {
        hasDragged.current = false;
        dragControls.start(e);
      },
      // The click that ends a drag shouldn't open a photo.
      onClickCapture: (e: MouseEvent) => {
        if (hasDragged.current) e.stopPropagation();
      },
    },
    /**
     * For a motion.div around the canvas. A drag changes x and y but doesn't
     * move this element itself: Motion re-measures a draggable element on every
     * render, which is cheap only while it stays put.
     */
    dragProps: {
      drag: true,
      _dragX: x,
      _dragY: y,
      dragControls,
      dragListener: false,
      dragTransition: DRAG_TRANSITION,
      onDragStart: () => {
        isDragging.current = hasDragged.current = true;
        onPan();
      },
      onDragEnd: () => {
        isDragging.current = false;
      },
    },
  };
}

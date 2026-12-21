import { CircleX, X } from "lucide-react";
import { AnimatePresence, motion, useAnimate } from "motion/react";
import { useRef, useState, useCallback, useEffect } from "react";
import { modalTransition, chromeTransition } from "../lib/animations";
import { ExifDetails } from "./ExifDetails";
import { sizedSrc } from "./GridTile";
import type { PortfolioWork, ExifInfo } from "../types";

interface PhotoModalProps {
  selected: PortfolioWork | null;
  isClosing: boolean;
  /** Where the photo sat on screen when it was clicked. */
  origin: DOMRect | null;
  exif: ExifInfo | null;
  onClose: () => void;
}

/**
 * How many pixels of overscroll at the bottom before we fully fade in
 * the close icon and dismiss the modal.
 */
const OVERSCROLL_THRESHOLD = 180;

/** How long the photo takes to fly back into its tile on close. */
export const FLY_BACK_MS = 650;

/**
 * Transform and clip that make the opened photo sit exactly over the tile it
 * came from: scaled evenly to cover the tile, cropped to the tile's shape.
 */
function overTile(box: DOMRect, tile: DOMRect) {
  const s = Math.max(tile.width / box.width, tile.height / box.height);
  const cropX = (box.width - tile.width / s) / 2;
  const cropY = (box.height - tile.height / s) / 2;
  return {
    x: tile.left + tile.width / 2 - (box.left + box.width / 2),
    y: tile.top + tile.height / 2 - (box.top + box.height / 2),
    scale: s,
    clipPath: `inset(${cropY}px ${cropX}px ${cropY}px ${cropX}px)`,
  };
}
const OPEN = { x: 0, y: 0, scale: 1, clipPath: "inset(0px 0px 0px 0px)" };

/**
 * Full-screen photo modal with shared-element fly-in, blurred backdrop,
 * and an aside panel showing title, caption, and EXIF data.
 *
 * The panel is independently scrollable when its content exceeds the
 * viewport height. When the user scrolls past the bottom of the panel,
 * a CircleX icon fades in; once it reaches full opacity the modal closes.
 */
export function PhotoModal({ selected, isClosing, origin, exif, onClose }: PhotoModalProps) {
  // Hand-made shared-element animation: the photo grows out of the tile that
  // was clicked and shrinks back into it on close.
  const [figure, animate] = useAnimate<HTMLElement>();
  const openBox = useRef<DOMRect | null>(null);
  const flyIn = () => {
    const el = figure.current;
    if (!el) return;
    openBox.current = el.getBoundingClientRect();
    if (!origin?.width || !openBox.current.width) return void animate(el, { opacity: 1 }, { duration: 0.3 });
    const from = overTile(openBox.current, origin);
    animate(
      el,
      { opacity: [1, 1], x: [from.x, 0], y: [from.y, 0], scale: [from.scale, 1], clipPath: [from.clipPath, OPEN.clipPath] },
      modalTransition,
    ).then(() => (el.style.clipPath = "none")); // let the shadow show again
  };
  useEffect(() => {
    if (isClosing && figure.current && openBox.current?.width && origin?.width) {
      figure.current.style.clipPath = OPEN.clipPath;
      animate(figure.current, overTile(openBox.current, origin), { duration: FLY_BACK_MS / 1000, ease: [0.4, 0, 0.2, 1] });
    }
  }, [isClosing, origin, animate, figure]);

  const panelScrollRef = useRef<HTMLDivElement>(null);
  const [overscrollProgress, setOverscrollProgress] = useState(0);
  const isOverscrollingRef = useRef(false);
  const accumulatedOverscrollRef = useRef(0);
  const overscrollProgressRef = useRef(0);
  const wheelTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches,
  );

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const listener = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, []);

  const updateProgress = useCallback((val: number) => {
    overscrollProgressRef.current = val;
    setOverscrollProgress(val);
  }, []);

  // Reset overscroll state when modal opens/closes.
  useEffect(() => {
    updateProgress(0);
    accumulatedOverscrollRef.current = 0;
    isOverscrollingRef.current = false;
    if (wheelTimeoutRef.current) {
      clearTimeout(wheelTimeoutRef.current);
    }
  }, [selected, updateProgress]);

  // Clean up timeout on unmount.
  useEffect(() => {
    return () => {
      if (wheelTimeoutRef.current) {
        clearTimeout(wheelTimeoutRef.current);
      }
    };
  }, []);

  // Handle scroll events on the panel to detect overscroll at bottom.
  const handlePanelWheel = useCallback(
    (e: WheelEvent) => {
      const el = panelScrollRef.current;
      if (!el) return;

      if (wheelTimeoutRef.current) {
        clearTimeout(wheelTimeoutRef.current);
      }

      const atBottom =
        el.scrollHeight - el.scrollTop - el.clientHeight < 1;

      if (atBottom && e.deltaY > 0) {
        // Scrolling down past the bottom — accumulate overscroll.
        e.preventDefault();
        accumulatedOverscrollRef.current += e.deltaY;
        const progress = Math.min(
          accumulatedOverscrollRef.current / OVERSCROLL_THRESHOLD,
          1,
        );
        updateProgress(progress);
        isOverscrollingRef.current = true;
      } else if (e.deltaY < 0) {
        // Scrolling back up — reset progress immediately.
        updateProgress(0);
        accumulatedOverscrollRef.current = 0;
        isOverscrollingRef.current = false;
      } else {
        // Normal scrolling — reset any accumulated overscroll.
        updateProgress(0);
        accumulatedOverscrollRef.current = 0;
        isOverscrollingRef.current = false;
      }

      // Set the release timeout
      wheelTimeoutRef.current = setTimeout(() => {
        if (overscrollProgressRef.current >= 1) {
          onClose();
        } else {
          updateProgress(0);
          accumulatedOverscrollRef.current = 0;
          isOverscrollingRef.current = false;
        }
      }, 400);
    },
    [onClose, updateProgress],
  );

  // Attach the wheel listener (must be non-passive to preventDefault).
  useEffect(() => {
    const el = panelScrollRef.current;
    if (!el) return;
    el.addEventListener("wheel", handlePanelWheel, { passive: false });
    return () => el.removeEventListener("wheel", handlePanelWheel);
  }, [handlePanelWheel]);

  // Handle touch-based overscroll for mobile.
  const touchStartY = useRef(0);
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  }, []);

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      const el = panelScrollRef.current;
      if (!el) return;

      const deltaY = touchStartY.current - e.touches[0].clientY;
      touchStartY.current = e.touches[0].clientY;

      const atBottom =
        el.scrollHeight - el.scrollTop - el.clientHeight < 1;

      if (atBottom && deltaY > 0) {
        accumulatedOverscrollRef.current += deltaY;
        const progress = Math.min(
          accumulatedOverscrollRef.current / OVERSCROLL_THRESHOLD,
          1,
        );
        updateProgress(progress);
        isOverscrollingRef.current = true;
      } else if (deltaY < 0) {
        // Scrolling up - reset
        updateProgress(0);
        accumulatedOverscrollRef.current = 0;
        isOverscrollingRef.current = false;
      } else if (!isOverscrollingRef.current) {
        accumulatedOverscrollRef.current = 0;
        updateProgress(0);
      }
    },
    [updateProgress],
  );

  const handleTouchEnd = useCallback(() => {
    if (overscrollProgressRef.current >= 1) {
      onClose();
    } else {
      updateProgress(0);
      accumulatedOverscrollRef.current = 0;
      isOverscrollingRef.current = false;
    }
  }, [onClose, updateProgress]);

  const backdropBg = isDesktop
    ? `color-mix(in srgb, var(--background) ${(1 - overscrollProgress) * 55}%, transparent)`
    : "transparent";

  return (
    <AnimatePresence>
      {selected && (
        <motion.div
          className="fixed inset-0 z-40 backdrop-blur-md"
          style={{ backgroundColor: backdropBg }}
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {/*
           * Desktop: side-by-side image + scrollable panel.
           * Mobile: vertical stack — image on top, scrollable panel below.
           */}
          <div className="flex h-full w-full flex-col items-center justify-start py-[3vh] px-[5vw] gap-[3vh] md:flex-row md:items-center md:justify-center md:gap-8 md:p-4">
            {/* ── Image ─────────────────────────────────────── */}
            <figure
              ref={figure}
              style={{ opacity: 0 }}
              className="relative mx-auto w-fit max-w-full shrink-0 overflow-hidden bg-black shadow-2xl shadow-black/70 md:mx-0 md:w-auto md:max-w-[calc(100%-390px-4rem)]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* The tile's thumbnail is already cached, so it sizes the figure and
                  starts the animation at once; the full photo fades in over it. */}
              <img
                src={sizedSrc(selected.src, selected.span)}
                onLoad={(e) => {
                  // Size the photo from its shape, not the small thumbnail's pixels, so the
                  // frame fits the photo exactly and no black bars show beside it.
                  const img = e.currentTarget;
                  img.style.setProperty("--r", String(img.naturalWidth / img.naturalHeight || 1));
                  flyIn();
                }}
                onError={(e) => {
                  if (e.currentTarget.src !== selected.src) e.currentTarget.src = selected.src;
                }}
                alt={selected.alt}
                className="block h-auto max-w-full w-[min(90vw,calc(38vh*var(--r)))] md:w-[min(calc(100vw-390px-6rem),calc(84vh*var(--r)))]"
              />
              <img
                src={selected.src}
                alt=""
                onLoad={(e) => (e.currentTarget.style.opacity = "1")}
                style={{ opacity: 0 }}
                className="absolute inset-0 size-full object-contain transition-opacity duration-300"
              />
            </figure>

            {/* ── Scrollable panel ─────────────────────────── */}
            <AnimatePresence>
              {!isClosing && (
                <motion.div
                  className="relative flex min-h-0 w-full flex-1 md:flex-initial md:h-[84vh] md:w-[390px] md:shrink-0"
                  initial={{ opacity: 0, x: 28, scale: 0.96 }}
                  animate={{
                    opacity: 1,
                    x: 0,
                    scale: 1,
                    transition: { ...chromeTransition, delay: 0.92 },
                  }}
                  exit={{
                    opacity: 0,
                    x: 18,
                    scale: 0.97,
                    transition: { duration: 0.24, ease: [0.2, 0.8, 0.2, 1] },
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div
                    ref={panelScrollRef}
                    className="glass-pane flex-1 overflow-y-auto overscroll-contain p-6 md:p-7"
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                    onTouchCancel={handleTouchEnd}
                  >
                    <button
                      onClick={onClose}
                      className="mb-7 ml-auto grid size-10 place-items-center rounded-full bg-foreground/10 transition hover:bg-foreground/20"
                    >
                      <X className="size-5" />
                    </button>
                    <h3
                      className="text-5xl font-medium leading-[0.95] tracking-[-0.02em] dark:[text-shadow:0_1px_12px_rgba(0,0,0,0.6)]"
                    >
                      {selected.title}
                    </h3>
                    <p className="mt-6 leading-7 text-foreground/75">{selected.caption}</p>
                    {exif && <ExifDetails exif={exif} />}

                    {/* Overscroll close indicator — sits at the very bottom */}
                    <div className="mt-10 flex justify-center pb-2">
                      <CircleX
                        className="size-8 text-foreground/60 transition-transform"
                        style={{
                          opacity: overscrollProgress,
                          transform: `scale(${0.6 + overscrollProgress * 0.4})`,
                        }}
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

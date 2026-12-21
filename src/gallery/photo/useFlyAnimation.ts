import { useEffect, useRef } from "react";
import { useAnimate } from "motion/react";

/** How long the photo takes to fly back into its tile on close. */
export const FLY_BACK_MS = 650;

const FLY_OUT = { duration: 1.25, ease: [0.22, 1, 0.36, 1] as const };
const UNCLIPPED = "inset(0px 0px 0px 0px)";

/**
 * Makes an opened photo grow out of the tile it came from, and shrink back into
 * it on close. `tile` is where that tile sat on screen. Put `ref` on the photo's
 * frame and call `flyOut` once the photo has its size.
 */
export function useFlyAnimation(tile: DOMRect | null, isClosing: boolean) {
  const [ref, animate] = useAnimate<HTMLElement>();
  const openBox = useRef<DOMRect | null>(null);

  const flyOut = () => {
    const frame = ref.current;
    if (!frame) return;
    const box = (openBox.current = frame.getBoundingClientRect());
    if (!tile?.width || !box.width) {
      animate(frame, { opacity: 1 }, { duration: 0.3 });
      return;
    }
    const start = overTile(box, tile);
    animate(
      frame,
      {
        opacity: [1, 1],
        x: [start.x, 0],
        y: [start.y, 0],
        scale: [start.scale, 1],
        clipPath: [start.clipPath, UNCLIPPED],
      },
      FLY_OUT,
    ).then(() => (frame.style.clipPath = "none")); // let the shadow show again
  };

  useEffect(() => {
    if (!isClosing || !ref.current || !openBox.current?.width || !tile?.width) return;
    ref.current.style.clipPath = UNCLIPPED;
    animate(ref.current, overTile(openBox.current, tile), {
      duration: FLY_BACK_MS / 1000,
      ease: [0.4, 0, 0.2, 1],
    });
  }, [isClosing, tile, animate, ref]);

  return { ref, flyOut };
}

/**
 * The transform and clip that put the open photo exactly over its tile: scaled
 * evenly to cover the tile, and cropped to the tile's shape.
 */
function overTile(box: DOMRect, tile: DOMRect) {
  const scale = Math.max(tile.width / box.width, tile.height / box.height);
  const cropX = (box.width - tile.width / scale) / 2;
  const cropY = (box.height - tile.height / scale) / 2;
  return {
    x: tile.left + tile.width / 2 - (box.left + box.width / 2),
    y: tile.top + tile.height / 2 - (box.top + box.height / 2),
    scale,
    clipPath: `inset(${cropY}px ${cropX}px ${cropY}px ${cropX}px)`,
  };
}

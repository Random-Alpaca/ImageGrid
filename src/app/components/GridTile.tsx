import { memo, type CSSProperties } from "react";
import { motion } from "motion/react";
import { EXPAND } from "../lib/imagePool";
import { modalTransition } from "../lib/animations";
import type { PortfolioWork } from "../types";

/**
 * Ask the image host for a size that fits the tile (1-wide vs 2-wide, ~2x retina).
 * img.jxue.ca stores public thumbnails beside the original as <id>.thumb-v1-{320,640}.webp
 * (see image-hoster/server/src/images.js). Unsplash takes ?w=. Anything else passes through.
 * ponytail: private images and pre-backfill uploads have no such file; onError falls back.
 */
function sizedSrc(src: string, span: string): string {
  const wide = !span.includes("col-span-1");
  if (src.includes("img.jxue.ca/i/public/"))
    return src.replace(/\.[a-z0-9]+$/i, `.thumb-v1-${wide ? 640 : 320}.webp`);
  if (!src.includes("images.unsplash.com")) return src;
  const u = new URL(src);
  u.searchParams.set("w", wide ? "800" : "400");
  u.searchParams.delete("h");
  return u.toString();
}

interface GridTileProps {
  work: PortfolioWork;
  /** First-screen tile: load immediately at high priority. */
  priority?: boolean;
  /** Position on the canvas (absolute left/top/width/height). */
  style?: CSSProperties;
  isHovered: boolean;
  isDimmed: boolean;
  onHover: (id: string) => void;
  onUnhover: () => void;
  onSelect: (work: PortfolioWork) => void;
}

/**
 * A single grid tile that expands into the gap on hover, revealing more of
 * the image without scaling. The canvas has no edges, so it grows on all sides.
 */
export const GridTile = memo(function GridTile({ work, priority, style, isHovered, isDimmed, onHover, onUnhover, onSelect }: GridTileProps) {

  return (
    <motion.button
      key={work.id}
      data-tile={work.id}
      // Mouse hover is tracked by GridView (only real pointer movement counts).
      // Focus counts only from the keyboard, so a clicked tile doesn't stay paused.
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && onHover(work.id)}
      onBlur={onUnhover}
      onClick={() => onSelect(work)}
      style={{ ...style, zIndex: isHovered ? 20 : 1 }}
      className={`${work.span} group/card relative min-h-0 bg-muted text-left focus:outline-none focus:ring-2 focus:ring-primary`}
    >
      {/* Inner div expands into the gap via inset; overflow-hidden clips the image.
          The outline and brightness follow the cursor in plain CSS, so the
          photo under the mouse always lights up, even while the grid moves. */}
      <div
        className="absolute overflow-hidden outline-2 outline-transparent transition-[outline-color] duration-150 group-hover/card:outline-foreground/80"
        style={{
          top: isHovered ? `-${EXPAND}px` : "0px",
          right: isHovered ? `-${EXPAND}px` : "0px",
          bottom: isHovered ? `-${EXPAND}px` : "0px",
          left: isHovered ? `-${EXPAND}px` : "0px",
          boxShadow: isHovered ? "0 8px 40px rgba(0,0,0,0.5)" : "none",
          transition:
            "top 0.35s cubic-bezier(0.2,0.8,0.2,1), right 0.35s cubic-bezier(0.2,0.8,0.2,1), bottom 0.35s cubic-bezier(0.2,0.8,0.2,1), left 0.35s cubic-bezier(0.2,0.8,0.2,1), box-shadow 0.35s cubic-bezier(0.2,0.8,0.2,1)",
        }}
      >
        {/* Inverse-inset wrapper keeps the image at constant size while the clip expands */}
        <div
          className="absolute"
          style={{
            top: isHovered ? "0px" : `-${EXPAND}px`,
            right: isHovered ? "0px" : `-${EXPAND}px`,
            bottom: isHovered ? "0px" : `-${EXPAND}px`,
            left: isHovered ? "0px" : `-${EXPAND}px`,
            transition:
              "top 0.35s cubic-bezier(0.2,0.8,0.2,1), right 0.35s cubic-bezier(0.2,0.8,0.2,1), bottom 0.35s cubic-bezier(0.2,0.8,0.2,1), left 0.35s cubic-bezier(0.2,0.8,0.2,1)",
          }}
        >
          <motion.img
            layoutId={`portfolio-image-${work.id}`}
            src={sizedSrc(work.src, work.span)}
            alt={work.alt}
            draggable={false}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
            onError={(e) => {
              if (e.currentTarget.src !== work.src) e.currentTarget.src = work.src;
            }}
            className="size-full object-cover transition-[filter] duration-150 group-hover/card:brightness-110"
            transition={modalTransition}
          />
        </div>

        {/* Dim overlay for non-hovered tiles */}
        <div
          className="absolute inset-0 transition-opacity duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"
          style={{
            opacity: isDimmed ? 0.55 : 0,
            background: "var(--dim-overlay)",
          }}
        />
      </div>
    </motion.button>
  );
});

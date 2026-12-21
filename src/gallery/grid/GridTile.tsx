import { memo, type CSSProperties } from "react";
import { CSS_EASE } from "../animations";
import { showOriginal } from "../thumbnails";
import type { GalleryPhoto } from "../types";

/** How far a hovered tile grows on each side, in px. The gap between tiles is 12px. */
const GROW = 8;

interface GridTileProps {
  photo: GalleryPhoto;
  /** Where the tile sits on the canvas. */
  style: CSSProperties;
  onScreen: boolean;
  isHovered: boolean;
  onHover: (id: string) => void;
  onUnhover: () => void;
  onSelect: (photo: GalleryPhoto, from: DOMRect) => void;
}

/** One photo in the grid. On hover its frame grows to show more of the photo, which stays still. */
export const GridTile = memo(function GridTile({
  photo, style, onScreen, isHovered, onHover, onUnhover, onSelect,
}: GridTileProps) {
  return (
    <button
      data-tile={photo.id} // GridView reads this to track the mouse
      tabIndex={onScreen ? 0 : -1}
      // Only keyboard focus counts, so a clicked tile doesn't stay highlighted.
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && onHover(photo.id)}
      onBlur={onUnhover}
      onClick={(e) => onSelect(photo, e.currentTarget.getBoundingClientRect())}
      style={{ ...style, zIndex: isHovered ? 20 : 1 }}
      className="absolute bg-muted text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      {/* The frame: grows outward and clips the photo. */}
      <div
        className="absolute overflow-hidden"
        style={{
          inset: isHovered ? -GROW : 0,
          boxShadow: isHovered ? "0 8px 40px rgba(0,0,0,0.5)" : "none",
          transition: `inset 0.35s ${CSS_EASE}, box-shadow 0.35s ${CSS_EASE}`,
        }}
      >
        {/* Shrinks back by the same amount, so the photo itself doesn't change size. */}
        <div
          className="absolute"
          style={{ inset: isHovered ? 0 : -GROW, transition: `inset 0.35s ${CSS_EASE}` }}
        >
          <img
            src={photo.thumb}
            alt={photo.alt}
            draggable={false}
            loading="lazy"
            decoding="async"
            onError={showOriginal(photo.src)}
            className="size-full object-cover"
          />
        </div>

        {/* Dims this photo while another one is hovered. */}
        <div
          className={`absolute inset-0 bg-dim opacity-0 transition-opacity duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${
            isHovered ? "" : "group-data-[hovering=true]/canvas:opacity-55"
          }`}
        />
      </div>
    </button>
  );
});

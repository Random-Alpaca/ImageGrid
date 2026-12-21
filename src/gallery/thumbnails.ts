import type { SyntheticEvent } from "react";

/**
 * The address of a smaller version of a photo, to fit a grid tile.
 * img.jxue.ca keeps public thumbnails beside the original, named
 * <id>.thumb-v1-{320,640}.webp. Unsplash resizes with ?w=. Any other host gets
 * the original.
 */
export function thumbnailUrl(src: string, size: "small" | "large"): string {
  const large = size === "large";
  if (src.includes("img.jxue.ca/i/public/"))
    return src.replace(/\.[a-z0-9]+$/i, `.thumb-v1-${large ? 640 : 320}.webp`);
  if (!src.includes("images.unsplash.com")) return src;
  const url = new URL(src);
  url.searchParams.set("w", large ? "800" : "400");
  url.searchParams.delete("h");
  return url.toString();
}

/** An <img> onError handler: older uploads have no thumbnail, so load the original. */
export const showOriginal = (src: string) => (e: SyntheticEvent<HTMLImageElement>) => {
  if (e.currentTarget.src !== src) e.currentTarget.src = src;
};

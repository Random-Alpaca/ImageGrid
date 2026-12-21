import { useEffect, useMemo, useState } from "react";
import { fetchPhotos } from "../photoApi";
import type { Photo } from "../types";
import { buildGridLayout } from "./grid/gridLayout";
import { thumbnailUrl } from "./thumbnails";
import type { GalleryPhoto } from "./types";

/** A photo's portfolios are its categories in the gallery. */
const categoriesOf = (p: Photo) => (p.portfolios?.length ? p.portfolios : ["Uncategorized"]);

/** Loads the photos, filters them by category and prepares them for both views. */
export function useGalleryPhotos() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  useEffect(() => {
    fetchPhotos().then(setPhotos);
  }, []);

  // Track the *hidden* categories, so a new one shows up by default.
  const [hidden, setHidden] = useState<Set<string>>(new Set());

  const categories = useMemo(
    () => [...new Set(photos.flatMap(categoriesOf))].sort((a, b) => a.localeCompare(b)),
    [photos],
  );
  const shown = useMemo(
    () => photos.filter((p) => categoriesOf(p).some((name) => !hidden.has(name))),
    [photos, hidden],
  );

  const gridLayout = useMemo(() => buildGridLayout(shown), [shown]);
  const listPhotos = useMemo<GalleryPhoto[]>(
    () =>
      shown.map((photo, i) => ({
        ...photo,
        id: `list-${photo.title}-${i}`,
        alt: photo.alt ?? photo.title,
        thumb: thumbnailUrl(photo.src, "large"),
      })),
    [shown],
  );

  /**
   * With everything showing, a click shows only that category. After that,
   * clicks add and remove categories. Removing the last one shows everything.
   */
  const toggleCategory = (name: string) =>
    setHidden((prev) => {
      if (prev.size === 0) return new Set(categories.filter((c) => c !== name));
      const next = new Set(prev);
      if (!next.delete(name)) next.add(name);
      return next.size === categories.length ? new Set() : next;
    });

  return { categories, hidden, toggleCategory, gridLayout, listPhotos };
}

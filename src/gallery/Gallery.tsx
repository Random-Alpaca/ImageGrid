import { useCallback, useState } from "react";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";

import { GridView } from "./grid/GridView";
import { Header } from "./header/Header";
import { ListView } from "./ListView";
import { FLY_BACK_MS } from "./photo/useFlyAnimation";
import { PhotoModal } from "./photo/PhotoModal";
import type { GalleryPhoto } from "./types";
import { useGalleryPhotos } from "./useGalleryPhotos";

/** The public site: a header, the grid or list of photos, and the open photo. */
export default function Gallery() {
  const { categories, hidden, toggleCategory, gridLayout, listPhotos } = useGalleryPhotos();

  const [view, setView] = useState<"grid" | "list">("grid");
  const [selected, setSelected] = useState<GalleryPhoto | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  // Where the clicked photo sat on screen, so it can fly out of and back into it.
  const [origin, setOrigin] = useState<DOMRect | null>(null);

  const openPhoto = useCallback((photo: GalleryPhoto, from?: DOMRect) => {
    setIsClosing(false);
    setOrigin(from ?? null);
    setSelected(photo);
  }, []);

  const closePhoto = () => {
    if (!selected || isClosing) return;
    setIsClosing(true);
    // The photo flies back into its tile first, then the backdrop fades.
    window.setTimeout(() => {
      setSelected(null);
      setIsClosing(false);
    }, FLY_BACK_MS);
  };

  const toggleView = () => {
    setSelected(null);
    setIsClosing(false);
    setView(view === "grid" ? "list" : "grid");
  };

  return (
    <main className="h-screen overflow-clip bg-background text-foreground selection:bg-primary selection:text-primary-foreground">
      <Header
        categories={categories}
        hidden={hidden}
        onToggleCategory={toggleCategory}
        view={view}
        onToggleView={toggleView}
      />

      {view === "grid" ? (
        <GridView layout={gridLayout} isPaused={selected !== null} onSelect={openPhoto} />
      ) : (
        <ListView photos={listPhotos} onSelect={openPhoto} />
      )}

      <PhotoModal photo={selected} isClosing={isClosing} origin={origin} onClose={closePhoto} />

      <SpeedInsights />
      <Analytics />
    </main>
  );
}

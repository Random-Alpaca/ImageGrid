import type { GalleryPhoto } from "./types";

interface ListViewProps {
  photos: GalleryPhoto[];
  onSelect: (photo: GalleryPhoto, from?: DOMRect) => void;
}

/** Every photo once, as a scrolling list of thumbnails and titles. */
export function ListView({ photos, onSelect }: ListViewProps) {
  return (
    <section className="relative z-10 h-screen overflow-y-auto bg-background">
      <div className="mx-auto max-w-3xl space-y-3 px-4 pb-12 pt-28 md:px-8">
        {photos.map((photo) => (
          <button
            key={photo.id}
            onClick={(e) => onSelect(photo, e.currentTarget.querySelector("img")?.getBoundingClientRect())}
            className="flex w-full items-stretch gap-4 p-2 text-left transition-colors hover:bg-foreground/[0.03]"
          >
            <div className="relative h-40 w-32 shrink-0 overflow-hidden bg-black shadow-xl shadow-black/60 md:h-48 md:w-40">
              <img src={photo.src} alt={photo.alt} loading="lazy" className="size-full object-cover" />
            </div>
            <div className="flex flex-1 flex-col justify-center bg-card p-5 md:p-6">
              <h3 className="text-2xl font-medium leading-tight tracking-[-0.02em] text-list-title">
                {photo.title}
              </h3>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

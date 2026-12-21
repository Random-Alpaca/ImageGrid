import type { CSSProperties } from "react";
import { CircleX, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { EASE } from "../animations";
import { showOriginal } from "../thumbnails";
import type { GalleryPhoto } from "../types";
import { ExifDetails } from "./ExifDetails";
import { useExif } from "./useExif";
import { useFlyAnimation } from "./useFlyAnimation";
import { usePullToClose } from "./usePullToClose";

interface PhotoModalProps {
  photo: GalleryPhoto | null;
  isClosing: boolean;
  /** Where the photo sat on screen when it was clicked. */
  origin: DOMRect | null;
  onClose: () => void;
}

/**
 * An open photo over a blurred page, with a panel for its title, caption and
 * camera details. They sit side by side on a computer and stacked on a phone.
 */
export function PhotoModal({ photo, isClosing, origin, onClose }: PhotoModalProps) {
  const exif = useExif(photo);
  const { ref: frameRef, flyOut } = useFlyAnimation(origin, isClosing);
  const { panelRef, progress, touchHandlers } = usePullToClose(photo, onClose);

  return (
    <AnimatePresence>
      {photo && (
        <motion.div
          className="fixed inset-0 z-40 backdrop-blur-md md:bg-[color:color-mix(in_srgb,var(--background)_var(--backdrop),transparent)]"
          style={{ "--backdrop": `${(1 - progress) * 55}%` } as CSSProperties}
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: EASE }}
        >
          <div className="flex h-full w-full flex-col items-center justify-start gap-[3vh] px-[5vw] py-[3vh] md:flex-row md:justify-center md:gap-8 md:p-4">
            <figure
              ref={frameRef}
              style={{ opacity: 0 }} // until flyOut
              className="relative mx-auto w-fit max-w-full shrink-0 overflow-hidden bg-black shadow-2xl shadow-black/70 md:mx-0 md:w-auto md:max-w-[calc(100%-390px-4rem)]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* The thumbnail is already loaded, so it sets the frame's size and starts
                  the animation at once. The full photo then fades in on top. */}
              <img
                src={photo.thumb}
                alt={photo.alt}
                onLoad={(e) => {
                  // Size by the photo's shape, not the thumbnail's pixels, so the frame fits exactly.
                  const { naturalWidth, naturalHeight, style } = e.currentTarget;
                  style.setProperty("--ratio", String(naturalWidth / naturalHeight || 1));
                  flyOut();
                }}
                onError={showOriginal(photo.src)}
                className="block h-auto w-[min(90vw,calc(38vh*var(--ratio)))] max-w-full md:w-[min(calc(100vw-390px-6rem),calc(84vh*var(--ratio)))]"
              />
              <img
                src={photo.src}
                alt=""
                onLoad={(e) => (e.currentTarget.style.opacity = "1")}
                style={{ opacity: 0 }}
                className="absolute inset-0 size-full object-contain transition-opacity duration-300"
              />
            </figure>

            <AnimatePresence>
              {!isClosing && (
                <motion.div
                  className="relative flex min-h-0 w-full flex-1 md:h-[84vh] md:w-[390px] md:flex-initial md:shrink-0"
                  initial={{ opacity: 0, x: 28, scale: 0.96 }}
                  animate={{ opacity: 1, x: 0, scale: 1, transition: { duration: 0.42, delay: 0.92, ease: EASE } }}
                  exit={{ opacity: 0, x: 18, scale: 0.97, transition: { duration: 0.24, ease: EASE } }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div
                    ref={panelRef}
                    className="flex-1 overflow-y-auto overscroll-contain bg-card p-6 text-card-foreground md:p-7"
                    {...touchHandlers}
                  >
                    <button
                      onClick={onClose}
                      className="mb-7 ml-auto grid size-10 place-items-center rounded-full bg-foreground/10 transition hover:bg-foreground/20"
                    >
                      <X className="size-5" />
                    </button>
                    <h3 className="text-5xl font-medium leading-[0.95] tracking-[-0.02em] dark:[text-shadow:0_1px_12px_rgba(0,0,0,0.6)]">
                      {photo.title}
                    </h3>
                    <p className="mt-6 leading-7 text-foreground/75">{photo.caption}</p>
                    {exif && <ExifDetails exif={exif} />}

                    {/* Fades in as you pull past the end. */}
                    <div className="mt-10 flex justify-center pb-2">
                      <CircleX
                        className="size-8 text-foreground/60 transition-transform"
                        style={{ opacity: progress, transform: `scale(${0.6 + progress * 0.4})` }}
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

/** Shared transition presets for Framer Motion. */

/** The photo growing out of its tile into the open view. */
export const modalTransition = {
  duration: 1.25,
  ease: [0.22, 1, 0.36, 1] as const,
};

/** Used on the modal aside panel entrance and the image ring overlay. */
export const chromeTransition = {
  duration: 0.42,
  ease: [0.2, 0.8, 0.2, 1] as const,
};

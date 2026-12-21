import type { Photo } from "../types";

/** A photo ready to show: `thumb` is a small version of `src`. */
export type GalleryPhoto = Photo & { id: string; alt: string; thumb: string };

/** Camera details shown beside an open photo, ready to print. */
export type ExifInfo = {
  camera?: string;
  lens?: string;
  date?: string;
  exposure?: string;
  location?: string;
};

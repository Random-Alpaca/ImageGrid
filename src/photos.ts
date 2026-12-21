import type { Photo } from "./types";

// The photos to show if the backend is unavailable. You normally manage photos
// at /admin, and its "Copy photos.ts" button gives you a new version of this file.
//
// `src` is an image address, or "/photos/photo.jpg" for a file in public/photos/.
export const photos: Photo[] = [
  {
    src: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=900&h=1100&fit=crop&auto=format",
    title: "Untitled",
    caption: "Replace this with your own photo, title, and caption.",
  },
];

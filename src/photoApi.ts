import { photos as fallbackPhotos } from "./photos";
import type { Photo } from "./types";

/**
 * The published photos, for the gallery. If the backend is down or not set up
 * (e.g. plain `vite` in development), this returns the fallback list, so the
 * site always shows something.
 */
export async function fetchPhotos(): Promise<Photo[]> {
  try {
    const res = await fetch("/api/photos");
    const data = await res.json();
    return res.ok && data?.photos?.length > 0 ? data.photos : fallbackPhotos;
  } catch {
    return fallbackPhotos;
  }
}

/**
 * The published photos, for editing. This skips the CDN's cached copy (up to a
 * day old) and throws instead of falling back: saving a stale or placeholder
 * list would overwrite the real one.
 */
export async function fetchPhotosForEditing(): Promise<Photo[]> {
  const res = await fetch(`/api/photos?fresh=${Date.now()}`, { cache: "no-store" });
  const data = await res.json();
  if (!res.ok || !Array.isArray(data?.photos)) throw new Error("Could not load photos.");
  return data.photos;
}

/** Camera details for a photo, read by the server. Null if there are none. */
export function fetchExif(src: string, signal: AbortSignal) {
  return fetch(`/api/exif?url=${encodeURIComponent(src)}`, { signal })
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null);
}

// The calls below need the passphrase. It travels in the Authorization header
// over HTTPS, is checked on the server, and is never stored or bundled.
const withPassphrase = (passphrase: string) => ({ Authorization: `Bearer ${passphrase}` });

export async function verifyPassphrase(passphrase: string): Promise<boolean> {
  try {
    const res = await fetch("/api/verify", { method: "POST", headers: withPassphrase(passphrase) });
    return res.ok && (await res.json())?.ok === true;
  } catch {
    return false;
  }
}

/** Replace the published list with this one. */
export async function savePhotos(
  photos: Photo[],
  passphrase: string,
): Promise<{ ok: boolean; error?: string }> {
  let res: Response;
  try {
    res = await fetch("/api/photos", {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...withPassphrase(passphrase) },
      body: JSON.stringify({ photos }),
    });
  } catch {
    return { ok: false, error: "Network error while saving." };
  }
  const data = await res.json().catch(() => null);
  if (!data) return { ok: false, error: "Unexpected response — is the backend deployed?" };
  if (res.ok && data.ok) return { ok: true };
  const error = data.error || `Save failed (${res.status}).`;
  return { ok: false, error: data.detail ? `${error} (${data.detail})` : error };
}

/** Ask the AI for a title, caption and location. Null if it fails. */
export async function generateDetails(
  src: string,
  passphrase: string,
): Promise<Pick<Photo, "title" | "caption" | "location"> | null> {
  const res = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...withPassphrase(passphrase) },
    body: JSON.stringify({ src }),
  });
  const data = await res.json();
  return res.ok ? data : null;
}

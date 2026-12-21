import { photos as staticPhotos, type Photo } from "./photos";

export type { Photo };
export { staticPhotos };

// Read the published photos from the backend. The gallery is public, so this
// needs no passphrase. If the API isn't reachable (e.g. local `vite` dev with
// no functions, or before the backend is set up), we fall back to the static
// seed list in photos.ts so the site always renders.
export async function fetchPhotos(): Promise<Photo[]> {
  try {
    const res = await fetch("/api/photos");
    if (!res.ok) return staticPhotos;
    const data = await res.json();
    const list: Photo[] = Array.isArray(data?.photos) ? data.photos : [];
    return list.length > 0 ? list : staticPhotos;
  } catch {
    return staticPhotos;
  }
}

// Read the photos for editing. Unlike fetchPhotos, this skips the CDN's cached
// copy (up to a day old) and throws instead of falling back: saving a stale or
// placeholder list would overwrite the real one.
export async function fetchPhotosForEditing(): Promise<Photo[]> {
  const res = await fetch(`/api/photos?fresh=${Date.now()}`, { cache: "no-store" });
  const data = await res.json();
  if (!res.ok || !Array.isArray(data?.photos)) throw new Error("Could not load photos.");
  return data.photos;
}

// Confirm a passphrase against the server before revealing the editor.
export async function verifyPassphrase(passphrase: string): Promise<boolean> {
  try {
    const res = await fetch("/api/verify", {
      method: "POST",
      headers: { Authorization: `Bearer ${passphrase}` },
    });
    if (!res.ok) return false;
    const data = await res.json();
    return data?.ok === true;
  } catch {
    return false;
  }
}

// Publish the full photo list. The passphrase travels in the Authorization
// header over HTTPS and is checked server-side; it is never stored or bundled.
export async function savePhotos(
  list: Photo[],
  passphrase: string,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch("/api/photos", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${passphrase}`,
      },
      body: JSON.stringify({ photos: list }),
    });
    let data: { ok?: boolean; error?: string; detail?: string } = {};
    try {
      data = await res.json();
    } catch {
      return { ok: false, error: "Unexpected response — is the backend deployed?" };
    }
    if (res.ok && data.ok) return { ok: true };
    const base = data.error || `Save failed (${res.status}).`;
    return { ok: false, error: data.detail ? `${base} (${data.detail})` : base };
  } catch {
    return { ok: false, error: "Network error while saving." };
  }
}

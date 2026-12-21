import { useEffect, useState } from "react";
import { fetchExif } from "../../photoApi";
import type { Photo } from "../../types";
import type { ExifInfo } from "../types";

const EXIF_OPTIONS = {
  pick: [
    "Make", "Model", "LensModel", "FocalLength", "FocalLengthIn35mmFilm",
    "FNumber", "ExposureTime", "ISO", "DateTimeOriginal", "latitude", "longitude",
  ],
  gps: true,
};

/** The camera details stored in the open photo's file, or null until they load. */
export function useExif(photo: Photo | null): ExifInfo | null {
  const [exif, setExif] = useState<ExifInfo | null>(null);

  useEffect(() => {
    setExif(null);
    if (!photo) return;
    const request = new AbortController();
    loadExif(photo, request.signal)
      .then((info) => !request.signal.aborted && setExif(info))
      .catch(() => {});
    return () => request.abort();
  }, [photo?.src]);

  return exif;
}

async function loadExif(photo: Photo, signal: AbortSignal): Promise<ExifInfo | null> {
  // Read the file in the browser if its host allows it, otherwise on our server.
  const direct = await import("exifr")
    .then((exifr) => exifr.default.parse(photo.src, EXIF_OPTIONS))
    .catch(() => null);
  const raw = direct ?? (await fetchExif(photo.src, signal));
  if (signal.aborted || !raw) return null;

  return {
    camera: [raw.Make, raw.Model].filter(Boolean).join(" ") || undefined,
    lens: raw.LensModel,
    date: formatDate(raw.DateTimeOriginal),
    exposure: formatExposure(raw),
    // The location typed in admin wins over the one from GPS.
    location: photo.location || (await placeName(raw.latitude, raw.longitude, signal)),
  };
}

function formatDate(value?: Date | string) {
  const date = new Date(value ?? NaN);
  if (isNaN(date.getTime())) return undefined;
  return new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric" }).format(date);
}

/** For example "24mm · f/1.8 · 1/250s · ISO 100". */
function formatExposure(raw: Record<string, number>) {
  const round = (value: number) => Number(value.toPrecision(2));
  const focalLength = raw.FocalLengthIn35mmFilm ?? raw.FocalLength;
  const seconds = raw.ExposureTime;
  const parts = [
    focalLength && `${round(focalLength)}mm`,
    raw.FNumber && `f/${round(raw.FNumber)}`,
    seconds && (seconds < 1 ? `1/${round(Math.round(1 / seconds))}s` : `${round(seconds)}s`),
    raw.ISO && `ISO ${round(raw.ISO)}`,
  ];
  return parts.filter(Boolean).join(" · ") || undefined;
}

/** "City, Country" for a pair of coordinates, from OpenStreetMap. */
async function placeName(latitude: number, longitude: number, signal: AbortSignal) {
  if (!latitude || !longitude) return undefined;
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`,
      { signal, headers: { "Accept-Language": "en" } },
    );
    const { address = {} } = await res.json();
    const city = address.city ?? address.town ?? address.village ?? address.county;
    return [city, address.country].filter(Boolean).join(", ");
  } catch {
    return undefined; // offline or blocked
  }
}

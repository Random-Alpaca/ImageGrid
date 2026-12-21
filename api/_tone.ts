import sharp from "sharp";
import type { Photo } from "../src/types.js";

// Colour + near-duplicate fingerprint for one photo, read from its small
// thumbnail: `colour` is sharp's dominant colour, `hash` a 64-bit difference
// hash (16 hex chars). The gallery uses them to cluster similar colours and
// to keep near-identical shots apart.
async function tone(src: string): Promise<{ colour: string; hash: string } | null> {
  try {
    const url = src.includes("img.jxue.ca/i/public/")
      ? src.replace(/\.[a-z0-9]+$/i, ".thumb-v1-320.webp")
      : src;
    const res = await fetch(url);
    if (!res.ok) return null;
    const img = sharp(Buffer.from(await res.arrayBuffer()));
    const { r, g, b } = (await img.clone().stats()).dominant;
    const px = await img.greyscale().resize(9, 8, { fit: "fill" }).raw().toBuffer();
    let hash = "";
    for (let y = 0; y < 8; y++) {
      let byte = 0;
      for (let x = 0; x < 8; x++) byte = (byte << 1) | (px[y * 9 + x] < px[y * 9 + x + 1] ? 1 : 0);
      hash += byte.toString(16).padStart(2, "0");
    }
    const colour = "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
    return { colour, hash };
  } catch {
    return null;
  }
}

/** Fill in colour/hash, reusing earlier results for the same image. */
export async function addTones(photos: Photo[], previous: Photo[]): Promise<Photo[]> {
  const known = new Map(previous.filter((p) => p.colour && p.hash).map((p) => [p.src, p]));
  const out = [...photos];
  let next = 0;
  const worker = async () => {
    while (next < out.length) {
      const i = next++;
      const old = known.get(out[i].src);
      const t = old ? { colour: old.colour!, hash: old.hash! } : await tone(out[i].src);
      if (t) out[i] = { ...out[i], ...t };
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  return out;
}

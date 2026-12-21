/** Hue, lightness and how colourful a #rrggbb colour is, each from 0 to 1. */
export function toneOf(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const chroma = max - min;
  let hue = 0;
  if (chroma > 0) {
    if (max === r) hue = ((g - b) / chroma) % 6;
    else if (max === g) hue = (b - r) / chroma + 2;
    else hue = (r - g) / chroma + 4;
    hue = ((hue / 6) % 1 + 1) % 1;
  }
  return { hue, lightness: (max + min) / 2, chroma };
}

/**
 * How many of the 64 bits differ between two photo hashes (see api/_tone.ts).
 * Few means the photos look nearly the same. 64 if either hash is missing.
 */
export function hashDistance(a?: string, b?: string) {
  if (!a || !b || a.length !== 16 || b.length !== 16) return 64;
  let bits = 0;
  for (let i = 0; i < 16; i++) {
    let diff = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (diff) {
      bits += diff & 1;
      diff >>= 1;
    }
  }
  return bits;
}

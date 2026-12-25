/**
 * Procedural texture of the city's ground: fine-grained grey asphalt with a
 * soft large-scale mottling, tileable, without spots that would repeat
 * visibly over big areas. Its mean is mid grey; vertex colours tint it into
 * road, paving, parking and green (src/world/city/cityGround.ts).
 */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

/** Mean grey of the texture (sRGB 0–255). */
export const ROAD_TEXTURE_GREY = 150;

export function roadTexture(): CanvasTexture {
  const n = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(n, n);
  let seed = 23;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const smooth = (t: number) => t * t * (3 - 2 * t);
  // Tileable value noise on a g × g grid.
  const octave = (g: number) => {
    const grid = Array.from({ length: g * g }, rand);
    const at = (i: number, j: number) => grid[((j + g) % g) * g + ((i + g) % g)]!;
    return (x: number, y: number) => {
      const u = (x / n) * g;
      const v = (y / n) * g;
      const i = Math.floor(u);
      const j = Math.floor(v);
      const fu = smooth(u - i);
      const fv = smooth(v - j);
      return (at(i, j) * (1 - fu) + at(i + 1, j) * fu) * (1 - fv) + (at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu) * fv;
    };
  };
  const big = octave(3);
  const mid = octave(12);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const k = 1 + 0.06 * (big(x, y) - 0.5) + 0.06 * (mid(x, y) - 0.5) + 0.16 * (rand() - 0.5);
      const o = (y * n + x) * 4;
      const g = ROAD_TEXTURE_GREY * k;
      img.data[o] = g;
      img.data[o + 1] = g;
      img.data[o + 2] = g * 0.98;
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

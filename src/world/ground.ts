/**
 * The land around the ground-level track: a grass plane at the formation
 * level with openings where stairwells lead down from the platforms.
 */
import { CanvasTexture, Mesh, MeshStandardMaterial, RepeatWrapping, Shape, ShapeGeometry, SRGBColorSpace, Vector2, Path } from 'three';
import { GROUND_BELOW_RAIL_M } from './trackConstants.ts';

const SIZE_M = 10000;
/** One tile of the procedural grass texture covers this many metres. */
const TILE_M = 40;

/** Grass tile: a green base with soft blotches of light and dark (procedural). */
function grassTexture(): CanvasTexture {
  const n = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(n, n);
  // Tileable value noise in two octaves (about 10 m and 2.5 m blotches) plus fine speckle.
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const smooth = (t: number) => t * t * (3 - 2 * t);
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
  const big = octave(4);
  const small = octave(16);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const k = 0.8 + 0.2 * big(x, y) + 0.14 * small(x, y) + 0.1 * (rand() - 0.5);
      const o = (y * n + x) * 4;
      img.data[o] = Math.min(255, 80 * k);
      img.data[o + 1] = Math.min(255, 96 * k);
      img.data[o + 2] = Math.min(255, 58 * k);
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.repeat.set(1 / TILE_M, 1 / TILE_M);
  tex.anisotropy = 4;
  return tex;
}

/** `holes`: openings in world (x, z), e.g. the stairwells going below ground. */
export function createGround(centreX: number, centreZ: number, holes: readonly (readonly [number, number])[][] = []): Mesh {
  // Shape space (x, −z); rotateX(−90°) maps it back to world x/z.
  const h = SIZE_M / 2;
  const shape = new Shape([
    new Vector2(centreX - h, -(centreZ + h)),
    new Vector2(centreX + h, -(centreZ + h)),
    new Vector2(centreX + h, -(centreZ - h)),
    new Vector2(centreX - h, -(centreZ - h)),
  ]);
  for (const hole of holes) shape.holes.push(new Path(hole.map(([x, z]) => new Vector2(x, -z))));
  const geometry = new ShapeGeometry(shape);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, -GROUND_BELOW_RAIL_M, 0);
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ map: grassTexture(), roughness: 1 }));
  mesh.name = 'ground';
  return mesh;
}

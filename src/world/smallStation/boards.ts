/**
 * Small station kit: helpers for boards and boxes printed with a canvas
 * texture (signs, machines).
 */
import { BoxGeometry, CanvasTexture, Mesh, SRGBColorSpace, type BufferGeometry, type Material, type Matrix4 } from 'three';

export function canvasTexture(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d')!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/**
 * A box (unit box transformed by `m`) showing its texture on the given faces
 * (BoxGeometry order: 0 +x, 1 −x, 4 +z, 5 −z); the other faces take the
 * texture's colour at `plain` (u, v). Merge several into one mesh.
 */
export function facedGeometry(m: Matrix4, faces: readonly number[], plain: [number, number]): BufferGeometry {
  const g = new BoxGeometry(1, 1, 1);
  const uv = g.getAttribute('uv');
  for (let f = 0; f < 6; f++) if (!faces.includes(f)) for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, ...plain);
  g.clearGroups();
  return g.applyMatrix4(m);
}

/** One such box as a mesh. */
export function faced(m: Matrix4, material: Material, faces: readonly number[], plain: [number, number]): Mesh {
  return new Mesh(facedGeometry(m, faces, plain), material);
}

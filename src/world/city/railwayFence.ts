/**
 * The fence round the railway land where the city meets it: concrete posts
 * and a mesh fence (ネットフェンス) along each edge of the railway land, left
 * out at the stations of other lines (they have their own fences).
 */
import { DoubleSide, Mesh, MeshStandardMaterial, BufferAttribute, BufferGeometry, type Texture } from 'three';
import { GROUND_BELOW_RAIL_M } from '../trackConstants.ts';
import type { CityLayout } from './cityLayout.ts';
import type { MeshWriter } from './meshWriter.ts';
import type { Interval } from './railwayLand.ts';

// PLACEHOLDER(railway-fence): typical mesh fence, size and colour by eye.
const HEIGHT_M = 1.8;
const POST_SPACING_M = 2.5;
const POST_M = 0.12;
const POST_COLOUR = 0xa8a69f;
const MESH_COLOUR = 0x7f8a7c;
/** Chain-link texture: one diamond per this many metres. */
const MESH_TILE_M = 0.3;
const GROUND_Y = -GROUND_BELOW_RAIL_M;

export function createFenceMaterial(mesh: Texture): MeshStandardMaterial {
  return new MeshStandardMaterial({ map: mesh, color: MESH_COLOUR, alphaTest: 0.5, side: DoubleSide, roughness: 0.7, metalness: 0.3 });
}

/** Edges of the railway land at s that face free city land. */
function edgesAt(layout: CityLayout, s: number): number[] {
  const free = layout.land.free(s);
  const near = (l: number) => free.some((iv) => iv.lo <= l && iv.hi >= l);
  const excluded = layout.land.plan.exclusions.some((e) => s >= e.s0 && s <= e.s1);
  if (excluded) return [];
  return layout.land.railway.at(s).flatMap((iv: Interval) => [iv.lo, iv.hi].filter((l, i) => near(l + (i === 0 ? -1.5 : 1.5))));
}

/** The fence panels of a chunk, written section by section. */
export interface FenceWriter {
  pos: number[];
  uv: number[];
  idx: number[];
}

export const newFence = (): FenceWriter => ({ pos: [], uv: [], idx: [] });

/** One stretch of fence between s0 and s1: panels into `fence`, posts into `posts` (the buildings' mesh). */
export function fenceSection(layout: CityLayout, s0: number, s1: number, posts: MeshWriter, fence: FenceWriter): void {
  const { frame } = layout.land;
  const { pos, uv, idx } = fence;
  const n = Math.max(1, Math.ceil((s1 - s0) / POST_SPACING_M));
  let prev = edgesAt(layout, s0);
  let sp = s0;
  for (let i = 1; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n;
    const next = edgesAt(layout, s);
    for (const a of prev) {
      // The same edge one step on: the nearest one, if it has not jumped.
      let b: number | undefined;
      for (const e of next) if (Math.abs(e - a) < 6 && (b === undefined || Math.abs(e - a) < Math.abs(b - a))) b = e;
      if (b === undefined) continue;
      const [x0, z0] = frame.point(sp, a);
      const [x1, z1] = frame.point(s, b);
      const len = Math.hypot(x1 - x0, z1 - z0);
      const k = pos.length / 3;
      pos.push(x0, GROUND_Y, z0, x1, GROUND_Y, z1, x1, GROUND_Y + HEIGHT_M, z1, x0, GROUND_Y + HEIGHT_M, z0);
      uv.push(0, 0, len / MESH_TILE_M, 0, len / MESH_TILE_M, HEIGHT_M / MESH_TILE_M, 0, HEIGHT_M / MESH_TILE_M);
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
      const h = POST_M / 2;
      posts.prism([[x0 - h, z0 - h], [x0 + h, z0 - h], [x0 + h, z0 + h], [x0 - h, z0 + h]], GROUND_Y, GROUND_Y + HEIGHT_M + 0.05, POST_COLOUR, GROUND_Y, 0, []);
    }
    prev = next;
    sp = s;
  }
}

export function fenceMesh(fence: FenceWriter, material: MeshStandardMaterial): Mesh {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(fence.pos), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(fence.uv), 2));
  g.setIndex(fence.idx);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const mesh = new Mesh(g, material);
  mesh.name = 'railway-fence';
  mesh.userData.noShadow = true;
  return mesh;
}

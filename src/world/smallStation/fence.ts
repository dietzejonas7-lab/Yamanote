/**
 * Small station kit: green chain-link fence along the back of each platform
 * (on the kerb) and across both platform ends.
 */
import { Group, Mesh, PlaneGeometry, type Matrix4 } from 'three';
import { boxAt, instancedBoxes } from '../kitBoxes.ts';
import { ribbon } from '../ribbon.ts';
import { sweepProfile, type SweepGeometry } from '../sweep.ts';
import { toGeometry } from '../trackChunk.ts';
import { PLATFORM_HEIGHT_M } from '../trackConstants.ts';
import type { TrackPath } from '../trackPath.ts';
import { KERB_RISE_M } from './body.ts';
import { boxU, ORIGIN } from './geom.ts';
import { BAND_M, COPING_M, FENCE_HEIGHT_M, FENCE_POST_SPACING_M, KERB_M, lateralAt, spaced, TACTILE_M, type SmallPlatform } from './layout.ts';
import type { SmallStationMaterials } from './materials.ts';
import { MESH_TILE_M } from './textures.ts';

const POST_M = 0.06;
const RAIL_M = 0.045;
/** The end fences stop short of the tactile strip. */
const END_FENCE_FROM_U = COPING_M + TACTILE_M + BAND_M + 0.3;

export function createSmallPlatformFences(path: TrackPath, platforms: readonly SmallPlatform[], m: SmallStationMaterials): Group {
  const group = new Group();
  group.name = 'small-platform-fences';
  const posts: Matrix4[] = [];
  const rails: SweepGeometry[] = [];
  const top = PLATFORM_HEIGHT_M;
  for (const sp of platforms) {
    const back = sp.width - KERB_M / 2;
    const base = top + KERB_RISE_M;
    const a = sp.platform.s0 + 0.3;
    const b = sp.platform.s1 - 0.3;
    for (const s of spaced(a, b, FENCE_POST_SPACING_M)) {
      posts.push(boxAt(path, s, lateralAt(sp, back), base + FENCE_HEIGHT_M / 2, [POST_M, FENCE_HEIGHT_M, POST_M]));
    }
    for (const y of [base + 0.08, base + FENCE_HEIGHT_M - RAIL_M / 2]) {
      rails.push(sweepProfile(path, a, b, 5, boxU(sp, back - RAIL_M / 2, back + RAIL_M / 2, y - RAIL_M / 2, y + RAIL_M / 2), ORIGIN));
    }
    const l = lateralAt(sp, back);
    const mesh = new Mesh(ribbon(path, a, b, 5, [l, base + 0.06], [l, base + FENCE_HEIGHT_M - 0.02], MESH_TILE_M), m.fenceMesh);
    mesh.customDepthMaterial = m.fenceMeshDepth;
    group.add(mesh);
    // Across the ends: posts at both sides and between, two rails, the mesh.
    const across = back - END_FENCE_FROM_U;
    const mid = lateralAt(sp, (back + END_FENCE_FROM_U) / 2);
    for (const s of [a, b]) {
      for (const u of spaced(END_FENCE_FROM_U, back, FENCE_POST_SPACING_M)) {
        posts.push(boxAt(path, s, lateralAt(sp, u), top + FENCE_HEIGHT_M / 2, [POST_M, FENCE_HEIGHT_M, POST_M]));
      }
      for (const y of [top + 0.08, top + FENCE_HEIGHT_M - RAIL_M / 2]) posts.push(boxAt(path, s, mid, y, [across, RAIL_M, RAIL_M]));
      const plane = new PlaneGeometry(1, 1);
      const uv = plane.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * across) / MESH_TILE_M, (uv.getY(i) * FENCE_HEIGHT_M) / MESH_TILE_M);
      const end = new Mesh(plane, m.fenceMesh);
      end.customDepthMaterial = m.fenceMeshDepth;
      end.matrixAutoUpdate = false;
      end.matrix.copy(boxAt(path, s, mid, top + FENCE_HEIGHT_M / 2, [across, FENCE_HEIGHT_M - 0.06, 1]));
      group.add(end);
    }
  }
  group.add(instancedBoxes(posts, m.fence), new Mesh(toGeometry(rails), m.fence));
  return group;
}

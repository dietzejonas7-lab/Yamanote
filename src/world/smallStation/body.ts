/**
 * Small station kit: the platform body. An edge slab overhangs a recess
 * carried by piers (as on older Japanese side platforms); on top, from the
 * edge inwards, edge stones, the tactile strip, a concrete band, asphalt and a
 * kerb at the back.
 */
import { Group, Mesh, type Matrix4 } from 'three';
import { boxAt, instancedBoxes } from '../kitBoxes.ts';
import { ribbon } from '../ribbon.ts';
import { capProfile, sweepProfile, type Profile, type SweepGeometry } from '../sweep.ts';
import { toGeometry } from '../trackChunk.ts';
import { GROUND_BELOW_RAIL_M, PLATFORM_HEIGHT_M } from '../trackConstants.ts';
import type { TrackPath } from '../trackPath.ts';
import { boxU, ORIGIN, upward } from './geom.ts';
import { BAND_M, COPING_M, KERB_M, lateralAt, PIER_SPACING_M, RECESS_M, SLAB_THICKNESS_M, spaced, TACTILE_M, type SmallPlatform } from './layout.ts';
import type { SmallStationMaterials } from './materials.ts';
import { ASPHALT_TILE_M, COPING_TILE_M, TACTILE_TILE_M } from './textures.ts';

const TOP = PLATFORM_HEIGHT_M;
const BOTTOM = -GROUND_BELOW_RAIL_M - 0.1;
/** Height of the back kerb above the platform surface. */
export const KERB_RISE_M = 0.12;
const PIER_DEPTH_M = 0.35;

/** Swept closed profile with caps at both platform ends. */
function solid(path: TrackPath, s0: number, s1: number, profile: Profile): SweepGeometry[] {
  return [sweepProfile(path, s0, s1, 5, profile, ORIGIN), capProfile(path, s0, profile, -1, ORIGIN), capProfile(path, s1, profile, 1, ORIGIN)];
}

export function createSmallPlatformBody(path: TrackPath, platforms: readonly SmallPlatform[], m: SmallStationMaterials): Group {
  const group = new Group();
  group.name = 'small-platform-bodies';
  const body: SweepGeometry[] = [];
  const kerbs: SweepGeometry[] = [];
  const piers: Matrix4[] = [];
  const layers = { copingTop: [] as Mesh[], tactile: [] as Mesh[], band: [] as Mesh[], asphalt: [] as Mesh[] };
  const bandEnd = COPING_M + TACTILE_M + BAND_M;
  for (const sp of platforms) {
    const { s0, s1 } = sp.platform;
    body.push(...solid(path, s0, s1, boxU(sp, 0, bandEnd, TOP - SLAB_THICKNESS_M, TOP)));
    body.push(...solid(path, s0, s1, boxU(sp, RECESS_M, sp.width, BOTTOM, TOP)));
    kerbs.push(...solid(path, s0, s1, boxU(sp, sp.width - KERB_M, sp.width, TOP - 0.05, TOP + KERB_RISE_M)));
    const pierU = (RECESS_M + 0.1) / 2;
    for (const s of spaced(s0 + 1, s1 - 1, PIER_SPACING_M)) {
      piers.push(boxAt(path, s, lateralAt(sp, pierU), (BOTTOM + TOP - SLAB_THICKNESS_M) / 2, [RECESS_M - 0.1, TOP - SLAB_THICKNESS_M - BOTTOM, PIER_DEPTH_M]));
    }
    const strip = (u0: number, u1: number, tile: number) => {
      const [a, b] = upward(sp, [u0, TOP], [u1, TOP]);
      return new Mesh(ribbon(path, s0, s1, 5, a, b, tile));
    };
    layers.copingTop.push(strip(0, COPING_M, COPING_TILE_M));
    layers.tactile.push(strip(COPING_M, COPING_M + TACTILE_M, TACTILE_TILE_M));
    layers.band.push(strip(COPING_M + TACTILE_M, bandEnd, 1));
    layers.asphalt.push(strip(bandEnd, sp.width - KERB_M, ASPHALT_TILE_M));
  }
  group.add(new Mesh(toGeometry(body), m.body), new Mesh(toGeometry(kerbs), m.coping), instancedBoxes(piers, m.body));
  for (const [key, meshes] of Object.entries(layers) as [keyof typeof layers, Mesh[]][]) {
    for (const mesh of meshes) {
      mesh.material = m[key];
      group.add(mesh);
    }
  }
  return group;
}

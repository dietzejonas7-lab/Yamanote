/**
 * Small station kit: the platform body. An edge slab overhangs a recess
 * carried by piers (as on older Japanese side platforms); on top, from the
 * edge inwards, edge stones, the tactile strip, a concrete band, asphalt and a
 * kerb at the back.
 */
import { Group, Mesh, type Matrix4 } from 'three';
import { boxAt, instancedBoxes } from '../kitBoxes.ts';
import { boxProfile, capProfile, sweepProfile, type Profile, type SweepGeometry } from '../sweep.ts';
import { toGeometry } from '../trackChunk.ts';
import { GROUND_BELOW_RAIL_M, PLATFORM_HEIGHT_M } from '../trackConstants.ts';
import type { TrackPath } from '../trackPath.ts';
import { cutRect, type Rect } from './access.ts';
import { boxU, ORIGIN } from './geom.ts';
import { surface } from './plaza.ts';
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

/** The rectangle of a platform between two distances from its edge. */
function band(sp: SmallPlatform, u0: number, u1: number): Rect {
  const [a, b] = [lateralAt(sp, u0), lateralAt(sp, u1)];
  return { s0: sp.platform.s0, s1: sp.platform.s1, l0: Math.min(a, b), l1: Math.max(a, b) };
}

/** Platform bodies with `holes` (stair shafts) cut out of the core and the surface, tactile `pads` on the surface. */
export function createSmallPlatformBody(path: TrackPath, platforms: readonly SmallPlatform[], holes: readonly Rect[], pads: readonly Rect[], m: SmallStationMaterials): Group {
  const group = new Group();
  group.name = 'small-platform-bodies';
  const body: SweepGeometry[] = [];
  const kerbs: SweepGeometry[] = [];
  const piers: Matrix4[] = [];
  const layers = { copingTop: [] as Rect[][], tactile: [] as Rect[][], band: [] as Rect[][], asphalt: [] as Rect[][] };
  const bandEnd = COPING_M + TACTILE_M + BAND_M;
  for (const sp of platforms) {
    const { s0, s1 } = sp.platform;
    body.push(...solid(path, s0, s1, boxU(sp, 0, bandEnd, TOP - SLAB_THICKNESS_M, TOP)));
    for (const c of cutRect(band(sp, RECESS_M, sp.width), holes)) {
      body.push(...solid(path, c.s0, c.s1, boxProfile((c.l0 + c.l1) / 2, c.l1 - c.l0, TOP, BOTTOM)));
    }
    kerbs.push(...solid(path, s0, s1, boxU(sp, sp.width - KERB_M, sp.width, TOP - 0.05, TOP + KERB_RISE_M)));
    const pierU = (RECESS_M + 0.1) / 2;
    for (const s of spaced(s0 + 1, s1 - 1, PIER_SPACING_M)) {
      piers.push(boxAt(path, s, lateralAt(sp, pierU), (BOTTOM + TOP - SLAB_THICKNESS_M) / 2, [RECESS_M - 0.1, TOP - SLAB_THICKNESS_M - BOTTOM, PIER_DEPTH_M]));
    }
    const strips = (u0: number, u1: number) => cutRect(band(sp, u0, u1), [...holes, ...pads]);
    layers.copingTop.push(strips(0, COPING_M));
    layers.tactile.push(strips(COPING_M, COPING_M + TACTILE_M));
    layers.band.push(strips(COPING_M + TACTILE_M, bandEnd));
    layers.asphalt.push(strips(bandEnd, sp.width - KERB_M));
  }
  const tiles = { copingTop: COPING_TILE_M, tactile: TACTILE_TILE_M, band: 1, asphalt: ASPHALT_TILE_M };
  for (const key of Object.keys(layers) as (keyof typeof layers)[]) group.add(surface(path, layers[key].flat(), TOP, tiles[key], m[key]));
  group.add(surface(path, pads, TOP, TACTILE_TILE_M, m.tactile));
  group.add(new Mesh(toGeometry(body), m.body), new Mesh(toGeometry(kerbs), m.coping), instancedBoxes(piers, m.body));
  return group;
}

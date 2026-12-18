/**
 * Small station kit: old steel canopy of a side platform. Portal frames of two
 * columns either side of the middle, a tie beam with an arch under it, curved
 * knee braces out to the rafters; corrugated gable roof on purlins, gutters at
 * both eaves, fluorescent lights between the frames.
 */
import { Group, Mesh, type BufferGeometry, type Matrix4 } from 'three';
import { boxAt, instancedBoxes } from '../kitBoxes.ts';
import { ribbon } from '../ribbon.ts';
import { sweepProfile, type SweepGeometry } from '../sweep.ts';
import { toGeometry } from '../trackChunk.ts';
import { PLATFORM_HEIGHT_M } from '../trackConstants.ts';
import type { TrackPath } from '../trackPath.ts';
import { bezier, boxU, member, mergedMesh, ORIGIN, upward, type UPoint } from './geom.ts';
import { COLUMN_HALF_GAP_M, EAVE_HEIGHT_M, EAVE_OVERHANG_M, lateralAt, RIDGE_HEIGHT_M, smallCanopy, type SmallPlatform } from './layout.ts';
import type { SmallStationMaterials } from './materials.ts';
import { ROOF_TILE_M } from './textures.ts';

const TOP = PLATFORM_HEIGHT_M;
// PLACEHOLDER(small-station): member sizes read off the mod pictures by eye.
const COLUMN_M = 0.2;
const PURLIN_M = 0.1;
const RAFTER_M = 0.22;
const TIE_Y = TOP + 3.0;
const BRACE_FROM_Y = TOP + 2.35;
const BRACE_REACH_M = 1.5;
const LAMP_LENGTH_M = 1.25;

export function createSmallPlatformCanopies(path: TrackPath, platforms: readonly SmallPlatform[], m: SmallStationMaterials): Group {
  const group = new Group();
  group.name = 'small-platform-canopies';
  const frame: Matrix4[] = [];
  const black: Matrix4[] = [];
  const lamps: Matrix4[] = [];
  const housings: Matrix4[] = [];
  const purlins: SweepGeometry[] = [];
  const gutters: SweepGeometry[] = [];
  const roofs: BufferGeometry[] = [];
  for (const sp of platforms) {
    const c = sp.width / 2;
    const run = c + EAVE_OVERHANG_M;
    const roofY = (u: number) => TOP + RIDGE_HEIGHT_M - ((RIDGE_HEIGHT_M - EAVE_HEIGHT_M) * Math.abs(u - c)) / run;
    const rafterY = (u: number) => roofY(u) - PURLIN_M - RAFTER_M / 2;
    const under = (u: number) => roofY(u) - PURLIN_M - RAFTER_M;
    const eaves = [-EAVE_OVERHANG_M, sp.width + EAVE_OVERHANG_M];
    const columns = [c - COLUMN_HALF_GAP_M, c + COLUMN_HALF_GAP_M];
    const canopy = smallCanopy(sp.platform);
    for (const s of canopy.frames) {
      for (const e of eaves) frame.push(member(path, s, sp, [c, rafterY(c)], [e, rafterY(e)], RAFTER_M, 0.12));
      for (const u of columns) {
        const out = u < c ? -1 : 1;
        const lat = lateralAt(sp, u);
        frame.push(boxAt(path, s, lat, (TOP + under(u)) / 2, [COLUMN_M, under(u) - TOP, COLUMN_M]));
        black.push(boxAt(path, s, lat, TOP + 0.2, [0.26, 0.4, 0.26]), boxAt(path, s, lat, TOP + 0.015, [0.4, 0.03, 0.4]));
        black.push(boxAt(path, s, lat, TOP + 2.0, [0.22, 0.06, 0.22]));
        // Knee brace curving out to the rafter, arch half under the tie beam.
        const end = u + out * BRACE_REACH_M;
        const curves: UPoint[][] = [
          bezier([u, BRACE_FROM_Y], [u, under(end)], [end, under(end) + 0.05], 5),
          bezier([u, TIE_Y - 0.55], [u, TIE_Y - 0.09], [c, TIE_Y - 0.09], 4),
        ];
        for (const pts of curves) for (let i = 1; i < pts.length; i++) frame.push(member(path, s, sp, pts[i - 1]!, pts[i]!, 0.1, 0.1));
      }
      frame.push(member(path, s, sp, [columns[0]! - 0.3, TIE_Y], [columns[1]! + 0.3, TIE_Y], 0.18, 0.12));
    }
    // Lights hang under the ridge in the middle of each bay.
    canopy.frames.slice(1).forEach((s1, i) => {
      const s = (canopy.frames[i]! + s1) / 2;
      const lat = lateralAt(sp, c);
      housings.push(boxAt(path, s, lat, TIE_Y, [0.18, 0.08, LAMP_LENGTH_M]));
      for (const d of [-0.4, 0.4]) housings.push(boxAt(path, s + d, lat, (TIE_Y + under(c)) / 2, [0.015, under(c) - TIE_Y, 0.015]));
      lamps.push(boxAt(path, s, lat, TIE_Y - 0.06, [0.06, 0.04, LAMP_LENGTH_M - 0.05]));
    });
    const { s0, s1 } = canopy;
    for (const e of eaves) {
      const [a, b] = upward(sp, [e, roofY(e)], [c, roofY(c)]);
      roofs.push(ribbon(path, s0, s1, 5, a, b, ROOF_TILE_M));
      gutters.push(sweepProfile(path, s0, s1, 5, boxU(sp, e - 0.08, e + 0.08, roofY(e) - 0.14, roofY(e) + 0.03), ORIGIN));
    }
    gutters.push(sweepProfile(path, s0, s1, 5, boxU(sp, c - 0.1, c + 0.1, roofY(c) - 0.02, roofY(c) + 0.07), ORIGIN));
    for (const u of [-0.2, 0.9, 2.0, c - 0.35, c + 0.35, sp.width - 2.0, sp.width - 0.9, sp.width + 0.2]) {
      const y = roofY(u) - 0.005;
      purlins.push(sweepProfile(path, s0, s1, 5, boxU(sp, u - 0.04, u + 0.04, y - PURLIN_M, y), ORIGIN));
    }
  }
  group.add(instancedBoxes(frame, m.frame), instancedBoxes(black, m.black), instancedBoxes(housings, m.gutter), instancedBoxes(lamps, m.lamp));
  group.add(new Mesh(toGeometry(purlins), m.frame), new Mesh(toGeometry(gutters), m.gutter), mergedMesh(roofs, m.roof));
  return group;
}

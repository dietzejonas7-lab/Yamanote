/**
 * Small station kit: the underpass below the tracks and the stair shafts down
 * into it (from the platforms: walled in by a parapet, open at the entry, a
 * header over the underpass opening; from the plaza: granite walls).
 */
import { Group, type Matrix4 } from 'three';
import { boxAt, instancedBoxes } from '../kitBoxes.ts';
import type { TrackPath } from '../trackPath.ts';
import {
  SHAFT_WALL_M,
  STAIR_INNER_M,
  TOP_LANDING_M,
  TREAD_M,
  UNDERPASS_FLOOR_M,
  UNDERPASS_HEIGHT_M,
  UNDERPASS_WIDTH_M,
  type Flight,
  type Underpass,
} from './access.ts';
import type { SmallStationMaterials } from './materials.ts';

const F = UNDERPASS_FLOOR_M;
const CEILING = F + UNDERPASS_HEIGHT_M;
const SLAB_M = 0.3;
const W = SHAFT_WALL_M;
const HALF = STAIR_INNER_M / 2;
// PLACEHOLDER(small-station-access): parapet and handrail heights.
export const PLATFORM_PARAPET_M = 1.1;
export const PLAZA_PARAPET_M = 0.9;
const HEADER_ABOVE_PARAPET_M = 0.35;
const HANDRAIL_M = 0.85;
const LAMP_SPACING_M = 4;

interface Parts {
  shaft: Matrix4[];
  granite: Matrix4[];
  step: Matrix4[];
  rail: Matrix4[];
  wall: Matrix4[];
  floor: Matrix4[];
  lamp: Matrix4[];
}

/** Box over s a..b (either order), lateral l0..l1, height y0..y1. */
export function span(path: TrackPath, a: number, b: number, l0: number, l1: number, y0: number, y1: number): Matrix4 {
  return boxAt(path, (a + b) / 2, (l0 + l1) / 2, (y0 + y1) / 2, [Math.abs(l1 - l0), y1 - y0, Math.abs(b - a)]);
}

function addFlight(path: TrackPath, f: Flight, out: Parts) {
  const at = (u: number) => f.entry + f.down * u; // u: metres from the entry
  const len = Math.abs(f.end - f.entry);
  const plaza = f.where === 'plaza';
  const walls = plaza ? out.granite : out.shaft;
  const parapet = f.top + (plaza ? PLAZA_PARAPET_M : PLATFORM_PARAPET_M);
  const [l, r] = [f.centre + HALF, f.centre - HALF];
  walls.push(span(path, at(0), at(len), l, l + W, F - SLAB_M, parapet), span(path, at(0), at(len), r - W, r, F - SLAB_M, parapet));
  // Header over the opening into the underpass; the shaft closed under the top landing.
  walls.push(span(path, at(len - W), at(len), r, l, CEILING, parapet + (plaza ? 0 : HEADER_ABOVE_PARAPET_M)));
  walls.push(span(path, at(0), at(W), r, l, F - SLAB_M, f.top - 0.35));
  out.step.push(span(path, at(0), at(TOP_LANDING_M), r, l, f.top - 0.35, f.top));
  for (let k = 1; k <= f.steps; k++) {
    const u0 = TOP_LANDING_M + (k - 1) * TREAD_M;
    const y = f.top - k * f.riser;
    out.step.push(span(path, at(u0), at(u0 + TREAD_M), r, l, y - 0.35, y));
  }
  const run = f.steps * TREAD_M;
  out.floor.push(span(path, at(TOP_LANDING_M + run), at(len), r, l, F - SLAB_M, F));
  // Handrails on both walls along the line of the step edges.
  const drop = f.top - F;
  const u = TOP_LANDING_M + run / 2;
  for (const lat of [l - 0.06, r + 0.06]) {
    out.rail.push(boxAt(path, at(u), lat, (f.top + F) / 2 + HANDRAIL_M, [0.05, 0.05, Math.hypot(run, drop)], 0, f.down * Math.atan2(drop, run)));
  }
}

function addCorridor(path: TrackPath, u: Underpass, out: Parts) {
  const a = u.s - UNDERPASS_WIDTH_M / 2;
  const b = u.s + UNDERPASS_WIDTH_M / 2;
  out.floor.push(span(path, a - W, b + W, u.from - W, u.to + W, F - SLAB_M, F));
  out.wall.push(span(path, a - W, b + W, u.from - W, u.to + W, CEILING, CEILING + SLAB_M));
  out.wall.push(span(path, a, b, u.from - W, u.from, F, CEILING), span(path, a, b, u.to, u.to + W, F, CEILING));
  for (const side of [-1, 1]) {
    const [s0, s1] = side < 0 ? [a - W, a] : [b, b + W];
    const gaps = u.flights.filter((f) => Math.sign(f.end - u.s) === side).map((f) => [f.centre - HALF, f.centre + HALF] as const);
    const edges = [u.from, ...gaps.flat().sort((x, y) => x - y), u.to];
    for (let i = 0; i + 1 < edges.length; i += 2) {
      if (edges[i + 1]! > edges[i]!) out.wall.push(span(path, s0, s1, edges[i]!, edges[i + 1]!, F, CEILING));
    }
  }
  for (let l = u.from + 1; l < u.to - 0.5; l += LAMP_SPACING_M) out.lamp.push(span(path, u.s - 0.08, u.s + 0.08, l, l + 1.2, CEILING - 0.04, CEILING));
}

export function createUnderpass(path: TrackPath, underpass: Underpass, m: SmallStationMaterials): Group {
  const group = new Group();
  group.name = 'small-station-underpass';
  const parts: Parts = { shaft: [], granite: [], step: [], rail: [], wall: [], floor: [], lamp: [] };
  for (const f of underpass.flights) addFlight(path, f, parts);
  addCorridor(path, underpass, parts);
  group.add(
    instancedBoxes(parts.shaft, m.shaft),
    instancedBoxes(parts.granite, m.granite),
    instancedBoxes(parts.step, m.step),
    instancedBoxes(parts.rail, m.handrail),
    instancedBoxes(parts.wall, m.tileWall),
    instancedBoxes(parts.floor, m.tileFloor),
    instancedBoxes(parts.lamp, m.lamp),
  );
  return group;
}

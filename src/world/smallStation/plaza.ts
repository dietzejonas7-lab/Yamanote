/**
 * Small station kit: the tiled plaza at ground level behind the first
 * platform, with a shelter over each of its two stairs (posts, flat roof,
 * glass above the granite walls) and tactile pads in front of every stair.
 */
import { Group, Mesh, type Matrix4 } from 'three';
import { instancedBoxes } from '../kitBoxes.ts';
import { ribbon } from '../ribbon.ts';
import { boxProfile, capProfile, sweepProfile, type SweepGeometry } from '../sweep.ts';
import { toGeometry } from '../trackChunk.ts';
import { GROUND_BELOW_RAIL_M } from '../trackConstants.ts';
import type { TrackPath } from '../trackPath.ts';
import { cutRect, PLAZA_TOP_M, SHAFT_HALF_M, shaftRect, STAIR_INNER_M, type Flight, type Rect, type Underpass } from './access.ts';
import { mergedMesh, ORIGIN } from './geom.ts';
import type { SmallStationMaterials } from './materials.ts';
import { PLAZA_TILE_M, TACTILE_TILE_M } from './textures.ts';
import { PLAZA_PARAPET_M, span } from './underpass.ts';

// PLACEHOLDER(small-station-access): shelter sizes by eye from the mod pictures.
export const SHELTER_ROOF_M = 2.7;
const ROOF_OVERHANG_M = 0.4;
const GLASS_TOP_M = 2.2;
const PAD_GAP_M = 0.3;
const PAD_DEPTH_M = 0.6;

/** Tactile pad in front of the entry of a stair. */
export function padRect(f: Flight): Rect {
  const a = f.entry - f.down * PAD_GAP_M;
  const b = f.entry - f.down * (PAD_GAP_M + PAD_DEPTH_M);
  return { s0: Math.min(a, b), s1: Math.max(a, b), l0: f.centre - STAIR_INNER_M / 2, l1: f.centre + STAIR_INNER_M / 2 };
}

/** Flat textured pieces of a surface at height y, as one mesh. */
export function surface(path: TrackPath, rects: readonly Rect[], y: number, tile: number, material: SmallStationMaterials['paving']): Mesh {
  return mergedMesh(rects.map((c) => ribbon(path, c.s0, c.s1, 5, [c.l1, y], [c.l0, y], tile)), material);
}

function shelter(path: TrackPath, f: Flight, posts: Matrix4[], roofs: Matrix4[], glass: Matrix4[], rails: Matrix4[]) {
  const roof = f.top + SHELTER_ROOF_M;
  const [l, r] = [f.centre + SHAFT_HALF_M, f.centre - SHAFT_HALF_M];
  for (const s of [f.entry, f.end]) {
    for (const lat of [l + 0.06, r - 0.06]) posts.push(span(path, s - 0.04, s + 0.04, lat - 0.04, lat + 0.04, f.top, roof));
  }
  roofs.push(span(path, f.entry - f.down * ROOF_OVERHANG_M, f.end + f.down * ROOF_OVERHANG_M, r - ROOF_OVERHANG_M, l + ROOF_OVERHANG_M, roof, roof + 0.12));
  const g0 = f.top + PLAZA_PARAPET_M;
  const g1 = f.top + GLASS_TOP_M;
  for (const lat of [l - 0.075, r + 0.075]) {
    glass.push(span(path, f.entry, f.end, lat - 0.01, lat + 0.01, g0, g1));
    rails.push(span(path, f.entry, f.end, lat - 0.03, lat + 0.03, g1, g1 + 0.05));
  }
  glass.push(span(path, f.end - 0.085, f.end - 0.065, r, l, g0, g1));
}

export function createPlaza(path: TrackPath, u: Underpass, m: SmallStationMaterials): Group {
  const group = new Group();
  group.name = 'small-station-plaza';
  const p = u.plaza;
  const flights = u.flights.filter((f) => f.where === 'plaza');
  const shafts = flights.map(shaftRect);
  const pads = flights.map(padRect);
  const area: Rect = { s0: p.s0, s1: p.s1, l0: Math.min(p.inner, p.outer), l1: Math.max(p.inner, p.outer) };
  const slab: SweepGeometry[] = [];
  const bottom = -GROUND_BELOW_RAIL_M - 0.15;
  for (const c of cutRect(area, shafts)) {
    const profile = boxProfile((c.l0 + c.l1) / 2, c.l1 - c.l0, PLAZA_TOP_M, bottom);
    slab.push(sweepProfile(path, c.s0, c.s1, 5, profile, ORIGIN), capProfile(path, c.s0, profile, -1, ORIGIN), capProfile(path, c.s1, profile, 1, ORIGIN));
  }
  // Kerb along the outer side.
  const kerb = boxProfile(p.outer - p.out * 0.1, 0.2, PLAZA_TOP_M + 0.03, bottom);
  slab.push(sweepProfile(path, p.s0, p.s1, 5, kerb, ORIGIN), capProfile(path, p.s0, kerb, -1, ORIGIN), capProfile(path, p.s1, kerb, 1, ORIGIN));
  group.add(new Mesh(toGeometry(slab), m.body));
  group.add(surface(path, cutRect(area, [...shafts, ...pads]), PLAZA_TOP_M, PLAZA_TILE_M, m.paving));
  group.add(surface(path, pads, PLAZA_TOP_M, TACTILE_TILE_M, m.tactile));
  const posts: Matrix4[] = [];
  const roofs: Matrix4[] = [];
  const glass: Matrix4[] = [];
  const rails: Matrix4[] = [];
  for (const f of flights) shelter(path, f, posts, roofs, glass, rails);
  group.add(instancedBoxes(posts, m.post), instancedBoxes(roofs, m.gutter), instancedBoxes(glass, m.glass), instancedBoxes(rails, m.post));
  return group;
}

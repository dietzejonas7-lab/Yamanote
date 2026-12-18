/**
 * Side walls of the 209-500 body (src/sim/s209Side.ts): stainless with the
 * Musashino stripes. Below the windows the wall follows the narrowing of the
 * lower body, lofted along the car in colour bands (maroon, white line,
 * orange), so the stripes are part of the wall, not laid on it; above, a
 * flat wall with the window holes and the orange top stripe. Doors are
 * stainless leaves with windows in recesses; the crew door on cab cars.
 */
import { BoxGeometry, type BufferGeometry } from 'three';
import {
  S209_CREW_DOOR_M,
  S209_CREW_WINDOW_M,
  S209_DOOR_HEIGHT_M,
  S209_DOOR_LEAVES_WIDTH_M,
  S209_DOOR_WINDOW_OFFSET_M,
  S209_DOOR_WINDOW_WIDTH_M,
  S209_FLOOR_HEIGHT_M,
  S209_GUTTER_PROUD_M,
  S209_ORANGE_M,
  S209_SIDE_DISPLAY_M,
  S209_TOP_STRIPE_M,
  S209_WINDOW_BOTTOM_M,
  S209_WINDOW_CORNER_M,
  S209_WINDOW_TOP_M,
} from '../../../src/sim/s209.ts';
import type { S209Side } from '../../../src/sim/s209Side.ts';
import { cap, loft, roundedRect } from '../loft.ts';
import type { MaterialName } from '../materials.ts';
import type { Parts } from '../parts.ts';
import type { BodySection, Pt } from '../profile.ts';
import { grow, reveal, sideFlat, subdivide, type Side } from '../side.ts';
import { frameRing } from '../sideDetails.ts';
import { boxFromTo } from '../shapes.ts';
import { lowerBand, sideWithCuts } from './section.ts';

/** Modelling choices (not measured). */
const GLASS_DEPTH_M = 0.025;
const DOOR_DEPTH_M = 0.03;
const LEAF_GLASS_DEPTH_M = 0.012;
const CREW_DOOR_DEPTH_M = 0.015;
/** Visible gap between the crew door leaf and its opening. */
const CREW_DOOR_GAP_M = 0.008;
const CUT_CORNER_M = 0.04;
const MULLION_WIDTH_M = 0.04;
const RUBBER_M = { width: 0.018, proud: 0.004 };

/** Opening from z0 to z1 and bottom to top, rounded at the top. */
interface Cut {
  z0: number;
  z1: number;
  bottom: number;
  top: number;
}

function topCorners(c: Cut): Pt[] {
  const r = CUT_CORNER_M;
  const pts: Pt[] = [];
  for (let i = 0; i <= 4; i++) {
    const a = Math.PI - (Math.PI / 2) * (i / 4);
    pts.push([c.z0 + r + r * Math.cos(a), c.top - r + r * Math.sin(a)]);
  }
  for (let i = 0; i <= 4; i++) {
    const a = Math.PI / 2 - (Math.PI / 2) * (i / 4);
    pts.push([c.z1 - r + r * Math.cos(a), c.top - r + r * Math.sin(a)]);
  }
  return pts;
}

/** Surface along z from z0 to z1 through the side profile `pts` (+x side, ascending). */
function along(pts: Pt[], side: Side, z0: number, z1: number, inward = 0): BufferGeometry {
  const ring = pts.map(([x, y]): Pt => [side * (x - inward), y]);
  const oriented = side > 0 ? ring : ring.reverse();
  return loft([{ pts: oriented, z: z0 }, { pts: oriented, z: z1 }], false);
}

/** Lower wall from y0 to y1 between z0 and z1 (`inward` behind the body side), split into its colour bands. */
function lowerWall(parts: Parts, s: BodySection, side: Side, z0: number, z1: number, y0: number, y1: number, inward = 0): void {
  const pts = sideWithCuts(s, y0, y1);
  let start = 0;
  for (let i = 1; i < pts.length; i++) {
    const m = lowerBand((pts[i - 1]![1] + pts[i]![1]) / 2);
    const next = i + 1 < pts.length ? lowerBand((pts[i]![1] + pts[i + 1]![1]) / 2) : null;
    if (next === m) continue;
    parts.add(m, along(pts.slice(start, i + 1), side, z0, z1, inward), m === 'stainless' ? 'body' : m);
    start = i;
  }
}

/** Recessed glass behind `hole` in a surface at |x| = x. */
function glazing(parts: Parts, hole: Pt[], side: Side, x: number, depth: number): void {
  parts.add('black', reveal(hole, side, x, depth), 'black');
  parts.add('glass', sideFlat(grow(hole, 0.02), side, x - depth), 'glass');
}

/** Panel inside a cut at depth `inward`: flat above the narrowing, curved below. */
function panel(parts: Parts, s: BodySection, side: Side, c: Cut, inward: number, holes: Pt[][], mesh: string): void {
  const t = s.taperTop;
  parts.add('stainless', sideFlat([[c.z0, t], ...topCorners(c), [c.z1, t]], side, s.halfWidth - inward, holes), mesh);
  parts.add('stainless', along(s.side(c.bottom, t, 6), side, c.z0, c.z1, inward), mesh);
}

/** Passenger door: two plain stainless leaves with windows, rubber seal between them. */
function door(parts: Parts, s: BodySection, c: Cut, side: Side): void {
  const outline = subdivide([[c.z0, c.bottom], ...topCorners(c), [c.z1, c.bottom]], 0.1);
  parts.add('stainless', reveal(outline, side, s.sideX, DOOR_DEPTH_M), 'body');
  const zc = (c.z0 + c.z1) / 2;
  const x = s.halfWidth - DOOR_DEPTH_M;
  for (const dir of [-1, 1]) {
    const wc = zc + dir * S209_DOOR_WINDOW_OFFSET_M;
    const win = roundedRect(wc, (S209_WINDOW_BOTTOM_M + S209_WINDOW_TOP_M) / 2, S209_DOOR_WINDOW_WIDTH_M, S209_WINDOW_TOP_M - S209_WINDOW_BOTTOM_M, S209_WINDOW_CORNER_M);
    const half = (c.z1 - c.z0) / 2 + 0.02;
    const leaf: Cut = { z0: Math.min(zc, zc + dir * half), z1: Math.max(zc, zc + dir * half), bottom: c.bottom, top: c.top + 0.02 };
    panel(parts, s, side, leaf, DOOR_DEPTH_M, [win], 'doorLeaves');
    glazing(parts, win, side, x, LEAF_GLASS_DEPTH_M);
  }
  const t = s.taperTop;
  const seal = new BoxGeometry(0.012, c.top - t, 0.02);
  seal.translate(side * (x + 0.006), (t + c.top) / 2, zc);
  parts.add('rubber', seal, 'rubber');
  parts.add('rubber', along(s.side(c.bottom, t, 6), side, zc - 0.01, zc + 0.01, DOOR_DEPTH_M - 0.012), 'rubber');
}

/**
 * Crew door: stainless leaf with a window, the side stripes running across
 * it (mod), a dark gap round it; grab handle in front of it.
 */
function crewDoor(parts: Parts, s: BodySection, c: Cut, side: Side): void {
  const outline = subdivide([[c.z0, c.bottom], ...topCorners(c), [c.z1, c.bottom]], 0.1);
  parts.add('black', reveal(outline, side, s.sideX, CREW_DOOR_DEPTH_M), 'black');
  const w = S209_CREW_WINDOW_M;
  const win = roundedRect((c.z0 + c.z1) / 2, (w.bottom + w.top) / 2, w.width, w.top - w.bottom, 0.04);
  const g = CREW_DOOR_GAP_M;
  const leaf: Cut = { z0: c.z0 + g, z1: c.z1 - g, bottom: c.bottom + g, top: c.top - g };
  const yBand = S209_ORANGE_M[1];
  parts.add('stainless', sideFlat([[leaf.z0, yBand], ...topCorners(leaf), [leaf.z1, yBand]], side, s.halfWidth - CREW_DOOR_DEPTH_M, [win]), 'body');
  lowerWall(parts, s, side, leaf.z0, leaf.z1, leaf.bottom, yBand, CREW_DOOR_DEPTH_M);
  glazing(parts, win, side, s.halfWidth - CREW_DOOR_DEPTH_M, GLASS_DEPTH_M - CREW_DOOR_DEPTH_M);
  const x = side * (s.halfWidth + 0.045);
  const z = c.z1 + 0.07;
  parts.add('stainless', boxFromTo(x - 0.011, 1.45, z - 0.011, x + 0.011, 2.55, z + 0.011), 'frames');
  for (const y of [1.5, 2.5]) {
    const x0 = side * s.halfWidth;
    parts.add('stainless', boxFromTo(Math.min(x0, x), y - 0.01, z - 0.01, Math.max(x0, x), y + 0.01, z + 0.01), 'frames');
  }
}

/** Window: hole, recessed glass, rubber ring, and the mullion of the lowering panel. */
function windowAt(parts: Parts, s: BodySection, win: Pt[], mullion: number | undefined, side: Side): void {
  glazing(parts, win, side, s.halfWidth, GLASS_DEPTH_M);
  parts.add('rubber', frameRing(win, side, s.halfWidth, RUBBER_M.width, RUBBER_M.proud), 'rubber');
  if (mullion === undefined) return;
  const [xa, xb] = [side * (s.halfWidth - GLASS_DEPTH_M), side * (s.halfWidth - 0.004)];
  const m = MULLION_WIDTH_M / 2;
  parts.add('black', boxFromTo(Math.min(xa, xb), S209_WINDOW_BOTTOM_M, mullion - m, Math.max(xa, xb), S209_WINDOW_TOP_M, mullion + m), 'black');
}

/** Flat wall from y0 to y1 between z0 and z1 in one material, notched by `cuts` reaching above y0. */
function flatBand(parts: Parts, s: BodySection, side: Side, z0: number, z1: number, y0: number, y1: number, cuts: Cut[], holes: Pt[][], material: MaterialName): void {
  const wall: Pt[] = [[z0, y0]];
  for (const c of cuts) if (c.top > y0) wall.push([c.z0, y0], ...topCorners(c), [c.z1, y0]);
  wall.push([z1, y0], [z1, y1], [z0, y1]);
  parts.add(material, sideFlat(wall, side, s.halfWidth, holes), material === 'stainless' ? 'body' : material);
}

/**
 * Both side walls from z0 to z1 (model z), the rear body end at zRear (u = 0),
 * with the openings of `layout`, the gutter and the underside.
 */
export function addS209Sides(parts: Parts, s: BodySection, z0: number, z1: number, zRear: number, layout: S209Side): void {
  const zOf = (u: number) => zRear + u;
  const half = S209_DOOR_LEAVES_WIDTH_M / 2;
  const doors: Cut[] = layout.doors.map((u) => ({ z0: zOf(u) - half, z1: zOf(u) + half, bottom: S209_FLOOR_HEIGHT_M, top: S209_FLOOR_HEIGHT_M + S209_DOOR_HEIGHT_M }));
  const crew: Cut | undefined = layout.crewDoor && { z0: zOf(layout.crewDoor[0]), z1: zOf(layout.crewDoor[1]), bottom: S209_CREW_DOOR_M[0], top: S209_CREW_DOOR_M[1] };
  const cuts = [...doors, ...(crew ? [crew] : [])].sort((a, b) => a.z0 - b.z0);
  const windows = layout.windows.map((w) => ({
    hole: roundedRect(zOf((w.u0 + w.u1) / 2), (S209_WINDOW_BOTTOM_M + S209_WINDOW_TOP_M) / 2, w.u1 - w.u0, S209_WINDOW_TOP_M - S209_WINDOW_BOTTOM_M, S209_WINDOW_CORNER_M),
    mullion: w.mullion === undefined ? undefined : zOf(w.mullion),
  }));
  const yBand = S209_ORANGE_M[1];
  const [t0, t1] = S209_TOP_STRIPE_M;
  for (const side of [1, -1] as Side[]) {
    let z = z0;
    for (const c of cuts) {
      lowerWall(parts, s, side, z, c.z0, s.bottom, yBand);
      parts.add('stainless', along(s.side(s.bottom, c.bottom, 2), side, c.z0, c.z1), 'body');
      z = c.z1;
    }
    lowerWall(parts, s, side, z, z1, s.bottom, yBand);
    flatBand(parts, s, side, z0, z1, yBand, t0, cuts, windows.map((w) => w.hole), 'stainless');
    flatBand(parts, s, side, z0, z1, t0, t1, [], [], 's209Orange');
    flatBand(parts, s, side, z0, z1, t1, s.sideTop, [], [], 'stainless');
    for (const w of windows) windowAt(parts, s, w.hole, w.mullion, side);
    for (const c of doors) door(parts, s, c, side);
    if (crew) crewDoor(parts, s, crew, side);
    // Gutter along the roof edge (全幅 over the gutters 2,966 mm).
    const xg = side * (s.halfWidth + S209_GUTTER_PROUD_M);
    const xi = side * (s.halfWidth - 0.01);
    parts.add('stainless', boxFromTo(Math.min(xg, xi), s.sideTop - 0.035, z0 + 0.02, Math.max(xg, xi), s.sideTop - 0.005, z1 - 0.02), 'frames');
    // Side destination display in the top stripe.
    const [dw, d0, d1] = S209_SIDE_DISPLAY_M;
    const zd = zOf(layout.display);
    const xd = side * (s.halfWidth + 0.012);
    parts.add('led', boxFromTo(Math.min(xd, side * s.halfWidth - side * 0.01), d0, zd - dw / 2, Math.max(xd, side * s.halfWidth - side * 0.01), d1, zd + dw / 2), 'led');
  }
  const xb = s.sideX(s.bottom);
  const under = cap(
    [
      [-xb, z0],
      [xb, z0],
      [xb, z1],
      [-xb, z1],
    ],
    0,
    1,
  );
  under.rotateX(Math.PI / 2);
  under.translate(0, s.bottom, 0);
  parts.add('underfloor', under, 'underfloor');
}

/**
 * Side walls of the E235 body: flat above the narrowing of the lower body,
 * lofted along the car below it. Windows are holes in the flat part;
 * passenger doors and the crew door reach down into the narrowing, so the
 * wall is notched for them and their lower parts follow the curve.
 */
import { BoxGeometry, type BufferGeometry } from 'three';
import {
  DOOR_HEIGHT_M,
  DOOR_LEAVES_WIDTH_M,
  DOOR_PANEL_BOTTOM_M,
  DOOR_PANEL_TOP_M,
  DOOR_WINDOW_BOTTOM_M,
  DOOR_WINDOW_OFFSET_M,
  DOOR_WINDOW_TOP_M,
  DOOR_WINDOW_WIDTH_M,
  FLOOR_HEIGHT_M,
} from '../../src/sim/e235Body.ts';
import { cap, loft, roundedRect } from './loft.ts';
import type { Parts } from './parts.ts';
import type { BodySection, Pt } from './profile.ts';
import { grow, reveal, sideFlat, subdivide, type Side } from './side.ts';
import { addCrewRails, addDoorFrame, addWindowDetails } from './sideDetails.ts';
import { doorLeafMesh } from '../../src/train/doorNodes.ts';

/** Modelling choices for the recesses (not measured). */
export const GLASS_DEPTH_M = 0.025;
const DOOR_DEPTH_M = 0.03;
const LEAF_GLASS_DEPTH_M = 0.012;
const CREW_DOOR_DEPTH_M = 0.012;
const OVERLAY_M = 0.004;
const CUT_CORNER_M = 0.03;

export interface SideOpenings {
  windows: Pt[][];
  /** Door centres (model z). */
  doors: number[];
  /** Crew door: outline of the door and of its window. */
  crewDoor?: { door: Pt[]; window: Pt[] };
  /** The cab side window (one of `windows`), split near its front. */
  cabWindow?: Pt[];
  /** All windows see-through (the car has its rooms inside: passenger room, cab). */
  seeThrough?: boolean;
}

/** Door opening from z0 to z1 (z0 < z1), rounded at the top. */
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

/** Outline of a cut from `bottom` up, clockwise, sides subdivided to follow the narrowing. */
function cutOutline(c: Cut, bottom = c.bottom): Pt[] {
  return subdivide([[c.z0, bottom], ...topCorners(c), [c.z1, bottom]], 0.1);
}

/** Surface along z from z0 to z1 through the side wall profile `pts` (+x side, ascending). */
function along(pts: Pt[], side: Side, z0: number, z1: number, inward = 0): BufferGeometry {
  const ring = pts.map(([x, y]): Pt => [side * (x - inward), y]);
  const oriented = side > 0 ? ring : ring.reverse();
  return loft([{ pts: oriented, z: z0 }, { pts: oriented, z: z1 }], false);
}

/** Panel at depth `inward` behind the wall from y0 to y1: flat above the narrowing, curved below. */
function panel(parts: Parts, s: BodySection, side: Side, c: Cut, inward: number, holes: Pt[][], material: 'green' | 'stainless', mesh: string): void {
  const t = s.taperTop;
  const flat: Pt[] = [[c.z0, t], ...topCorners(c), [c.z1, t]];
  parts.add(material, sideFlat(flat, side, s.halfWidth - inward, holes), mesh);
  parts.add(material, along(s.side(c.bottom, t, 6), side, c.z0, c.z1, inward), mesh);
}

/** Recessed glass with its reveal, behind a hole in a surface at |x| = x. */
function glazing(parts: Parts, hole: Pt[], side: Side, x: number, depth: number, clear = false, mesh = (role: string) => role): void {
  parts.add('black', reveal(hole, side, x, depth), mesh('black'));
  const glass = clear ? 'window' : 'glass';
  parts.add(glass, sideFlat(grow(hole, 0.02), side, x - depth), mesh(glass));
}

/**
 * Passenger door: green leaves with windows, rubber seal, green panel above.
 * Each leaf goes into the meshes of its side and opening direction
 * (src/train/doorNodes.ts), so the game can slide it open.
 */
function door(parts: Parts, s: BodySection, c: Cut, side: Side, clear: boolean): void {
  parts.add('stainless', reveal(cutOutline(c), side, s.sideX, DOOR_DEPTH_M), 'body');
  const zc = (c.z0 + c.z1) / 2;
  const half = DOOR_LEAVES_WIDTH_M / 2 + 0.02;
  const x = s.halfWidth - DOOR_DEPTH_M;
  for (const dir of [-1, 1]) {
    const wc = zc + dir * DOOR_WINDOW_OFFSET_M;
    const win = roundedRect(wc, (DOOR_WINDOW_BOTTOM_M + DOOR_WINDOW_TOP_M) / 2, DOOR_WINDOW_WIDTH_M, DOOR_WINDOW_TOP_M - DOOR_WINDOW_BOTTOM_M, 0.04);
    const leaf: Cut = { z0: Math.min(zc, zc + dir * half), z1: Math.max(zc, zc + dir * half), bottom: c.bottom, top: c.top + 0.02 };
    const mesh = (role: string) => doorLeafMesh(side, dir as Side, role);
    panel(parts, s, side, leaf, DOOR_DEPTH_M, [win], 'green', mesh('green'));
    glazing(parts, win, side, x, LEAF_GLASS_DEPTH_M, clear, mesh);
  }
  // The seal on the meeting edges travels with the forward leaf.
  const t = s.taperTop;
  const seal = new BoxGeometry(0.012, c.top - t, 0.02);
  seal.translate(side * (x + 0.006), (t + c.top) / 2, zc);
  parts.add('rubber', seal, doorLeafMesh(side, 1, 'rubber'));
  parts.add('rubber', along(s.side(c.bottom, t, 6), side, zc - 0.01, zc + 0.01, DOOR_DEPTH_M - 0.012), doorLeafMesh(side, 1, 'rubber'));
  const panelTop = Math.min(DOOR_PANEL_TOP_M, s.sideTop - 0.005);
  const over = roundedRect(zc, (DOOR_PANEL_BOTTOM_M + panelTop) / 2, DOOR_LEAVES_WIDTH_M, panelTop - DOOR_PANEL_BOTTOM_M, 0);
  parts.add('green', sideFlat(over, side, s.halfWidth + OVERLAY_M), 'green');
}

/** Crew door of the cab: stainless leaf with a window in a black reveal. */
function crewDoor(parts: Parts, s: BodySection, c: Cut, win: Pt[], side: Side, clear: boolean): void {
  parts.add('black', reveal(cutOutline(c), side, s.sideX, CREW_DOOR_DEPTH_M), 'black');
  const leaf: Cut = { z0: c.z0 - 0.01, z1: c.z1 + 0.01, bottom: c.bottom - 0.01, top: c.top + 0.01 };
  panel(parts, s, side, leaf, CREW_DOOR_DEPTH_M, [win], 'stainless', 'body');
  glazing(parts, win, side, s.halfWidth - CREW_DOOR_DEPTH_M, GLASS_DEPTH_M - CREW_DOOR_DEPTH_M, clear);
}

function bounds(pts: Pt[]): Cut {
  const zs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return { z0: Math.min(...zs), z1: Math.max(...zs), bottom: Math.min(...ys), top: Math.max(...ys) };
}

/** Both side walls from z0 to z1 with all openings, and the underside. */
export function addSides(parts: Parts, s: BodySection, z0: number, z1: number, openings: SideOpenings): void {
  const t = s.taperTop;
  const half = DOOR_LEAVES_WIDTH_M / 2;
  const doors: Cut[] = openings.doors.map((zc) => ({ z0: zc - half, z1: zc + half, bottom: FLOOR_HEIGHT_M, top: FLOOR_HEIGHT_M + DOOR_HEIGHT_M }));
  const crew = openings.crewDoor ? bounds(openings.crewDoor.door) : undefined;
  const cuts = [...doors, ...(crew ? [crew] : [])].sort((a, b) => a.z0 - b.z0);
  const wall: Pt[] = [[z0, t]];
  for (const c of cuts) wall.push([c.z0, t], ...topCorners(c), [c.z1, t]);
  wall.push([z1, t], [z1, s.sideTop], [z0, s.sideTop]);
  const full = s.side(s.bottom, t);
  for (const side of [1, -1] as Side[]) {
    parts.add('stainless', sideFlat(wall, side, s.halfWidth, openings.windows), 'body');
    let z = z0;
    for (const c of cuts) {
      parts.add('stainless', along(full, side, z, c.z0), 'body');
      parts.add('stainless', along(s.side(s.bottom, c.bottom, 2), side, c.z0, c.z1), 'body');
      z = c.z1;
    }
    parts.add('stainless', along(full, side, z, z1), 'body');
    const clear = openings.seeThrough === true;
    for (const win of openings.windows) glazing(parts, win, side, s.halfWidth, GLASS_DEPTH_M, clear);
    for (const c of doors) door(parts, s, c, side, clear);
    if (crew && openings.crewDoor) crewDoor(parts, s, crew, openings.crewDoor.window, side, clear);
  }
  addWindowDetails(parts, s, openings.windows, openings.cabWindow);
  for (const c of doors) addDoorFrame(parts, s, c.z0, c.z1, t, c.top);
  if (crew) addCrewRails(parts, s, crew.z0, crew.z1);
  const xb = s.sideX(s.bottom);
  const under: Pt[] = [
    [-xb, z0],
    [xb, z0],
    [xb, z1],
    [-xb, z1],
  ];
  const floor = cap(under, 0, 1);
  floor.rotateX(Math.PI / 2);
  floor.translate(0, s.bottom, 0);
  parts.add('underfloor', floor, 'underfloor');
}

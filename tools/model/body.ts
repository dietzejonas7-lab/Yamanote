/**
 * Car body shell of the E235: roof and corner lofted from the cross-section,
 * flat side walls with recessed windows and doors, end walls, gangway.
 */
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
import { GANGWAY_TOP_M, GANGWAY_WIDTH_M } from '../../src/sim/e235Equipment.ts';
import type { Opening } from '../../src/sim/e235Side.ts';
import { BoxGeometry } from 'three';
import { cap, loft, roundedRect } from './loft.ts';
import type { Parts } from './parts.ts';
import type { BodySection, Pt } from './profile.ts';
import { grow, reveal, sideFlat, type Side } from './side.ts';

/** Modelling choices for the recesses (not measured). */
const GLASS_DEPTH_M = 0.025;
const DOOR_DEPTH_M = 0.03;
const LEAF_GLASS_DEPTH_M = 0.012;
const OVERLAY_M = 0.004;
const BELLOWS_DEPTH_M = 0.25;

/** Roof (grey) and the rounded corners (stainless) from z0 to z1. */
export function addRoof(parts: Parts, s: BodySection, z0: number, z1: number): void {
  parts.add('roof', loft([{ pts: s.roof, z: z0 }, { pts: s.roof, z: z1 }], false), 'roof');
  for (const f of s.fillets) {
    parts.add('stainless', loft([{ pts: f, z: z0 }, { pts: f, z: z1 }], false), 'body');
  }
}

/** Opening outline (z, y) of a window or door at body position z = zOf(u). */
export function openingOutline(o: Opening, zOf: (u: number) => number, corner: number): Pt[] {
  const za = zOf(o.u0);
  const zb = zOf(o.u1);
  return roundedRect((za + zb) / 2, (o.bottom + o.top) / 2, Math.abs(zb - za), o.top - o.bottom, corner);
}

export interface SideOpenings {
  windows: Pt[][];
  /** Door centres (model z). */
  doors: number[];
  /** Crew door: outline of the door and of its window. */
  crewDoor?: { door: Pt[]; window: Pt[] };
}

function doorOutline(zc: number): Pt[] {
  const top = FLOOR_HEIGHT_M + DOOR_HEIGHT_M;
  return roundedRect(zc, (FLOOR_HEIGHT_M + top) / 2, DOOR_LEAVES_WIDTH_M, DOOR_HEIGHT_M, 0.03);
}

/** Recessed glass with its reveal, behind a hole in a surface at |x| = x. */
function glazing(parts: Parts, hole: Pt[], side: Side, x: number, depth: number): void {
  parts.add('black', reveal(hole, side, x, depth), 'black');
  parts.add('glass', sideFlat(grow(hole, 0.02), side, x - depth), 'glass');
}

/** Passenger door: green leaves with windows, rubber seal, green panel above. */
function door(parts: Parts, zc: number, side: Side, w: number, sideTop: number): void {
  const outline = doorOutline(zc);
  parts.add('stainless', reveal(outline, side, w, DOOR_DEPTH_M), 'body');
  const x = w - DOOR_DEPTH_M;
  const half = DOOR_LEAVES_WIDTH_M / 2;
  const bottom = FLOOR_HEIGHT_M;
  const top = FLOOR_HEIGHT_M + DOOR_HEIGHT_M;
  for (const dir of [-1, 1]) {
    const leaf: Pt[] = [
      [zc, bottom],
      [zc + dir * (half + 0.02), bottom],
      [zc + dir * (half + 0.02), top + 0.02],
      [zc, top + 0.02],
    ];
    const wc = zc + dir * DOOR_WINDOW_OFFSET_M;
    const win = roundedRect(
      wc,
      (DOOR_WINDOW_BOTTOM_M + DOOR_WINDOW_TOP_M) / 2,
      DOOR_WINDOW_WIDTH_M,
      DOOR_WINDOW_TOP_M - DOOR_WINDOW_BOTTOM_M,
      0.04,
    );
    parts.add('green', sideFlat(leaf, side, x, [win]), 'green');
    glazing(parts, win, side, x, LEAF_GLASS_DEPTH_M);
  }
  const seal = new BoxGeometry(0.012, DOOR_HEIGHT_M, 0.02);
  seal.translate(side * (x + 0.006), bottom + DOOR_HEIGHT_M / 2, zc);
  parts.add('rubber', seal, 'rubber');
  const panelTop = Math.min(DOOR_PANEL_TOP_M, sideTop - 0.005);
  const panel = roundedRect(zc, (DOOR_PANEL_BOTTOM_M + panelTop) / 2, DOOR_LEAVES_WIDTH_M, panelTop - DOOR_PANEL_BOTTOM_M, 0);
  parts.add('green', sideFlat(panel, side, w + OVERLAY_M), 'green');
}

/** Both side walls from z0 to z1 with all openings. */
export function addSides(
  parts: Parts,
  s: BodySection,
  z0: number,
  z1: number,
  openings: SideOpenings,
): void {
  const w = s.closed[1]![0];
  const bottom = s.closed[1]![1];
  const wall: Pt[] = [
    [z0, bottom],
    [z1, bottom],
    [z1, s.sideTop],
    [z0, s.sideTop],
  ];
  const holes = [...openings.windows, ...openings.doors.map(doorOutline)];
  if (openings.crewDoor) holes.push(openings.crewDoor.door);
  for (const side of [1, -1] as Side[]) {
    parts.add('stainless', sideFlat(wall, side, w, holes), 'body');
    for (const win of openings.windows) glazing(parts, win, side, w, GLASS_DEPTH_M);
    for (const zc of openings.doors) door(parts, zc, side, w, s.sideTop);
    if (openings.crewDoor) {
      const { door: d, window: win } = openings.crewDoor;
      parts.add('black', reveal(d, side, w, 0.012), 'black');
      parts.add('stainless', sideFlat(grow(d, 0.01), side, w - 0.012, [win]), 'body');
      glazing(parts, win, side, w - 0.012, GLASS_DEPTH_M - 0.012);
    }
  }
  const under: Pt[] = [
    [-w, z0],
    [w, z0],
    [w, z1],
    [-w, z1],
  ];
  const floor = cap(under, 0, 1);
  floor.rotateX(Math.PI / 2);
  floor.translate(0, bottom, 0);
  parts.add('underfloor', floor, 'underfloor');
}

/** End wall at z (facing ±z) with the gangway bellows towards the coupling plane. */
export function addEnd(parts: Parts, s: BodySection, z: number, facing: Side): void {
  parts.add('stainless', cap(s.closed, z, facing), 'body');
  const h = GANGWAY_TOP_M - (FLOOR_HEIGHT_M - 0.08);
  const bellows = new BoxGeometry(GANGWAY_WIDTH_M, h, BELLOWS_DEPTH_M);
  bellows.translate(0, GANGWAY_TOP_M - h / 2, z + (facing * BELLOWS_DEPTH_M) / 2);
  parts.add('rubber', bellows, 'rubber');
}

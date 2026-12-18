/**
 * Shell of the driver's cab: floor, walls with windows and doors, ceiling,
 * overhead console. Layout after the TF3 mod (src/sim/e235Cab.ts); openings
 * match the outside of the cab car (src/sim/e235Side.ts, e235Front.ts).
 */
import type { BufferGeometry } from 'three';
import {
  BACK_DOOR_HALF_WIDTH_M as BD,
  BACK_DOOR_TOP_M as BDT,
  BACK_WINDOW_X_M,
  BACK_WINDOW_Y_M,
  CAB_BACK_FROM_FACE_M,
  CAB_CEILING_HALF_WIDTH_M as CW,
  CAB_CEILING_M as C,
  CAB_FLOOR_M as F,
  CAB_FRONT_FROM_FACE_M,
  CAB_HALF_WIDTH_M as W,
  CAB_WALL_TOP_M as WT,
  CAB_WINDSCREEN_HALF_WIDTH_M,
  OVERHEAD_DEPTH_M,
  OVERHEAD_LOW_M,
} from '../../src/sim/e235Cab.ts';
import { DIVIDER_M, WINDSCREEN_BOTTOM_M } from '../../src/sim/e235Front.ts';
import { BODY_WIDTH_M } from '../../src/sim/e235Body.ts';
import { CAB_SIDE_WINDOW, CREW_DOOR, CREW_DOOR_WINDOW, WINDOW_CORNER_M, type Opening } from '../../src/sim/e235Side.ts';
import { loft, roundedRect } from './loft.ts';
import type { Parts } from './parts.ts';
import type { Pt } from './profile.ts';
import { boxFromTo } from './shapes.ts';
import { planeX, planeY, planeZ, prismX, rect, revealX, revealZ } from './cabShapes.ts';

/** Places along the cab car (model z, +z = front). */
export interface CabFrame {
  /** Front face of the body. */
  zFace: number;
  /** Inside of the front wall. */
  zFront: number;
  /** Inside of the back wall. */
  zBack: number;
}

export function cabFrame(zFace: number): CabFrame {
  return { zFace, zFront: zFace - CAB_FRONT_FROM_FACE_M, zBack: zFace - CAB_BACK_FROM_FACE_M };
}

// PLACEHOLDER(e235-cab): leaf recess, trim and grille sizes below.
/** Door leaves sit this far outside the inner wall surface. */
const LEAF_RECESS_M = 0.04;
const OUTER_X = BODY_WIDTH_M / 2;

/** Side opening in (z, y), with rounded corners. */
function sideOpening(f: CabFrame, o: Opening, r: number): Pt[] {
  const z0 = f.zFace - o.u1;
  const z1 = f.zFace - o.u0;
  return roundedRect((z0 + z1) / 2, (o.bottom + o.top) / 2, z1 - z0, o.top - o.bottom, r);
}

/** Cross-section of the room in (x, y), with an optional door notch at the bottom. */
function endOutline(notch?: { half: number; top: number }): Pt[] {
  const bottom: Pt[] = notch
    ? [
        [-W, F],
        [-notch.half, F],
        [-notch.half, notch.top],
        [notch.half, notch.top],
        [notch.half, F],
      ]
    : [[-W, F]];
  return [...bottom, [W, F], [W, WT], [CW, C], [-CW, C], [-W, WT]];
}

function sideWalls(parts: Parts, f: CabFrame, outerX: number): void {
  const d0 = f.zFace - CREW_DOOR.u1;
  const d1 = f.zFace - CREW_DOOR.u0;
  const wall: Pt[] = [
    [f.zBack, F],
    [d0, F],
    [d0, CREW_DOOR.top],
    [d1, CREW_DOOR.top],
    [d1, F],
    [f.zFront, F],
    [f.zFront, WT],
    [f.zBack, WT],
  ];
  const window = sideOpening(f, CAB_SIDE_WINDOW, WINDOW_CORNER_M);
  const doorWindow = sideOpening(f, CREW_DOOR_WINDOW, 0.04);
  const walls: BufferGeometry[] = [];
  const trim: BufferGeometry[] = [];
  const leaves: BufferGeometry[] = [];
  for (const side of [1, -1] as const) {
    const x = side * W;
    const leafX = side * (W + LEAF_RECESS_M);
    walls.push(planeX(x, side > 0 ? -1 : 1, wall, [window]));
    walls.push(revealX(window, x, side * outerX));
    trim.push(revealX(rect(d0, F, d1, CREW_DOOR.top), x, leafX));
    leaves.push(planeX(leafX, side > 0 ? -1 : 1, rect(d0, F, d1, CREW_DOOR.top), [doorWindow]));
    leaves.push(revealX(doorWindow, leafX, side * outerX));
    // Sloped strip between the wall top and the flat ceiling; the profile runs so that its right-hand side faces down into the room.
    const strip: Pt[] = side > 0 ? [[CW, C], [W, WT]] : [[-W, WT], [-CW, C]];
    walls.push(loft([{ pts: strip, z: f.zBack }, { pts: strip, z: f.zFront }], false));
  }
  parts.add('interior', walls, 'cabWalls');
  parts.add('stainless', trim, 'cabTrim');
  parts.add('black', leaves, 'cabBlack');
}

function frontWall(parts: Parts, f: CabFrame): void {
  const h = DIVIDER_M - WINDSCREEN_BOTTOM_M;
  const screen = roundedRect(0, WINDSCREEN_BOTTOM_M + h / 2, 2 * CAB_WINDSCREEN_HALF_WIDTH_M, h, 0.1);
  parts.add('interior', planeZ(f.zFront, -1, endOutline(), [screen]), 'cabWalls');
  parts.add('interiorDark', revealZ(screen, f.zFront, f.zFace - 0.02), 'cabDark');
  // Overhead console along the windscreen top, its back face with louvres.
  const zb = f.zFront - OVERHEAD_DEPTH_M;
  const box: Pt[] = [
    [f.zFront, DIVIDER_M],
    [f.zFront, C],
    [zb, C],
    [zb, OVERHEAD_LOW_M],
  ];
  parts.add('interior', prismX(box, -CAB_WINDSCREEN_HALF_WIDTH_M, CAB_WINDSCREEN_HALF_WIDTH_M), 'cabWalls');
  const louvres = [-0.85, 0, 0.85].flatMap((x) =>
    [0, 1, 2].map((k) => planeZ(zb - 0.003, -1, rect(x - 0.3, 3.2 + k * 0.045, x + 0.3, 3.22 + k * 0.045))),
  );
  parts.add('black', louvres, 'cabBlack');
}

function ceiling(parts: Parts, f: CabFrame): void {
  parts.add('interior', planeY(C, -1, rect(-CW, f.zBack, CW, f.zFront)), 'cabWalls');
  // Air-conditioning unit in the middle of the ceiling (mod): light frame
  // hanging below the ceiling, black recessed field with slats.
  const z0 = f.zFront - 1.65;
  const z1 = f.zFront - 0.65;
  const [hx, t, drop] = [0.75, 0.08, 0.1];
  const frame = [
    boxFromTo(-hx, C - drop, z0, hx, C, z0 + t),
    boxFromTo(-hx, C - drop, z1 - t, hx, C, z1),
    boxFromTo(-hx, C - drop, z0, -hx + t, C, z1),
    boxFromTo(hx - t, C - drop, z0, hx, C, z1),
  ];
  parts.add('interior', frame, 'cabWalls');
  parts.add('black', planeY(C - 0.05, -1, rect(-hx + t, z0 + t, hx - t, z1 - t)), 'cabBlack');
  const slats: BufferGeometry[] = [];
  for (let z = z0 + t + 0.04; z < z1 - t - 0.02; z += 0.06) slats.push(boxFromTo(-hx + t, C - 0.085, z, hx - t, C - 0.05, z + 0.01));
  parts.add('interiorDark', slats, 'cabDark');
}

function backWall(parts: Parts, f: CabFrame): void {
  const z = f.zBack;
  const [w0, w1] = BACK_WINDOW_X_M;
  const [y0, y1] = BACK_WINDOW_Y_M;
  const windows = [1, -1].map((side) => roundedRect((side * (w0 + w1)) / 2, (y0 + y1) / 2, w1 - w0, y1 - y0, 0.04));
  parts.add('interior', planeZ(z, 1, endOutline({ half: BD, top: BDT }), windows), 'cabWalls');
  parts.add('interior', windows.map((w) => revealZ(w, z - 0.04, z)), 'cabWalls');
  // Door into the passenger room: trim, black leaf with a window; dark glass
  // closes all openings (the passenger room is not modelled).
  const doorWindow = rect(-0.18, 2.0, 0.18, 2.7);
  parts.add('stainless', revealZ(rect(-BD, F, BD, BDT), z - 0.03, z), 'cabTrim');
  parts.add('black', planeZ(z - 0.03, 1, rect(-BD, F, BD, BDT), [doorWindow]), 'cabBlack');
  parts.add('glass', [...windows, doorWindow].map((w) => planeZ(z - 0.04, 1, w)), 'cabGlass');
  // Open shelf unit left of the door (mod, photo 32), low box in the right rear corner (photo 36).
  const sx: [number, number] = [0.42, 0.98];
  const sz: [number, number] = [z, z + 0.32];
  const top = F + 1.0;
  const shelf = [
    boxFromTo(sx[0], F, sz[0], sx[0] + 0.02, top, sz[1]),
    boxFromTo(sx[1] - 0.02, F, sz[0], sx[1], top, sz[1]),
    ...[0, 0.25, 0.5, 0.75, 0.98].map((k) => boxFromTo(sx[0], F + k, sz[0], sx[1], F + k + 0.02, sz[1])),
  ];
  parts.add('interiorDark', shelf, 'cabDark');
  parts.add('interior', boxFromTo(-W + 0.02, F, z, -0.75, F + 0.6, z + 0.45), 'cabWalls');
  // Yellow mat in front of the door (mod).
  parts.add('yellow', boxFromTo(-BD + 0.02, F, z + 0.04, BD - 0.02, F + 0.006, z + 0.45), 'cabMats');
}

function floor(parts: Parts, f: CabFrame): void {
  parts.add('cabFloor', planeY(F, 1, rect(-W, f.zBack, W, f.zFront)), 'cabFloor');
  // Yellow mats inside the crew doors (mod).
  const z0 = f.zFace - CREW_DOOR.u1;
  const z1 = f.zFace - CREW_DOOR.u0;
  const mats = [1, -1].map((side) => {
    const [x0, x1] = [side * 0.97, side * (W - 0.01)].sort((a, b) => a - b) as [number, number];
    return boxFromTo(x0, F, z0 + 0.02, x1, F + 0.006, z1 - 0.02);
  });
  parts.add('yellow', mats, 'cabMats');
}

/**
 * Floor, walls, ceiling and fittings of the cab of a car whose front face is
 * at `zFace`. The side window reveals reach out to `outerX`: the outside of
 * the body for the cab model alone, the glass in a car body that has its own
 * window reveals outside it.
 */
export function addCabRoom(parts: Parts, f: CabFrame, outerX = OUTER_X): void {
  floor(parts, f);
  sideWalls(parts, f, outerX);
  frontWall(parts, f);
  ceiling(parts, f);
  backWall(parts, f);
}

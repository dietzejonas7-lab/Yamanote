/**
 * Shell of the passenger room (src/sim/e235Interior.ts): floor, inner side
 * walls with the window and door openings, inner faces of the door leaves,
 * ceiling, end walls. Surfaces face into the room; the outside of the car
 * stays as built by sideWall.ts and body.ts.
 */
import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import { DOOR_HEIGHT_M, DOOR_LEAVES_WIDTH_M, DOOR_WINDOW_BOTTOM_M, DOOR_WINDOW_OFFSET_M, DOOR_WINDOW_TOP_M, DOOR_WINDOW_WIDTH_M, FLOOR_HEIGHT_M as F } from '../../src/sim/e235Body.ts';
import { BACK_DOOR_HALF_WIDTH_M, BACK_DOOR_TOP_M, BACK_WINDOW_X_M, BACK_WINDOW_Y_M } from '../../src/sim/e235Cab.ts';
import {
  CEILING_HALF_WIDTH_M as CW,
  CEILING_Y as C,
  GANGWAY_DOOR_M,
  SCREEN_21_M,
  type SaloonLayout,
  WALL_TOP_Y as WT,
  WALL_X_M as W,
} from '../../src/sim/e235Interior.ts';
import { roundedRect } from './loft.ts';
import type { Parts } from './parts.ts';
import type { BodySection, Pt } from './profile.ts';
import { planeX, planeY, planeZ, rect, revealX, revealZ } from './cabShapes.ts';
import { boxFromTo } from './shapes.ts';
import { doorLeafMesh } from '../../src/train/doorNodes.ts';

/** Inner face of the door leaves (the outer face is at halfWidth − 0.03, sideWall.ts). */
const LEAF_X_M = 1.425;
const DOOR_GLASS_X_M = 1.433;
/** Glass of the side windows (halfWidth − 0.025, sideWall.ts). */
const GLASS_X_M = 1.45;
/** Gangway door leaf: set back into the end wall; its window (PLACEHOLDER(e235-interior)). */
const GANGWAY_LEAF_M = 0.03;
const GANGWAY_WINDOW: readonly [number, number, number, number] = [-0.22, 1.0, 0.22, 1.75];

/** Quad p0 p1 p2 p3 facing `toward` (a direction). */
export function quad(p: readonly Vector3[], toward: Vector3): BufferGeometry {
  const n = new Vector3().subVectors(p[1]!, p[0]!).cross(new Vector3().subVectors(p[2]!, p[0]!));
  const pts = n.dot(toward) >= 0 ? p : [...p].reverse();
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pts.flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  return g;
}

/** Geometry built on the +x side, mirrored to `side` (winding kept facing the same way). */
export function onSide(g: BufferGeometry, side: 1 | -1): BufferGeometry {
  if (side > 0) return g;
  g.scale(-1, 1, 1);
  const index = g.index!;
  for (let i = 0; i < index.count; i += 3) {
    const b = index.getX(i + 1);
    index.setX(i + 1, index.getX(i + 2));
    index.setX(i + 2, b);
  }
  return g;
}

/** Cross-section of the room (x, y), counter-clockwise, with a door notch at the floor. */
function section(notch: { half: number; top: number }): Pt[] {
  return [
    [-W, F],
    [-notch.half, F],
    [-notch.half, notch.top],
    [notch.half, notch.top],
    [notch.half, F],
    [W, F],
    [W, WT],
    [CW, C],
    [-CW, C],
    [-W, WT],
  ];
}

function doorWindows(zc: number): Pt[][] {
  return [-1, 1].map((dir) =>
    roundedRect(zc + dir * DOOR_WINDOW_OFFSET_M, (DOOR_WINDOW_BOTTOM_M + DOOR_WINDOW_TOP_M) / 2, DOOR_WINDOW_WIDTH_M, DOOR_WINDOW_TOP_M - DOOR_WINDOW_BOTTOM_M, 0.04),
  );
}

function sideWalls(parts: Parts, z0: number, z1: number, doors: number[], windows: Pt[][]): void {
  const half = DOOR_LEAVES_WIDTH_M / 2;
  const top = F + DOOR_HEIGHT_M;
  const outline: Pt[] = [[z0, F]];
  for (const zc of doors) outline.push([zc - half, F], [zc - half, top], [zc + half, top], [zc + half, F]);
  outline.push([z1, F], [z1, WT], [z0, WT]);
  for (const side of [1, -1] as const) {
    parts.add('saloonWall', planeX(side * W, side > 0 ? -1 : 1, outline, windows), 'saloonWall');
    parts.add('saloonWall', windows.map((w) => onSide(revealX(w, W, GLASS_X_M), side)), 'saloonWall');
    for (const zc of doors) {
      const opening = rect(zc - half, F, zc + half, top);
      parts.add('stainless', onSide(revealX(opening, W, LEAF_X_M), side), 'saloonTrim');
      // Inner faces of the two leaves, each in the meshes of its side and opening direction.
      const wins = doorWindows(zc);
      for (const dir of [-1, 1] as const) {
        const leaf = dir < 0 ? rect(zc - half, F, zc, top) : rect(zc, F, zc + half, top);
        const own = wins.filter((w) => Math.sign(w.reduce((a, p) => a + p[0], 0) / w.length - zc) === dir);
        parts.add('saloonDoor', planeX(side * LEAF_X_M, side > 0 ? -1 : 1, leaf, own), doorLeafMesh(side, dir, 'saloonDoor'));
        parts.add('saloonDoor', own.map((w) => onSide(revealX(w, LEAF_X_M, DOOR_GLASS_X_M), side)), doorLeafMesh(side, dir, 'saloonDoor'));
      }
      // Yellow edge lines along the meeting edges of both leaves (mod).
      for (const dir of [-1, 1] as const) {
        const z = zc + dir * 0.05;
        parts.add('yellow', boxFromTo(side * (LEAF_X_M - 0.002), F + 0.05, z - 0.01, side * (LEAF_X_M - 0.004), top - 0.05, z + 0.01), doorLeafMesh(side, dir, 'yellow'));
      }
    }
  }
}

function ceiling(parts: Parts, z0: number, z1: number): void {
  const down = new Vector3(0, -1, 0);
  parts.add('saloonCeiling', planeY(C, -1, rect(-CW, z0, CW, z1)), 'saloonCeiling');
  for (const side of [1, -1]) {
    const p = [new Vector3(side * W, WT, z0), new Vector3(side * W, WT, z1), new Vector3(side * CW, C, z1), new Vector3(side * CW, C, z0)];
    parts.add('saloonCeiling', quad(p, new Vector3(-side, 0, 0).add(down)), 'saloonCeiling');
  }
}

/**
 * End wall at the gangway, the room on its `facing` side (+z at the rear
 * end): closed door with a window, a 21.5-inch screen above it.
 */
function gangwayEnd(parts: Parts, z: number, facing: 1 | -1): void {
  const g = GANGWAY_DOOR_M;
  const top = F + g.height;
  const zLeaf = z - facing * GANGWAY_LEAF_M;
  parts.add('saloonEnd', planeZ(z, facing, section({ half: g.half, top })), 'saloonEnd');
  parts.add('stainless', revealZ(rect(-g.half, F, g.half, top), zLeaf, z), 'saloonTrim');
  const [a0, b0, a1, b1] = GANGWAY_WINDOW;
  const win = rect(a0, F + b0, a1, F + b1);
  parts.add('saloonEnd', planeZ(zLeaf, facing, rect(-g.half, F, g.half, top), [win]), 'saloonEnd');
  parts.add('glass', planeZ(zLeaf - facing * 0.005, facing, win), 'saloonGlass');
  const sw = SCREEN_21_M;
  const sy = top + 0.06;
  parts.add('interiorDark', boxFromTo(-sw.width / 2 - 0.02, sy - 0.02, z, sw.width / 2 + 0.02, sy + sw.height + 0.02, z + facing * 0.04), 'interiorDark');
  parts.add('screen', planeZ(z + facing * 0.041, facing, rect(-sw.width / 2, sy, sw.width / 2, sy + sw.height)), 'screen');
}

/** Wall to the cab: door in the middle, a window on each side (as in cabRoom.ts). */
function cabEnd(parts: Parts, z: number): void {
  const [w0, w1] = BACK_WINDOW_X_M;
  const [y0, y1] = BACK_WINDOW_Y_M;
  const windows = [1, -1].map((side) => roundedRect((side * (w0 + w1)) / 2, (y0 + y1) / 2, w1 - w0, y1 - y0, 0.04));
  const BD = BACK_DOOR_HALF_WIDTH_M;
  parts.add('saloonEnd', planeZ(z, -1, section({ half: BD, top: BACK_DOOR_TOP_M }), windows), 'saloonEnd');
  parts.add('saloonEnd', windows.map((w) => revealZ(w, z, z + 0.05)), 'saloonEnd');
  parts.add('glass', windows.map((w) => planeZ(z + 0.05, -1, w)), 'saloonGlass');
  const doorWindow = rect(-0.18, 2.0, 0.18, 2.7);
  parts.add('stainless', revealZ(rect(-BD, F, BD, BACK_DOOR_TOP_M), z, z + 0.03), 'saloonTrim');
  parts.add('saloonEnd', planeZ(z + 0.03, -1, rect(-BD, F, BD, BACK_DOOR_TOP_M), [doorWindow]), 'saloonEnd');
  parts.add('glass', planeZ(z + 0.035, -1, doorWindow), 'saloonGlass');
}

/**
 * Shell of the passenger room of a car whose rear body end is at `zRear`.
 * `windows`: outlines (z, y) of the passenger windows in the room.
 */
export function addSaloonShell(parts: Parts, _s: BodySection, layout: SaloonLayout, zRear: number, windows: Pt[][]): void {
  const z0 = zRear + layout.u0;
  const z1 = zRear + layout.u1;
  const doors = layout.doors.map((u) => zRear + u);
  parts.add('saloonFloor', planeY(F, 1, rect(-W, z0, W, z1)), 'saloonFloor');
  sideWalls(parts, z0, z1, doors, windows);
  ceiling(parts, z0, z1);
  gangwayEnd(parts, z0, 1);
  if (layout.front === 'cab') cabEnd(parts, z1);
  else gangwayEnd(parts, z1, -1);
}

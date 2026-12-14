/**
 * Small fittings on the walls and ceiling of the cab after the TF3 mod: tall
 * button panels behind the crew doors, louvred box and label box above the
 * left crew door, two round gauges above the left side window, button panel
 * beside the back door and sign box above the right back window.
 */
import type { BufferGeometry } from 'three';
import { BACK_DOOR_HALF_WIDTH_M as BD, BACK_WINDOW_X_M, CAB_HALF_WIDTH_M as W } from '../../src/sim/e235Cab.ts';
import { CREW_DOOR } from '../../src/sim/e235Side.ts';
import type { CabFrame } from './cabRoom.ts';
import { circle, planeX, planeZ, rect } from './cabShapes.ts';
import type { MaterialName } from './materials.ts';
import type { Parts } from './parts.ts';
import type { Pt } from './profile.ts';
import { boxFromTo } from './shapes.ts';

// PLACEHOLDER(e235-cab): places and sizes read off the mod screenshots (≈ ±5 cm).
const PANEL_DEPTH_M = 0.06;
/** Button colours on the tall panels, top to bottom (mod). */
const PANEL_BUTTONS: [MaterialName, string, number][] = [
  ['screen', 'cabButtonsBlue', 2.72],
  ['interiorDark', 'cabDark', 2.6],
  ['yellow', 'cabMats', 2.47],
  ['red', 'cabRed', 2.36],
];

type Add = (m: MaterialName, mesh: string, g: BufferGeometry | BufferGeometry[]) => void;

/** Box on a side wall (side 1 = left), u = distance behind the front face, with its inner face. */
function wallBox(add: Add, f: CabFrame, side: 1 | -1, u0: number, u1: number, y0: number, y1: number, m: MaterialName, mesh: string) {
  const [z0, z1] = [f.zFace - u1, f.zFace - u0];
  const [x0, x1] = [side * W, side * (W - PANEL_DEPTH_M)].sort((a, b) => a - b) as [number, number];
  add(m, mesh, boxFromTo(x0, y0, z0, x1, y1, z1));
}

/** Flat outline (z, y) just in front of a wall box, facing into the room. */
function onWall(side: 1 | -1, pts: Pt[], lift = 0.003): BufferGeometry {
  return planeX(side * (W - PANEL_DEPTH_M - lift), side > 0 ? -1 : 1, pts);
}

export function addCabFittings(parts: Parts, f: CabFrame): void {
  const add: Add = (m, mesh, g) => parts.add(m, g, mesh);
  const u = (v: number) => f.zFace - v;
  for (const side of [1, -1] as const) {
    // Tall button panel between the crew door and the back wall.
    const [a, b] = [CREW_DOOR.u1 + 0.06, CREW_DOOR.u1 + 0.4];
    wallBox(add, f, side, a, b, 1.55, 2.9, 'interior', 'cabWalls');
    add('interiorDark', 'cabDark', onWall(side, rect(u(b) + 0.04, 1.75, u(a) - 0.04, 2.82)));
    for (const [m, mesh, y] of PANEL_BUTTONS) add(m, mesh, onWall(side, circle((u(a) + u(b)) / 2, y, 0.03, 12), 0.005));
    add('yellow', 'cabMats', onWall(side, rect(u(b) + 0.07, 1.9, u(a) - 0.07, 1.94), 0.005));
  }
  // Left wall, top: louvred box over the pillar between side window and crew door, label box over the door.
  wallBox(add, f, 1, 1.0, 1.35, 2.97, 3.13, 'interior', 'cabWalls');
  const slots: BufferGeometry[] = [];
  for (let k = 0; k < 4; k++) slots.push(onWall(1, rect(u(1.32), 3.0 + k * 0.03, u(1.03), 3.013 + k * 0.03)));
  add('black', 'cabBlack', slots);
  wallBox(add, f, 1, 1.45, 1.8, 3.0, 3.13, 'equipment', 'cabEquipment');
  add('yellow', 'cabMats', onWall(1, rect(u(1.75), 3.05, u(1.5), 3.09)));
  // Two round gauges above the left side window, near its front end.
  wallBox(add, f, 1, 0.42, 0.68, 2.99, 3.12, 'interiorDark', 'cabDark');
  for (const v of [0.48, 0.62]) {
    add('black', 'cabBlack', onWall(1, circle(u(v), 3.055, 0.05, 20)));
    add('equipment', 'cabEquipment', onWall(1, circle(u(v), 3.055, 0.04, 20), 0.005));
  }
  // Back wall: button panel left of the door (+x), sign box above the right (−x) window (mod, photo 32).
  const zb = f.zBack;
  add('interior', 'cabWalls', boxFromTo(BD + 0.06, 2.15, zb, BD + 0.28, 2.85, zb + 0.05));
  add('interiorDark', 'cabDark', planeZ(zb + 0.053, 1, rect(BD + 0.09, 2.2, BD + 0.25, 2.8)));
  for (const [m, mesh, y] of PANEL_BUTTONS) add(m, mesh, planeZ(zb + 0.056, 1, circle(BD + 0.17, y - 0.02, 0.025, 12)));
  const [w0, w1] = BACK_WINDOW_X_M;
  add('black', 'cabBlack', boxFromTo(-w1 + 0.2, 2.82, zb, -w0 - 0.1, 2.96, zb + 0.06));
  add('yellow', 'cabMats', planeZ(zb + 0.063, 1, rect(-w1 + 0.24, 2.86, -w0 - 0.14, 2.92)));
}

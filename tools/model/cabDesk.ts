/**
 * Furniture of the driver's cab: desk across the cab with its black
 * instrument console, the raised platform and the driver's seat. Shapes
 * after photos of the real cab, sizes in src/sim/e235Cab.ts. Screens are
 * dark surfaces for now; levers and live displays come in the next step.
 */
import type { BufferGeometry } from 'three';
import {
  CAB_FLOOR_M as F,
  CONSOLE_ITEMS,
  DASHBOARD_M as DASH,
  DESK_LIP_M,
  DESK_SURFACE_M as SURF,
  DESK_X_M,
  DRIVER_PLATFORM_M,
  KNEE_X_M,
  PLATFORM_X_M,
  PLATFORM_Z_M,
  SCREEN_HOOD_FROM_FRONT_M,
  SCREEN_HOOD_M as HOOD,
  SCREEN_TILT_DEG,
  SEAT_AT_M,
  SEAT_BACK_M,
  SEAT_HEIGHT_M,
  SEAT_SIZE_M,
  type ConsoleItemKind,
} from '../../src/sim/e235Cab.ts';
import { cap, roundedRect } from './loft.ts';
import type { MaterialName } from './materials.ts';
import type { Parts } from './parts.ts';
import type { Pt } from './profile.ts';
import { beam, boxFromTo, cylinderY } from './shapes.ts';
import { planeX, planeY, planeZ, prismX, rect } from './cabShapes.ts';
import type { CabFrame } from './cabRoom.ts';

const TILT = (SCREEN_TILT_DEG * Math.PI) / 180;
// PLACEHOLDER(e235-cab): knee space, plate and grille sizes below.
const KNEE_FROM_FRONT_M = 0.55;
const UNDERSIDE_M = SURF - 0.08;

const ITEM_MATERIAL: Record<ConsoleItemKind, [MaterialName, string]> = {
  screen: ['screen', 'cabScreens'],
  panel: ['interiorDark', 'cabDark'],
  switches: ['interior', 'cabWalls'],
};

/** Rectangle on the inclined console face, `along` metres down from the hood edge. */
function onFace(f: CabFrame, x: number, along: number, w: number, h: number, lift: number): BufferGeometry {
  const g = cap(roundedRect(0, 0, w, h, 0.012), 0, 1);
  // Drawn facing +z, tipped back onto the face (normal up and towards the driver).
  g.rotateX(-(Math.PI / 2 + TILT));
  const d = SCREEN_HOOD_FROM_FRONT_M + along * Math.cos(TILT);
  return g.translate(x, HOOD - along * Math.sin(TILT) + lift * Math.cos(TILT), f.zFront - d - lift * Math.sin(TILT));
}

/** Desk across the cab: grey body with knee space, black console, items on its face. */
function desk(parts: Parts, f: CabFrame): void {
  const z = (d: number) => f.zFront - d;
  const [x0, x1] = DESK_X_M;
  const [k0, k1] = KNEE_X_M;
  const top: Pt[] = [
    [z(0), F],
    [z(0), DASH],
    [z(0.4), DASH],
    [z(0.4), SURF],
    [z(DESK_LIP_M), SURF],
  ];
  const full: Pt[] = [...top, [z(DESK_LIP_M), F]];
  const knee: Pt[] = [...top, [z(DESK_LIP_M), UNDERSIDE_M], [z(KNEE_FROM_FRONT_M), UNDERSIDE_M], [z(KNEE_FROM_FRONT_M), F]];
  parts.add('interiorDark', [...prismX(full, x0, k0), ...prismX(knee, k0, k1), ...prismX(full, k1, x1)], 'cabDark');
  // Dark back of the knee space.
  parts.add('black', planeZ(z(KNEE_FROM_FRONT_M) - 0.003, -1, rect(k0, F, k1, UNDERSIDE_M)), 'cabBlack');

  const panelFoot = SCREEN_HOOD_FROM_FRONT_M + (HOOD - SURF) / Math.tan(TILT);
  const console: Pt[] = [
    [z(0.38), DASH],
    [z(SCREEN_HOOD_FROM_FRONT_M - 0.04), HOOD],
    [z(SCREEN_HOOD_FROM_FRONT_M), HOOD],
    [z(panelFoot), SURF],
    [z(0.38), SURF],
  ];
  parts.add('black', prismX(console, x0, x1), 'cabBlack');
  parts.add('black', planeY(DASH + 0.002, 1, rect(x0, z(0.38), x1, z(0))), 'cabBlack');
  for (const item of CONSOLE_ITEMS) {
    const [material, mesh] = ITEM_MATERIAL[item.kind];
    parts.add(material, onFace(f, item.x, 0.04 + item.h / 2, item.w, item.h, 0.003), mesh);
  }
  // On the work surface: master-controller plate at the left end (driver's
  // left hand, photo R2), switch plates in the middle.
  const plates = [rect(1.1, z(0.93), 1.36, z(0.76)), rect(-0.32, z(0.9), 0.12, z(0.8)), rect(0.2, z(0.9), 0.4, z(0.8))];
  parts.add('black', plates.map((p) => planeY(SURF + 0.002, 1, p)), 'cabBlack');
  // Vents in the cabinet fronts on the assistant's side.
  const vents: BufferGeometry[] = [];
  for (const x of [-1.05, -0.6]) {
    for (let k = 0; k < 4; k++) {
      const y = F + 0.12 + k * 0.045;
      vents.push(planeZ(z(DESK_LIP_M) - 0.003, -1, rect(x - 0.14, y, x + 0.14, y + 0.02)));
    }
  }
  parts.add('black', vents, 'cabBlack');
}

/** Raised platform under the driver's seat with vent grilles, and the seat. */
function platformAndSeat(parts: Parts, f: CabFrame): void {
  const [px0, px1] = PLATFORM_X_M;
  const pz0 = f.zFront - PLATFORM_Z_M[1];
  const pz1 = f.zFront - PLATFORM_Z_M[0];
  const P = DRIVER_PLATFORM_M;
  parts.add('interiorDark', boxFromTo(px0, F, pz0, px1, P, pz1), 'cabDark');
  const grilles: BufferGeometry[] = [];
  for (let k = 0; k < 4; k++) {
    const y = F + 0.08 + k * 0.05;
    grilles.push(planeZ(pz0 - 0.003, -1, rect(px0 + 0.25, y, px1 - 0.25, y + 0.022)));
    grilles.push(planeX(px0 - 0.003, -1, rect(pz0 + 0.25, y, pz1 - 0.15, y + 0.022)));
  }
  parts.add('black', grilles, 'cabBlack');

  const [sx, sd] = SEAT_AT_M;
  const sz = f.zFront - sd;
  const [w, depth] = SEAT_SIZE_M;
  const legs: BufferGeometry[] = [cylinderY(0.035, P, SEAT_HEIGHT_M - 0.1, sx, sz)];
  for (let k = 0; k < 5; k++) {
    const a = (2 * Math.PI * k) / 5;
    legs.push(beam([sx, P + 0.03, sz], [sx + 0.27 * Math.sin(a), P + 0.02, sz + 0.27 * Math.cos(a)], 0.04, 0.03));
  }
  parts.add('interiorDark', legs, 'cabDark');
  const cushion = boxFromTo(sx - w / 2, SEAT_HEIGHT_M - 0.1, sz - depth / 2, sx + w / 2, SEAT_HEIGHT_M, sz + depth / 2);
  // Backrest leaning back 12° from the rear edge of the cushion.
  const back = boxFromTo(-w / 2, 0, -0.09, w / 2, SEAT_BACK_M, 0).rotateX((-12 * Math.PI) / 180);
  back.translate(sx, SEAT_HEIGHT_M - 0.06, sz - depth / 2 + 0.02);
  parts.add('seat', [cushion, back], 'cabSeat');
  // Grey armrests on posts (photo R2).
  const arms: BufferGeometry[] = [];
  for (const side of [1, -1]) {
    const ax = sx + side * (w / 2 + 0.035);
    arms.push(boxFromTo(ax - 0.03, SEAT_HEIGHT_M + 0.18, sz - 0.2, ax + 0.03, SEAT_HEIGHT_M + 0.22, sz + 0.16));
    arms.push(boxFromTo(ax - 0.015, SEAT_HEIGHT_M - 0.08, sz - 0.17, ax + 0.015, SEAT_HEIGHT_M + 0.18, sz - 0.14));
  }
  parts.add('stainless', arms, 'cabTrim');
}

export function addCabFurniture(parts: Parts, f: CabFrame): void {
  desk(parts, f);
  platformAndSeat(parts, f);
}

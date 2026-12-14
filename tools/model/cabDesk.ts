/**
 * Furniture of the driver's cab: desk with the screen panel, the cabinets on
 * the assistant's side, the raised platform and the driver's seat. Shapes
 * after the TF3 mod, sizes in src/sim/e235Cab.ts. Screens are dark surfaces
 * for now; levers and live displays come in the next step.
 */
import type { BufferGeometry } from 'three';
import {
  CABINET_BACK_FROM_FACE_M,
  CABINET_TOP_M,
  CAB_FLOOR_M as F,
  CAB_HALF_WIDTH_M as W,
  DASHBOARD_M as DASH,
  DESK_LIP_M,
  DESK_SURFACE_M as SURF,
  DESK_X_M,
  DRIVER_PLATFORM_M,
  PLATFORM_X_M,
  PLATFORM_Z_M,
  SCREENS,
  SCREEN_PANEL_X_M,
  SCREEN_HOOD_FROM_FRONT_M,
  SCREEN_HOOD_M as HOOD,
  SCREEN_TILT_DEG,
  SEAT_AT_M,
  SEAT_BACK_M,
  SEAT_HEIGHT_M,
  SEAT_SIZE_M,
} from '../../src/sim/e235Cab.ts';
import { cap, roundedRect } from './loft.ts';
import type { Parts } from './parts.ts';
import type { Pt } from './profile.ts';
import { beam, boxFromTo, cylinderY } from './shapes.ts';
import { planeX, planeY, planeZ, prismX, rect } from './cabShapes.ts';
import type { CabFrame } from './cabRoom.ts';

const TILT = (SCREEN_TILT_DEG * Math.PI) / 180;
// PLACEHOLDER(e235-cab): knee space, lip, plate and grille sizes below.
const KNEE_FROM_FRONT_M = 0.55;
const UNDERSIDE_M = SURF - 0.08;

/** Driver's desk: body, black screen panel with hood, three dark screens. */
function desk(parts: Parts, f: CabFrame): void {
  const z = (d: number) => f.zFront - d;
  const [x0, x1] = DESK_X_M;
  const panelFoot = SCREEN_HOOD_FROM_FRONT_M + (HOOD - SURF) / Math.tan(TILT);
  const body: Pt[] = [
    [z(0), F],
    [z(0), DASH],
    [z(0.4), DASH],
    [z(0.4), SURF],
    [z(DESK_LIP_M), SURF],
    [z(DESK_LIP_M), UNDERSIDE_M],
    [z(KNEE_FROM_FRONT_M), UNDERSIDE_M],
    [z(KNEE_FROM_FRONT_M), F],
  ];
  parts.add('interiorDark', prismX(body, x0, x1), 'cabDark');
  const panel: Pt[] = [
    [z(0.38), DASH],
    [z(SCREEN_HOOD_FROM_FRONT_M - 0.04), HOOD],
    [z(SCREEN_HOOD_FROM_FRONT_M), HOOD],
    [z(panelFoot), SURF],
    [z(0.38), SURF],
  ];
  parts.add('black', prismX(panel, ...SCREEN_PANEL_X_M), 'cabBlack');
  parts.add('black', planeY(DASH + 0.002, 1, rect(x0, z(0.38), x1, z(0))), 'cabBlack');
  // Screens on the inclined face: drawn facing +z, tipped back onto the panel.
  const screens: BufferGeometry[] = [];
  for (const s of SCREENS) {
    const along = 0.04 + s.h / 2;
    const g = cap(roundedRect(0, 0, s.w, s.h, 0.012), 0, 1);
    g.rotateX(-(Math.PI / 2 + TILT));
    g.translate(
      s.x,
      HOOD - along * Math.sin(TILT) + 0.003 * Math.cos(TILT),
      z(SCREEN_HOOD_FROM_FRONT_M + along * Math.cos(TILT)) - 0.003 * Math.sin(TILT),
    );
    screens.push(g);
  }
  parts.add('screen', screens, 'cabScreens');
  // Master-controller plate on the left of the work surface, ATS lip under its front edge.
  parts.add('black', planeY(SURF + 0.002, 1, rect(0.78, z(0.97), 1.22, z(0.8))), 'cabBlack');
  parts.add('black', boxFromTo(0.0, UNDERSIDE_M + 0.01, z(DESK_LIP_M + 0.05), 0.65, SURF - 0.02, z(DESK_LIP_M)), 'cabBlack');
}

/** Low cabinets on the assistant's side, louvred, with a raised switch block beside the desk. */
function cabinets(parts: Parts, f: CabFrame): void {
  const zBack = f.zFace - CABINET_BACK_FROM_FACE_M;
  const x1 = DESK_X_M[0];
  parts.add('interior', boxFromTo(-W, F, zBack, x1, CABINET_TOP_M, f.zFront), 'cabWalls');
  const step = boxFromTo(-0.72, CABINET_TOP_M, f.zFront - 0.8, x1, SURF - 0.05, f.zFront);
  parts.add('interior', step, 'cabWalls');
  const dark: BufferGeometry[] = [planeY(SURF - 0.048, 1, rect(-0.68, f.zFront - 0.75, x1 - 0.04, f.zFront - 0.35))];
  for (const x of [-1.2, -0.8, -0.45]) {
    for (let k = 0; k < 4; k++) {
      const y = F + 0.3 + k * 0.05;
      dark.push(planeZ(zBack - 0.003, -1, rect(x - 0.12, y, x + 0.12, y + 0.022)));
    }
  }
  parts.add('black', dark, 'cabBlack');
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
    grilles.push(planeX(px1 + 0.003, 1, rect(pz0 + 0.25, y, pz1 - 0.15, y + 0.022)));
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
}

export function addCabFurniture(parts: Parts, f: CabFrame): void {
  desk(parts, f);
  cabinets(parts, f);
  platformAndSeat(parts, f);
}

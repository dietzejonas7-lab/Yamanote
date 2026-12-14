/**
 * Driver's desk after the TF3 mod: grey desk with knee space, black
 * instrument housing with its face items, master-controller plate, dark lip
 * with the ATS tab, switch block towards the cabinets. Sizes in
 * src/sim/e235Cab.ts. Screens are dark surfaces for now; levers and live
 * displays come in the next step.
 */
import type { BufferGeometry } from 'three';
import {
  CAB_FLOOR_M as F,
  DASHBOARD_M as DASH,
  DESK_LIP_M as LIP,
  DESK_SURFACE_M as SURF,
  DESK_X_M,
  FACE_ITEMS,
  HOUSING_TILT_DEG,
  HOUSING_TOP_D_M,
  HOUSING_TOP_M as HT,
  HOUSING_X_M,
  SWITCH_BLOCK_TOP_M,
  SWITCH_BLOCK_X_M,
} from '../../src/sim/e235Cab.ts';
import { cap, roundedRect } from './loft.ts';
import type { MaterialName } from './materials.ts';
import type { Parts } from './parts.ts';
import type { Pt } from './profile.ts';
import { boxFromTo } from './shapes.ts';
import { circle, planeY, planeZ, prismX, rect } from './cabShapes.ts';
import type { CabFrame } from './cabRoom.ts';

const TILT = (HOUSING_TILT_DEG * Math.PI) / 180;
// PLACEHOLDER(e235-cab): knee space, lip, plates and buttons below (mod, ≈).
const KNEE_D_M = 0.35;
const UNDERSIDE_M = SURF - 0.1;
/** Under the desk, next to the switch block: a column with devices on its back (mod). */
const DEVICE_COLUMN_X_M: readonly [number, number] = [0.36, 0.56];

/** Outline in (u, v) on the housing face, `along` metres down from its top edge, centred on x. */
function onFace(f: CabFrame, pts: Pt[], x: number, along: number, lift: number): BufferGeometry {
  const g = cap(pts, 0, 1);
  // Drawn facing +z, tipped back onto the face (normal up and towards the driver).
  g.rotateX(-(Math.PI / 2 + TILT));
  const d = HOUSING_TOP_D_M[1] + along * Math.cos(TILT);
  return g.translate(x, HT - along * Math.sin(TILT) + lift * Math.cos(TILT), f.zFront - d - lift * Math.sin(TILT));
}

function body(parts: Parts, f: CabFrame): void {
  const z = (d: number) => f.zFront - d;
  const [x0, x1] = DESK_X_M;
  const top: Pt[] = [
    [z(0), F],
    [z(0), DASH],
    [z(HOUSING_TOP_D_M[0]), DASH],
    [z(HOUSING_TOP_D_M[0]), SURF],
    [z(LIP), SURF],
  ];
  const full: Pt[] = [...top, [z(LIP), F]];
  const knee: Pt[] = [...top, [z(LIP), UNDERSIDE_M], [z(KNEE_D_M), UNDERSIDE_M], [z(KNEE_D_M), F]];
  const [c0, c1] = DEVICE_COLUMN_X_M;
  parts.add('desk', [...prismX(full, x0, c1), ...prismX(knee, c1, x1)], 'cabDesk');
  parts.add('black', planeZ(z(KNEE_D_M) - 0.003, -1, rect(c1, F, x1, UNDERSIDE_M)), 'cabBlack');
  // Devices on the back of the column under the desk (mod: handset and a small panel).
  const zc = z(LIP) - 0.003;
  parts.add('interiorDark', planeZ(zc, -1, rect(c0 + 0.03, 1.62, c1 - 0.03, 1.95)), 'cabDark');
  parts.add('black', boxFromTo(c0 + 0.12, 1.66, zc - 0.05, c1 - 0.03, 1.9, zc), 'cabBlack');
  // Dark lip along the front edge, sloping back, with the ATS tab and its red button.
  const lip: Pt[] = [
    [z(LIP), SURF + 0.005],
    [z(LIP + 0.05), SURF - 0.025],
    [z(LIP + 0.05), SURF - 0.1],
    [z(LIP), SURF - 0.1],
  ];
  parts.add('interiorDark', prismX(lip, x0, x1), 'cabDark');
  parts.add('interiorDark', boxFromTo(0.86, SURF - 0.17, z(LIP + 0.08), 1.1, SURF - 0.06, z(LIP)), 'cabDark');
  parts.add('red', planeZ(z(LIP + 0.08) - 0.002, -1, circle(1.03, SURF - 0.115, 0.018, 12)), 'cabRed');
  parts.add('equipment', planeZ(z(LIP + 0.05) - 0.002, -1, circle(0.62, SURF - 0.06, 0.022, 12)), 'cabEquipment');
  // On the work surface: master-controller plate on the left, a handle bar in the middle.
  parts.add('black', planeY(SURF + 0.002, 1, rect(1.07, z(LIP - 0.03), 1.34, z(LIP - 0.24))), 'cabBlack');
  parts.add('black', boxFromTo(0.56, SURF, z(LIP - 0.2), 0.76, SURF + 0.03, z(LIP - 0.23)), 'cabBlack');
}

function housing(parts: Parts, f: CabFrame): void {
  const z = (d: number) => f.zFront - d;
  const [t0, t1] = HOUSING_TOP_D_M;
  const foot = t1 + (HT - SURF) / Math.tan(TILT);
  const profile: Pt[] = [
    [z(t0 - 0.05), DASH],
    [z(t0), HT],
    [z(t1), HT],
    [z(foot), SURF],
    [z(t0 - 0.05), SURF],
  ];
  parts.add('black', prismX(profile, ...HOUSING_X_M), 'cabBlack');
  const add = (m: MaterialName, mesh: string, g: BufferGeometry) => parts.add(m, g, mesh);
  for (const it of FACE_ITEMS) {
    const along = 0.03 + it.h / 2;
    if (it.kind === 'screen') {
      add('screen', 'cabScreens', onFace(f, roundedRect(0, 0, it.w, it.h, 0.01), it.x, along, 0.003));
      continue;
    }
    add('interiorDark', 'cabDark', onFace(f, roundedRect(0, 0, it.w, it.h, 0.008), it.x, along, 0.002));
    if (it.kind === 'buttons') {
      // Red, yellow, grey from the top (mod).
      const rows: [MaterialName, string][] = [
        ['red', 'cabRed'],
        ['yellow', 'cabMats'],
        ['equipment', 'cabEquipment'],
      ];
      rows.forEach(([m, mesh], k) => add(m, mesh, onFace(f, circle(0, 0, 0.018, 12), it.x, along - 0.06 + k * 0.06, 0.004)));
    } else {
      // Gauge: red ring with a dark centre.
      add('red', 'cabRed', onFace(f, circle(0, 0, 0.04, 20), it.x, along - 0.03, 0.004));
      add('black', 'cabBlack', onFace(f, circle(0, 0, 0.028, 20), it.x, along - 0.03, 0.005));
    }
  }
}

/** Raised light-grey switch block between the desk and the cabinets, black button panel on top. */
function switchBlock(parts: Parts, f: CabFrame): void {
  const [x0, x1] = SWITCH_BLOCK_X_M;
  const zb = f.zFront - LIP;
  parts.add('interior', boxFromTo(x0, F, zb, x1, SWITCH_BLOCK_TOP_M, f.zFront), 'cabWalls');
  const t = SWITCH_BLOCK_TOP_M + 0.002;
  parts.add('black', planeY(t, 1, rect(x0 + 0.03, f.zFront - 0.6, x1 - 0.03, f.zFront - 0.3)), 'cabBlack');
  // Six buttons: lighter squares on the black panel.
  const keys: BufferGeometry[] = [];
  for (let i = 0; i < 2; i++) {
    for (let k = 0; k < 3; k++) {
      const x = x0 + 0.07 + i * 0.1;
      const zk = f.zFront - 0.36 - k * 0.08;
      keys.push(planeY(t + 0.002, 1, rect(x - 0.03, zk - 0.025, x + 0.03, zk + 0.025)));
    }
  }
  parts.add('interiorDark', keys, 'cabDark');
  // Small dark panel with a yellow label on its back face.
  parts.add('interiorDark', planeZ(zb - 0.003, -1, rect(x0 + 0.03, 1.72, x1 - 0.03, 1.95)), 'cabDark');
  parts.add('yellow', planeZ(zb - 0.005, -1, rect(x0 + 0.06, 1.88, x1 - 0.06, 1.91)), 'cabMats');
}

export function addCabDesk(parts: Parts, f: CabFrame): void {
  body(parts, f);
  housing(parts, f);
  switchBlock(parts, f);
}

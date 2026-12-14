/**
 * Coupler under the cab front and what holds it (photo U2): coupler face
 * with guide horn, air ports and slots, the hat-shaped carrier under it,
 * the spring hangers left and right, and the stays on the skirt.
 */
import { BufferGeometry, CylinderGeometry, Float32BufferAttribute } from 'three';
import * as C from '../../src/sim/e235Coupler.ts';
import { COUPLER_HEIGHT_M, SKIRT_TOP_M } from '../../src/sim/e235Front.ts';
import { cap, loft, prism, roundedRect } from './loft.ts';
import type { Parts } from './parts.ts';
import type { Pt } from './profile.ts';
import { boxFromTo, cylinderY } from './shapes.ts';

// PLACEHOLDER(e235-front-geometry): all depths (z) of these parts; U2 is a
// front view. The coupler face sits just behind the mask face (U3).
const FACE_BACK_M = 0.02;
const FACE_DEPTH_M = 0.14;
const RECESS_DEPTH_M = 0.06;
const HORN_REACH_M = 0.05;
const CARRIER_Z_M: [number, number] = [0.3, 0.17];
const HANGER_Z_M: [number, number] = [0.36, 0.22];
const PLATE_Z_M: [number, number] = [0.4, 0.2];
const STAY_Z_M: [number, number] = [0.235, 0.19];
const LAYER_M = 0.003;

const rect = ([x0, y0, x1, y1]: C.Box2): Pt[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

/** Mirror a counter-clockwise outline to −x, keeping it counter-clockwise. */
const mirror = (pts: Pt[]): Pt[] => pts.map(([x, y]): Pt => [-x, y]).reverse();

/** Disc along z (air port), from z0 to z1. */
function disc(r: number, x: number, y: number, z0: number, z1: number): BufferGeometry {
  const g = new CylinderGeometry(r, r, z1 - z0, 14);
  g.rotateX(Math.PI / 2);
  g.translate(x, y, (z0 + z1) / 2);
  return g;
}

/** Four-sided pyramid with flat-shaded faces: base rectangle at zBase, apex in front. */
function pyramid([x0, y0, x1, y1]: C.Box2, zBase: number, zApex: number): BufferGeometry {
  const a = [(x0 + x1) / 2, (y0 + y1) / 2, zApex];
  const base = [
    [x0, y0, zBase],
    [x1, y0, zBase],
    [x1, y1, zBase],
    [x0, y1, zBase],
  ];
  const pos: number[] = [];
  for (let i = 0; i < 4; i++) pos.push(...base[i]!, ...base[(i + 1) % 4]!, ...a);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Outline of the face plate with its raised, chamfered top block. */
function faceOutline(): Pt[] {
  const [x0, y0, x1, y1] = C.COUPLER_FACE;
  const [t0, , t1, t2] = C.COUPLER_FACE_TOP;
  const c = C.COUPLER_FACE_CHAMFER_M;
  return [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [t1, y1],
    [t1, t2 - c],
    [t1 - c, t2],
    [t0 + c, t2],
    [t0, t2 - c],
    [t0, y1],
    [x0, y1],
  ];
}

function head(parts: Parts, zFace: number): void {
  const zf = zFace - FACE_BACK_M;
  const zb = zf - FACE_DEPTH_M;
  const zr = zf - RECESS_DEPTH_M;
  const outline = faceOutline();
  const recess = rect(C.COUPLER_RECESS);
  parts.add('coupler', [loft([{ pts: outline, z: zb }, { pts: outline, z: zf }]), cap(outline, zb, -1), cap(outline, zf, 1, [recess])]);
  // Walls of the recess face inwards: the same loft with the outline reversed.
  const inward = [...recess].reverse();
  parts.add('coupler', loft([{ pts: inward, z: zr }, { pts: inward, z: zf }], true, 30));
  parts.add('black', cap(recess, zr, 1), 'black');
  parts.add('coupler', pyramid(C.COUPLER_HORN, zr, zf + HORN_REACH_M));
  const [sx0, sx1] = C.COUPLER_SLOT_X_M;
  const [sy0, sy1] = C.COUPLER_SLOT_Y_M;
  for (const s of [-1, 1]) {
    parts.add('black', cap(rect([Math.min(s * sx0, s * sx1), sy0, Math.max(s * sx0, s * sx1), sy1]), zf + LAYER_M, 1), 'black');
  }
  for (const y of C.COUPLER_PORTS_Y_M) {
    parts.add('rubber', disc(C.COUPLER_PORT_RADIUS_M, C.COUPLER_PORT_X_M, y, zf, zf + 0.012), 'rubber');
    parts.add('black', disc(C.COUPLER_PORT_RADIUS_M / 2, C.COUPLER_PORT_X_M, y, zf, zf + 0.014), 'black');
  }
  const [ly0, ly1] = C.COUPLER_LEVER_Y_M;
  const lx = C.COUPLER_LEVER_X_M;
  parts.add('wheel', boxFromTo(lx - 0.008, ly0, zf - 0.07, lx + 0.008, ly1, zf - 0.054), 'couplerGear');
  // Shank back into the underframe.
  const y = COUPLER_HEIGHT_M;
  parts.add('bogie', boxFromTo(-0.08, y - 0.08, zFace - 0.9, 0.08, y + 0.08, zb), 'bogie');
}

/** Hat-shaped carrier, counter-clockwise outline in front view. */
function carrierOutline(): Pt[] {
  const { beamHalfWidth: b, top, beamBottom, legInner: l, footHalfWidth: f, footTop, bottom } = C.CARRIER;
  return [
    [-f, bottom],
    [-l, bottom],
    [-l, beamBottom],
    [l, beamBottom],
    [l, bottom],
    [f, bottom],
    [f, footTop],
    [b, footTop],
    [b, top],
    [-b, top],
    [-b, footTop],
    [-f, footTop],
  ];
}

function hanger(parts: Parts, zFace: number, s: 1 | -1): void {
  const h = C.HANGER;
  const sx = ([a, b]: [number, number]): [number, number] => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
  const [px0, px1] = sx(h.plateX);
  parts.add('wheel', boxFromTo(px0, h.plateY[0], zFace - PLATE_Z_M[0], px1, h.plateY[1], zFace - PLATE_Z_M[1]), 'couplerGear');
  const body: Pt[] = [
    [h.bodyBottomX[0], h.bodyBottom],
    [h.bodyBottomX[1], h.bodyBottom],
    [h.bodyTopX[1], h.plateY[0]],
    [h.bodyTopX[0], h.plateY[0]],
  ];
  const [zb, zf] = [zFace - HANGER_Z_M[0], zFace - HANGER_Z_M[1]];
  parts.add('wheel', prism(s > 0 ? body : mirror(body), zb, zf), 'couplerGear');
  const [y0, y1] = h.slotY;
  const x = s * h.slotX;
  parts.add('black', cap(roundedRect(x, (y0 + y1) / 2, h.slotWidth, y1 - y0, h.slotWidth / 2), zf + LAYER_M, 1), 'black');
  const pitch = (y1 - y0) / (h.coilTurns + 1);
  for (let i = 1; i <= h.coilTurns; i++) {
    const y = y0 + i * pitch;
    parts.add('wheel', boxFromTo(x - h.slotWidth / 2 + 0.006, y - 0.006, zf - 0.01, x + h.slotWidth / 2 - 0.006, y + 0.006, zf + 2 * LAYER_M), 'couplerGear');
  }
  parts.add('bogie', cylinderY(0.015, C.CARRIER.footTop, h.bodyBottom, x, (zb + zf) / 2, 8), 'bogie');
}

function stay(parts: Parts, zFace: number, s: 1 | -1): void {
  const t = C.SKIRT_STAY;
  const [zb, zf] = [zFace - STAY_Z_M[0], zFace - STAY_Z_M[1]];
  const [c0, c1] = t.capY;
  parts.add('wheel', boxFromTo(s * t.x - t.stemWidth / 2, SKIRT_TOP_M - 0.02, zb, s * t.x + t.stemWidth / 2, c0, zf), 'couplerGear');
  parts.add('wheel', boxFromTo(s * t.x - t.capWidth / 2, c0, zb - 0.02, s * t.x + t.capWidth / 2, c1, zf + 0.01), 'couplerGear');
}

export function addFrontCoupler(parts: Parts, zFace: number): void {
  head(parts, zFace);
  parts.add('wheel', prism(carrierOutline(), zFace - CARRIER_Z_M[0], zFace - CARRIER_Z_M[1]), 'couplerGear');
  for (const s of [-1, 1] as const) {
    hanger(parts, zFace, s);
    stay(parts, zFace, s);
  }
}
